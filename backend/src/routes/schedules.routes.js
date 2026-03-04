import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import BatchSchedule from "../models/batchSchedule.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();
router.use(protect, authorize(ROLES.ADMIN, ROLES.STAFF, ROLES.STUDENT));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { courseId, batch, from, to } = req.query;
    const filter = {};
    if (courseId) filter.course = courseId;
    if (batch) filter.batch = { $regex: batch, $options: "i" };
    if (from || to) {
      filter.classDate = {};
      if (from) filter.classDate.$gte = new Date(from);
      if (to) filter.classDate.$lte = new Date(to);
    }

    const rows = await BatchSchedule.find(filter)
      .populate("course", "name durationWeeks")
      .sort({ classDate: 1, startTime: 1 });

    return res.json(rows);
  })
);

router.post(
  "/",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const created = await BatchSchedule.create(req.body);
    const populated = await created.populate("course", "name durationWeeks");
    return res.status(201).json(populated);
  })
);

router.put(
  "/:id",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const updated = await BatchSchedule.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate("course", "name durationWeeks");
    if (!updated) {
      res.status(404);
      throw new Error("Schedule not found.");
    }
    return res.json(updated);
  })
);

router.delete(
  "/:id",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const deleted = await BatchSchedule.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error("Schedule not found.");
    }
    return res.json({ message: "Schedule deleted." });
  })
);

export default router;
