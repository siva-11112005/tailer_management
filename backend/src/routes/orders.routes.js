import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import Order from "../models/order.model.js";
import Customer from "../models/customer.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { generateOrderId } from "../utils/generateOrderId.js";
import { logActivity } from "../utils/activity.js";
import { sendSms } from "../utils/sms.js";
import { uploadImage } from "../middleware/upload.middleware.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { status, customerId, dateFrom, dateTo, q } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (customerId) filter.customer = customerId;
    if (dateFrom || dateTo) {
      filter.deliveryDate = {};
      if (dateFrom) filter.deliveryDate.$gte = new Date(dateFrom);
      if (dateTo) filter.deliveryDate.$lte = new Date(dateTo);
    }

    let query = Order.find(filter)
      .populate("customer", "name phone")
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 });

    if (q) {
      const customers = await Customer.find({
        $or: [
          { name: { $regex: q, $options: "i" } },
          { phone: { $regex: q, $options: "i" } }
        ]
      }).select("_id");

      const customerIds = customers.map((entry) => entry._id);
      filter.$or = [
        { orderId: { $regex: q, $options: "i" } },
        { customer: { $in: customerIds } }
      ];
      query = Order.find(filter)
        .populate("customer", "name phone")
        .populate("createdBy", "name role")
        .sort({ createdAt: -1 });
    }

    const rows = await query;
    return res.json(rows);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const orderId = await generateOrderId();
    const {
      customer,
      dressType,
      deliveryDate,
      trialDate,
      status,
      referenceImageUrl,
      totalAmount,
      advancePayment = 0,
      notes
    } = req.body;

    const balanceAmount = Number(totalAmount || 0) - Number(advancePayment || 0);

    const created = await Order.create({
      orderId,
      customer,
      dressType,
      deliveryDate,
      trialDate,
      status,
      referenceImageUrl,
      totalAmount,
      advancePayment,
      balanceAmount,
      notes,
      createdBy: req.user._id
    });

    await logActivity({
      title: `Order ${orderId} created`,
      type: "order.created",
      actor: req.user._id,
      metadata: { orderId: created._id }
    });

    const withDetails = await created.populate("customer", "name phone");
    return res.status(201).json(withDetails);
  })
);

router.post(
  "/upload-reference",
  uploadImage.single("image"),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400);
      throw new Error("Image file is required.");
    }

    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const fileUrl = `${baseUrl}/uploads/${req.file.filename}`;

    return res.status(201).json({
      message: "Reference image uploaded successfully.",
      fileUrl,
      filename: req.file.filename
    });
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id)
      .populate("customer", "name phone email")
      .populate("createdBy", "name role");

    if (!order) {
      res.status(404);
      throw new Error("Order not found.");
    }

    return res.json(order);
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const payload = { ...req.body };
    if (payload.totalAmount !== undefined || payload.advancePayment !== undefined) {
      const existing = await Order.findById(req.params.id);
      if (!existing) {
        res.status(404);
        throw new Error("Order not found.");
      }
      const total = payload.totalAmount ?? existing.totalAmount;
      const advance = payload.advancePayment ?? existing.advancePayment;
      payload.balanceAmount = Number(total) - Number(advance);
    }

    const updated = await Order.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    }).populate("customer", "name phone");

    if (!updated) {
      res.status(404);
      throw new Error("Order not found.");
    }

    return res.json(updated);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error("Order not found.");
    }

    return res.json({ message: "Order deleted." });
  })
);

router.post(
  "/:id/reminder",
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).populate("customer", "name phone");
    if (!order) {
      res.status(404);
      throw new Error("Order not found.");
    }

    const deliveryDate = new Date(order.deliveryDate).toLocaleDateString("en-IN");
    const smsMessage = `Hi ${order.customer.name}, your order ${order.orderId} is in ${order.status} stage. Delivery date: ${deliveryDate}. - StitchFlow`;
    const smsResult = await sendSms({
      to: order.customer.phone,
      message: smsMessage
    });

    await logActivity({
      title: `Delivery reminder sent for ${order.orderId}`,
      type: "order.reminder",
      actor: req.user._id,
      metadata: { orderId: order._id, smsResult }
    });

    return res.json({
      message: `Reminder processed for ${order.customer.name} (${order.customer.phone}).`,
      sms: smsResult
    });
  })
);

export default router;
