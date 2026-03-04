import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import Order from "../models/order.model.js";
import Payment from "../models/payment.model.js";
import Student from "../models/student.model.js";
import InventoryItem from "../models/inventory.model.js";
import Activity from "../models/activity.model.js";
import Expense from "../models/expense.model.js";
import { ORDER_STATUS, ROLES } from "../utils/constants.js";
import { authorize, protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN, ROLES.STAFF, ROLES.STUDENT));

router.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const [totalOrders, pendingOrders, readyOrders, totalStudents, lowStockItems, recentActivities] =
      await Promise.all([
        Order.countDocuments(),
        Order.countDocuments({
          status: {
            $in: [ORDER_STATUS.CUTTING, ORDER_STATUS.STITCHING, ORDER_STATUS.TRIAL]
          }
        }),
        Order.countDocuments({ status: ORDER_STATUS.READY }),
        Student.countDocuments(),
        InventoryItem.find({
          $expr: { $lte: ["$quantity", "$lowStockThreshold"] }
        })
          .select("itemName quantity lowStockThreshold category")
          .limit(10),
        Activity.find().sort({ createdAt: -1 }).limit(10).populate("actor", "name role")
      ]);

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [monthlyRevenueData, monthlyExpenseData] = await Promise.all([
      Payment.aggregate([
        { $match: { paidAt: { $gte: monthStart } } },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" }
          }
        }
      ]),
      Expense.aggregate([
        { $match: { expenseDate: { $gte: monthStart } } },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" }
          }
        }
      ])
    ]);

    const monthlyRevenue = monthlyRevenueData[0]?.total || 0;
    const monthlyExpense = monthlyExpenseData[0]?.total || 0;

    const orderStatus = await Order.aggregate([
      {
        $group: {
          _id: "$status",
          total: { $sum: 1 }
        }
      }
    ]);

    const revenueByMonth = await Payment.aggregate([
      {
        $group: {
          _id: {
            year: { $year: "$paidAt" },
            month: { $month: "$paidAt" }
          },
          revenue: { $sum: "$amount" }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
      { $limit: 12 }
    ]);

    return res.json({
      cards: {
        totalOrders,
        pendingOrders,
        readyOrders,
        monthlyRevenue,
        monthlyExpense,
        monthlyProfit: monthlyRevenue - monthlyExpense,
        totalStudents,
        lowStockCount: lowStockItems.length
      },
      lowStockItems,
      orderStatus,
      revenueByMonth,
      recentActivities
    });
  })
);

export default router;
