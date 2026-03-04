import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import Course from "../models/course.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();

router.use(protect);

router.get(
  "/",
  authorize(ROLES.ADMIN, ROLES.STAFF, ROLES.STUDENT),
  asyncHandler(async (req, res) => {
    const rows = await Course.find().sort({ createdAt: -1 });
    return res.json(rows);
  })
);

router.post(
  "/",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const created = await Course.create(req.body);
    return res.status(201).json(created);
  })
);

router.put(
  "/:id",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const updated = await Course.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!updated) {
      res.status(404);
      throw new Error("Course not found.");
    }
    return res.json(updated);
  })
);

router.delete(
  "/:id",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const deleted = await Course.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error("Course not found.");
    }
    return res.json({ message: "Course deleted." });
  })
);

export default router;
