import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import Expense from "../models/expense.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { logActivity } from "../utils/activity.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();
router.use(protect, authorize(ROLES.ADMIN));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { month, year, category } = req.query;
    const filter = {};

    if (category) filter.category = category;

    if (month || year) {
      const y = Number(year || new Date().getFullYear());
      const m = Number(month || new Date().getMonth() + 1);
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 0, 23, 59, 59, 999);
      filter.expenseDate = { $gte: start, $lte: end };
    }

    const rows = await Expense.find(filter).sort({ expenseDate: -1 });
    return res.json(rows);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const created = await Expense.create({
      ...req.body,
      createdBy: req.user._id
    });

    await logActivity({
      title: `Expense added: ${created.title}`,
      type: "expense.created",
      actor: req.user._id,
      metadata: { expenseId: created._id }
    });

    return res.status(201).json(created);
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const updated = await Expense.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!updated) {
      res.status(404);
      throw new Error("Expense not found.");
    }
    return res.json(updated);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const deleted = await Expense.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error("Expense not found.");
    }
    return res.json({ message: "Expense deleted." });
  })
);

router.get(
  "/summary/monthly",
  asyncHandler(async (req, res) => {
    const year = Number(req.query.year || new Date().getFullYear());
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31, 23, 59, 59, 999);

    const rows = await Expense.aggregate([
      { $match: { expenseDate: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { month: { $month: "$expenseDate" } },
          total: { $sum: "$amount" }
        }
      },
      { $sort: { "_id.month": 1 } }
    ]);

    return res.json({ year, rows });
  })
);

export default router;
