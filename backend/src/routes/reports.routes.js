import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import Payment from "../models/payment.model.js";
import Order from "../models/order.model.js";
import Student from "../models/student.model.js";
import InventoryItem from "../models/inventory.model.js";
import Expense from "../models/expense.model.js";
import { ORDER_STATUS, ROLES } from "../utils/constants.js";
import { authorize, protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN, ROLES.STUDENT));

const csvEscape = (value) => {
  if (value === null || value === undefined) return "";
  const stringValue = String(value);
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
};

const toCsv = (rows, headers) => {
  const headerRow = headers.map((header) => csvEscape(header.label)).join(",");
  const dataRows = rows.map((row) => headers.map((header) => csvEscape(row[header.key])).join(","));
  return [headerRow, ...dataRows].join("\n");
};

const getMonthlySummaryData = async (year) => {
  const start = new Date(year, 0, 1);
  const end = new Date(year, 11, 31, 23, 59, 59, 999);

  const [revenueRows, expenseRows] = await Promise.all([
    Payment.aggregate([
      { $match: { paidAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { month: { $month: "$paidAt" } },
          total: { $sum: "$amount" }
        }
      },
      { $sort: { "_id.month": 1 } }
    ]),
    Expense.aggregate([
      { $match: { expenseDate: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { month: { $month: "$expenseDate" } },
          total: { $sum: "$amount" }
        }
      },
      { $sort: { "_id.month": 1 } }
    ])
  ]);

  const monthlyMap = new Map();
  for (let month = 1; month <= 12; month += 1) {
    monthlyMap.set(month, { month, revenue: 0, expense: 0, profit: 0 });
  }
  revenueRows.forEach((row) => {
    const entry = monthlyMap.get(row._id.month);
    entry.revenue = row.total;
    entry.profit = entry.revenue - entry.expense;
  });
  expenseRows.forEach((row) => {
    const entry = monthlyMap.get(row._id.month);
    entry.expense = row.total;
    entry.profit = entry.revenue - entry.expense;
  });

  return {
    revenueRows,
    expenseRows,
    rows: Array.from(monthlyMap.values())
  };
};

router.get(
  "/daily-revenue",
  asyncHandler(async (req, res) => {
    const date = req.query.date ? new Date(req.query.date) : new Date();
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    const rows = await Payment.find({ paidAt: { $gte: start, $lte: end } }).populate(
      "customer",
      "name phone"
    );
    const total = rows.reduce((sum, item) => sum + item.amount, 0);

    return res.json({ date: start, total, rows });
  })
);

router.get(
  "/monthly-revenue",
  asyncHandler(async (req, res) => {
    const year = Number(req.query.year || new Date().getFullYear());
    const summary = await getMonthlySummaryData(year);

    return res.json({
      year,
      revenueRows: summary.revenueRows,
      expenseRows: summary.expenseRows,
      rows: summary.rows
    });
  })
);

router.get(
  "/pending-orders",
  asyncHandler(async (req, res) => {
    const rows = await Order.find({
      status: { $ne: ORDER_STATUS.DELIVERED }
    })
      .populate("customer", "name phone")
      .sort({ deliveryDate: 1 });

    return res.json(rows);
  })
);

router.get(
  "/delivered-orders",
  asyncHandler(async (req, res) => {
    const rows = await Order.find({ status: ORDER_STATUS.DELIVERED })
      .populate("customer", "name phone")
      .sort({ updatedAt: -1 });

    return res.json(rows);
  })
);

router.get(
  "/student-fees-pending",
  asyncHandler(async (req, res) => {
    const students = await Student.find().populate("course", "name");
    const rows = students
      .map((student) => ({
        ...student.toObject(),
        pending: Math.max((student.feesTotal || 0) - (student.feesPaid || 0), 0)
      }))
      .filter((student) => student.pending > 0)
      .sort((a, b) => b.pending - a.pending);

    return res.json(rows);
  })
);

router.get(
  "/low-stock",
  asyncHandler(async (req, res) => {
    const rows = await InventoryItem.find({
      $expr: { $lte: ["$quantity", "$lowStockThreshold"] }
    }).populate("supplier", "name phone");
    return res.json(rows);
  })
);

router.get(
  "/export/monthly-summary",
  asyncHandler(async (req, res) => {
    const year = Number(req.query.year || new Date().getFullYear());
    const summary = await getMonthlySummaryData(year);
    const csv = toCsv(summary.rows, [
      { key: "month", label: "Month" },
      { key: "revenue", label: "Revenue" },
      { key: "expense", label: "Expense" },
      { key: "profit", label: "Profit" }
    ]);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="monthly-summary-${year}.csv"`);
    return res.send(csv);
  })
);

router.get(
  "/export/pending-orders",
  asyncHandler(async (req, res) => {
    const rows = await Order.find({
      status: { $ne: ORDER_STATUS.DELIVERED }
    }).populate("customer", "name phone");

    const mapped = rows.map((row) => ({
      orderId: row.orderId,
      customer: row.customer?.name || "",
      phone: row.customer?.phone || "",
      dressType: row.dressType,
      status: row.status,
      deliveryDate: new Date(row.deliveryDate).toLocaleDateString("en-IN"),
      totalAmount: row.totalAmount,
      advancePayment: row.advancePayment,
      balanceAmount: row.balanceAmount
    }));

    const csv = toCsv(mapped, [
      { key: "orderId", label: "Order ID" },
      { key: "customer", label: "Customer" },
      { key: "phone", label: "Phone" },
      { key: "dressType", label: "Dress Type" },
      { key: "status", label: "Status" },
      { key: "deliveryDate", label: "Delivery Date" },
      { key: "totalAmount", label: "Total Amount" },
      { key: "advancePayment", label: "Advance Payment" },
      { key: "balanceAmount", label: "Balance Amount" }
    ]);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="pending-orders-${Date.now()}.csv"`);
    return res.send(csv);
  })
);

router.get(
  "/export/student-fees-pending",
  asyncHandler(async (req, res) => {
    const students = await Student.find().populate("course", "name");
    const rows = students
      .map((student) => ({
        name: student.name,
        phone: student.phone,
        course: student.course?.name || "",
        feesTotal: student.feesTotal || 0,
        feesPaid: student.feesPaid || 0,
        pending: Math.max((student.feesTotal || 0) - (student.feesPaid || 0), 0)
      }))
      .filter((student) => student.pending > 0)
      .sort((a, b) => b.pending - a.pending);

    const csv = toCsv(rows, [
      { key: "name", label: "Student Name" },
      { key: "phone", label: "Phone" },
      { key: "course", label: "Course" },
      { key: "feesTotal", label: "Fees Total" },
      { key: "feesPaid", label: "Fees Paid" },
      { key: "pending", label: "Pending Fees" }
    ]);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="student-fees-pending-${Date.now()}.csv"`);
    return res.send(csv);
  })
);

router.get(
  "/export/low-stock",
  asyncHandler(async (req, res) => {
    const rows = await InventoryItem.find({
      $expr: { $lte: ["$quantity", "$lowStockThreshold"] }
    }).populate("supplier", "name phone");

    const mapped = rows.map((row) => ({
      itemName: row.itemName,
      category: row.category,
      quantity: row.quantity,
      unit: row.unit,
      threshold: row.lowStockThreshold,
      supplier: row.supplier?.name || "",
      supplierPhone: row.supplier?.phone || ""
    }));

    const csv = toCsv(mapped, [
      { key: "itemName", label: "Item Name" },
      { key: "category", label: "Category" },
      { key: "quantity", label: "Quantity" },
      { key: "unit", label: "Unit" },
      { key: "threshold", label: "Low Stock Threshold" },
      { key: "supplier", label: "Supplier" },
      { key: "supplierPhone", label: "Supplier Phone" }
    ]);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="low-stock-${Date.now()}.csv"`);
    return res.send(csv);
  })
);

export default router;
