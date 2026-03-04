import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import Measurement from "../models/measurement.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));

router.get(
  "/customer/:customerId",
  asyncHandler(async (req, res) => {
    const rows = await Measurement.find({ customer: req.params.customerId }).sort({
      createdAt: -1
    });
    return res.json(rows);
  })
);

router.get(
  "/customer/:customerId/latest",
  asyncHandler(async (req, res) => {
    const latest = await Measurement.findOne({ customer: req.params.customerId }).sort({
      createdAt: -1
    });
    return res.json(latest || null);
  })
);

router.post(
  "/customer/:customerId",
  asyncHandler(async (req, res) => {
    const measurement = await Measurement.create({
      ...req.body,
      customer: req.params.customerId,
      createdBy: req.user._id,
      source: "admin"
    });

    return res.status(201).json(measurement);
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const updated = await Measurement.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updated) {
      res.status(404);
      throw new Error("Measurement record not found.");
    }

    return res.json(updated);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const deleted = await Measurement.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error("Measurement record not found.");
    }

    return res.json({ message: "Measurement deleted." });
  })
);

export default router;
