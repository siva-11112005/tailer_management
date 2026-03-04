import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import InventoryItem from "../models/inventory.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { logActivity } from "../utils/activity.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { category, q } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (q) filter.itemName = { $regex: q, $options: "i" };

    const rows = await InventoryItem.find(filter)
      .populate("supplier", "name phone")
      .sort({ createdAt: -1 });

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

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const created = await InventoryItem.create(req.body);
    await logActivity({
      title: `Inventory item ${created.itemName} added`,
      type: "inventory.created",
      actor: req.user._id,
      metadata: { inventoryId: created._id }
    });
    const populated = await created.populate("supplier", "name phone");
    return res.status(201).json(populated);
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const updated = await InventoryItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate("supplier", "name phone");

    if (!updated) {
      res.status(404);
      throw new Error("Inventory item not found.");
    }

    return res.json(updated);
  })
);

router.post(
  "/:id/usage",
  asyncHandler(async (req, res) => {
    const { quantity, notes } = req.body;
    const item = await InventoryItem.findById(req.params.id);
    if (!item) {
      res.status(404);
      throw new Error("Inventory item not found.");
    }

    const qty = Number(quantity || 0);
    if (qty <= 0) {
      res.status(400);
      throw new Error("Usage quantity must be greater than 0.");
    }

    item.quantity = Math.max(item.quantity - qty, 0);
    item.usageHistory.unshift({ quantity: qty, notes });
    await item.save();

    return res.json(item);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const deleted = await InventoryItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error("Inventory item not found.");
    }
    return res.json({ message: "Inventory item deleted." });
  })
);

export default router;
