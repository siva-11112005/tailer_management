import express from "express";
import PDFDocument from "pdfkit";
import asyncHandler from "../utils/asyncHandler.js";
import Student from "../models/student.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { logActivity } from "../utils/activity.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN, ROLES.STAFF, ROLES.STUDENT));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { courseId, q } = req.query;
    const filter = {};

    if (courseId) filter.course = courseId;
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { phone: { $regex: q, $options: "i" } }
      ];
    }

    const rows = await Student.find(filter)
      .populate("course", "name durationWeeks fee")
      .sort({ createdAt: -1 });

    return res.json(rows);
  })
);

router.post(
  "/",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const created = await Student.create(req.body);

    await logActivity({
      title: `Student ${created.name} enrolled`,
      type: "student.created",
      actor: req.user._id,
      metadata: { studentId: created._id }
    });

    const populated = await created.populate("course", "name durationWeeks fee");
    return res.status(201).json(populated);
  })
);

router.put(
  "/:id",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const updated = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate("course", "name durationWeeks fee");

    if (!updated) {
      res.status(404);
      throw new Error("Student not found.");
    }

    return res.json(updated);
  })
);

router.post(
  "/:id/installment",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const { amount } = req.body;
    const student = await Student.findById(req.params.id);
    if (!student) {
      res.status(404);
      throw new Error("Student not found.");
    }

    student.feesPaid = Number(student.feesPaid || 0) + Number(amount || 0);
    await student.save();

    return res.json(student);
  })
);

router.post(
  "/:id/certificate",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const student = await Student.findById(req.params.id);
    if (!student) {
      res.status(404);
      throw new Error("Student not found.");
    }
    student.certificateIssued = true;
    await student.save();
    return res.json({
      message: `Certificate generated for ${student.name}.`,
      studentId: student._id
    });
  })
);

router.get(
  "/:id/certificate/pdf",
  asyncHandler(async (req, res) => {
    const student = await Student.findById(req.params.id).populate("course", "name durationWeeks");
    if (!student) {
      res.status(404);
      throw new Error("Student not found.");
    }

    if (!student.certificateIssued) {
      student.certificateIssued = true;
      await student.save();
    }

    const doc = new PDFDocument({ margin: 50, size: "A4", layout: "landscape" });
    const fileName = `certificate-${student.name.replace(/\s+/g, "-").toLowerCase()}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=\"${fileName}\"`);
    doc.pipe(res);

    doc.rect(24, 24, 780, 540).lineWidth(2).stroke("#3f4dff");
    doc.rect(34, 34, 760, 520).lineWidth(1).stroke("#9aa2ff");

    doc.fontSize(36).fillColor("#2e1b16").text("Certificate of Completion", 0, 80, { align: "center" });
    doc.moveDown(0.6);
    doc.fontSize(15).fillColor("#555").text("This certifies that", { align: "center" });
    doc.moveDown(0.6);
    doc.fontSize(40).fillColor("#3f4dff").text(student.name, { align: "center" });
    doc.moveDown(0.6);
    doc
      .fontSize(16)
      .fillColor("#444")
      .text(`has successfully completed ${student.course?.name || "Tailoring Course"}.`, { align: "center" });
    doc.moveDown(0.3);
    doc
      .fontSize(14)
      .text(
        `Course Duration: ${student.course?.durationWeeks || "-"} weeks | Batch: ${student.batch || "-"}`,
        { align: "center" }
      );
    doc.moveDown(0.3);
    doc
      .fontSize(14)
      .text(`Issued Date: ${new Date().toLocaleDateString("en-IN")} | Certificate ID: ${student._id}`, {
        align: "center"
      });

    doc.fontSize(14).fillColor("#2e1b16").text("Trainer Signature", 120, 450);
    doc.moveTo(100, 480).lineTo(280, 480).stroke("#333");
    doc.fontSize(14).text("Authorized Signatory", 560, 450);
    doc.moveTo(540, 480).lineTo(720, 480).stroke("#333");

    doc.end();
  })
);

router.delete(
  "/:id",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const deleted = await Student.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error("Student not found.");
    }
    return res.json({ message: "Student deleted." });
  })
);

export default router;
