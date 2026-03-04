import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import Attendance from "../models/attendance.model.js";
import Student from "../models/student.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN, ROLES.STAFF, ROLES.STUDENT));

router.post(
  "/mark",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const { student, date, status, notes } = req.body;
    const studentExists = await Student.findById(student);
    if (!studentExists) {
      res.status(404);
      throw new Error("Student not found.");
    }

    const normalizedDate = date ? new Date(date) : new Date();
    normalizedDate.setHours(0, 0, 0, 0);

    const created = await Attendance.findOneAndUpdate(
      { student, date: normalizedDate },
      {
        student,
        date: normalizedDate,
        status,
        notes
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return res.status(201).json(created);
  })
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { studentId, from, to } = req.query;
    const filter = {};

    if (studentId) filter.student = studentId;
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(to);
    }

    const rows = await Attendance.find(filter)
      .populate({
        path: "student",
        select: "name phone course",
        populate: { path: "course", select: "name" }
      })
      .sort({ date: -1 });

    return res.json(rows);
  })
);

router.get(
  "/report/summary",
  asyncHandler(async (req, res) => {
    const summary = await Attendance.aggregate([
      {
        $group: {
          _id: "$status",
          total: { $sum: 1 }
        }
      }
    ]);

    const total = summary.reduce((acc, row) => acc + row.total, 0);
    const present = summary.find((row) => row._id === "present")?.total || 0;
    const absent = summary.find((row) => row._id === "absent")?.total || 0;

    return res.json({ total, present, absent });
  })
);

export default router;
