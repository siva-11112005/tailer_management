import express from "express";
import crypto from "crypto";
import PDFDocument from "pdfkit";
import Razorpay from "razorpay";
import asyncHandler from "../utils/asyncHandler.js";
import Payment from "../models/payment.model.js";
import Order from "../models/order.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { logActivity } from "../utils/activity.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();

router.use(protect);

const findOrderForBilling = async (identifier) => {
  let order = await Order.findById(identifier).populate("customer", "name phone address");
  if (!order) {
    order = await Order.findOne({ orderId: identifier }).populate("customer", "name phone address");
  }
  return order;
};

const getRazorpayClient = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error("Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");
  }

  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
};

router.get(
  "/",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { orderId, customerId } = req.query;
    const filter = {};
    if (orderId) filter.order = orderId;
    if (customerId) filter.customer = customerId;

    const rows = await Payment.find(filter)
      .populate("order", "orderId totalAmount balanceAmount")
      .populate("customer", "name phone")
      .sort({ paidAt: -1 });

    return res.json(rows);
  })
);

router.post(
  "/",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { order, amount, mode, gstPercent = 0, notes } = req.body;
    const orderDoc = await Order.findById(order);

    if (!orderDoc) {
      res.status(404);
      throw new Error("Order not found.");
    }

    const parsedAmount = Number(amount);
    if (parsedAmount <= 0) {
      res.status(400);
      throw new Error("Payment amount must be greater than 0.");
    }

    const gstAmount = (parsedAmount * Number(gstPercent || 0)) / 100;
    const totalWithGst = parsedAmount + gstAmount;

    const payment = await Payment.create({
      order,
      customer: orderDoc.customer,
      amount: parsedAmount,
      mode,
      gstPercent,
      gstAmount,
      totalWithGst,
      notes
    });

    orderDoc.advancePayment += parsedAmount;
    orderDoc.balanceAmount = Math.max(orderDoc.totalAmount - orderDoc.advancePayment, 0);
    await orderDoc.save();

    await logActivity({
      title: `Payment received for ${orderDoc.orderId}`,
      type: "payment.created",
      actor: req.user._id,
      metadata: { orderId: orderDoc._id, paymentId: payment._id }
    });

    const populated = await payment.populate([
      { path: "order", select: "orderId totalAmount balanceAmount" },
      { path: "customer", select: "name phone" }
    ]);

    return res.status(201).json(populated);
  })
);

router.post(
  "/razorpay/create-order",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { order: orderId, amount } = req.body;
    const orderDoc = await Order.findById(orderId);

    if (!orderDoc) {
      res.status(404);
      throw new Error("Order not found.");
    }

    const pending = Math.max(orderDoc.balanceAmount, 0);
    const payableAmount = Number(amount || pending);
    if (payableAmount <= 0) {
      res.status(400);
      throw new Error("Payable amount must be greater than 0.");
    }

    const razorpay = getRazorpayClient();
    const created = await razorpay.orders.create({
      amount: Math.round(payableAmount * 100),
      currency: "INR",
      receipt: `receipt_${orderDoc.orderId}_${Date.now()}`,
      notes: {
        localOrderId: String(orderDoc._id),
        orderCode: orderDoc.orderId
      }
    });

    return res.status(201).json({
      key: process.env.RAZORPAY_KEY_ID,
      amount: created.amount,
      currency: created.currency,
      razorpayOrderId: created.id,
      localOrderId: orderDoc._id,
      localOrderCode: orderDoc.orderId,
      customerName: orderDoc.customer?.name || ""
    });
  })
);

router.post(
  "/razorpay/verify",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const {
      order: orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      amount,
      gstPercent = 0,
      notes
    } = req.body;

    const orderDoc = await Order.findById(orderId);
    if (!orderDoc) {
      res.status(404);
      throw new Error("Order not found.");
    }

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      res.status(400);
      throw new Error("Missing Razorpay verification fields.");
    }

    if (!process.env.RAZORPAY_KEY_SECRET) {
      res.status(500);
      throw new Error("Razorpay is not configured. Missing RAZORPAY_KEY_SECRET.");
    }

    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expected !== razorpay_signature) {
      res.status(400);
      throw new Error("Invalid Razorpay signature.");
    }

    const parsedAmount = Number(amount || 0);
    if (parsedAmount <= 0) {
      res.status(400);
      throw new Error("Payment amount must be greater than 0.");
    }

    const existingPayment = await Payment.findOne({ gatewayPaymentId: razorpay_payment_id });
    if (existingPayment) {
      return res.json({
        message: "Payment already verified.",
        payment: existingPayment
      });
    }

    const gstAmount = (parsedAmount * Number(gstPercent || 0)) / 100;
    const totalWithGst = parsedAmount + gstAmount;

    const payment = await Payment.create({
      order: orderId,
      customer: orderDoc.customer,
      amount: parsedAmount,
      mode: "online",
      gstPercent,
      gstAmount,
      totalWithGst,
      notes,
      gatewayProvider: "razorpay",
      gatewayOrderId: razorpay_order_id,
      gatewayPaymentId: razorpay_payment_id,
      gatewaySignature: razorpay_signature
    });

    orderDoc.advancePayment += parsedAmount;
    orderDoc.balanceAmount = Math.max(orderDoc.totalAmount - orderDoc.advancePayment, 0);
    await orderDoc.save();

    await logActivity({
      title: `Online payment verified for ${orderDoc.orderId}`,
      type: "payment.razorpay.verified",
      actor: req.user._id,
      metadata: {
        orderId: orderDoc._id,
        paymentId: payment._id,
        gatewayPaymentId: razorpay_payment_id
      }
    });

    const populated = await payment.populate([
      { path: "order", select: "orderId totalAmount balanceAmount" },
      { path: "customer", select: "name phone" }
    ]);

    return res.status(201).json({
      message: "Razorpay payment verified successfully.",
      payment: populated
    });
  })
);

router.get(
  "/bill/:orderId",
  asyncHandler(async (req, res) => {
    const order = await findOrderForBilling(req.params.orderId);
    if (!order) {
      res.status(404);
      throw new Error("Order not found.");
    }

    const payments = await Payment.find({ order: order._id }).sort({ paidAt: -1 });
    const paidTotal = payments.reduce((sum, item) => sum + item.amount, 0);

    const bill = {
      billNo: `BILL-${order.orderId}`,
      orderId: order.orderId,
      customer: order.customer,
      dressType: order.dressType,
      totalAmount: order.totalAmount,
      paidAmount: paidTotal,
      balanceAmount: Math.max(order.totalAmount - paidTotal, 0),
      deliveryDate: order.deliveryDate,
      createdAt: new Date().toISOString(),
      payments
    };

    return res.json(bill);
  })
);

router.get(
  "/bill/:orderId/pdf",
  asyncHandler(async (req, res) => {
    const order = await findOrderForBilling(req.params.orderId);
    if (!order) {
      res.status(404);
      throw new Error("Order not found.");
    }
    const payments = await Payment.find({ order: order._id }).sort({ paidAt: -1 });
    const paidTotal = payments.reduce((sum, item) => sum + item.amount, 0);
    const balance = Math.max(order.totalAmount - paidTotal, 0);

    const doc = new PDFDocument({ margin: 40, size: "A4" });
    const filename = `bill-${order.orderId}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=\"${filename}\"`);

    doc.pipe(res);

    doc.fontSize(22).text("StitchFlow Tailor Studio", { align: "left" });
    doc.moveDown(0.2);
    doc.fontSize(11).fillColor("#555").text("Professional Tailor Billing");
    doc.moveDown(1);

    doc.fillColor("#000").fontSize(14).text(`Bill No: BILL-${order.orderId}`);
    doc.fontSize(11).text(`Date: ${new Date().toLocaleDateString("en-IN")}`);
    doc.moveDown(0.7);

    doc.fontSize(12).text("Customer Details", { underline: true });
    doc.moveDown(0.3);
    doc.fontSize(11).text(`Name: ${order.customer.name}`);
    doc.text(`Phone: ${order.customer.phone}`);
    doc.text(`Address: ${order.customer.address || "-"}`);
    doc.moveDown(0.7);

    doc.fontSize(12).text("Order Details", { underline: true });
    doc.moveDown(0.3);
    doc.fontSize(11).text(`Order ID: ${order.orderId}`);
    doc.text(`Dress Type: ${order.dressType}`);
    doc.text(`Delivery Date: ${new Date(order.deliveryDate).toLocaleDateString("en-IN")}`);
    doc.text(`Status: ${order.status}`);
    doc.moveDown(0.7);

    doc.fontSize(12).text("Payment Summary", { underline: true });
    doc.moveDown(0.3);
    doc.fontSize(11).text(`Total Amount: INR ${order.totalAmount.toFixed(2)}`);
    doc.text(`Paid Amount: INR ${paidTotal.toFixed(2)}`);
    doc.text(`Balance Amount: INR ${balance.toFixed(2)}`);
    doc.moveDown(1);

    doc.fontSize(12).text("Payment History", { underline: true });
    doc.moveDown(0.4);
    if (!payments.length) {
      doc.fontSize(10).text("No payment records available.");
    } else {
      payments.forEach((entry, index) => {
        doc
          .fontSize(10)
          .text(
            `${index + 1}. ${new Date(entry.paidAt).toLocaleDateString("en-IN")} | INR ${entry.amount.toFixed(
              2
            )} | ${entry.mode.toUpperCase()}`
          );
      });
    }

    doc.moveDown(1.5);
    doc.fontSize(10).fillColor("#555").text("This is a system generated invoice.", { align: "center" });
    doc.end();
  })
);

router.get(
  "/outstanding",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const outstandingOrders = await Order.find({ balanceAmount: { $gt: 0 } })
      .populate("customer", "name phone")
      .sort({ deliveryDate: 1 });
    return res.json(outstandingOrders);
  })
);

export default router;
