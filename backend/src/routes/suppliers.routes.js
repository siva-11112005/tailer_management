import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import Supplier from "../models/supplier.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const rows = await Supplier.find().sort({ createdAt: -1 });
    return res.json(rows);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const created = await Supplier.create(req.body);
    return res.status(201).json(created);
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const updated = await Supplier.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!updated) {
      res.status(404);
      throw new Error("Supplier not found.");
    }
    return res.json(updated);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const deleted = await Supplier.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error("Supplier not found.");
    }
    return res.json({ message: "Supplier deleted." });
  })
);

export default router;
