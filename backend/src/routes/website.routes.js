import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { ROLES } from "../utils/constants.js";
import Appointment from "../models/appointment.model.js";
import ContactMessage from "../models/contactMessage.model.js";
import GalleryImage from "../models/galleryImage.model.js";
import Measurement from "../models/measurement.model.js";
import { getStudioSettings, saveStudioSettings } from "../utils/studioSettings.js";

const router = express.Router();

router.use(protect);

router.get(
  "/settings",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const settings = await getStudioSettings();
    return res.json(settings);
  })
);

router.put(
  "/settings",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const allowedPayload = {
      studioName: req.body.studioName,
      adminPhone: req.body.adminPhone,
      whatsappNumber: req.body.whatsappNumber,
      hours: req.body.hours,
      address: req.body.address,
      mapEmbedUrl: req.body.mapEmbedUrl
    };

    const saved = await saveStudioSettings({
      patch: allowedPayload,
      updatedBy: req.user._id
    });

    return res.json(saved);
  })
);

router.get(
  "/appointments",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const rows = await Appointment.find().sort({ createdAt: -1 });
    return res.json(rows);
  })
);

router.patch(
  "/appointments/:id/status",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const updated = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );
    if (!updated) {
      res.status(404);
      throw new Error("Appointment not found.");
    }
    return res.json(updated);
  })
);

router.get(
  "/contacts",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const rows = await ContactMessage.find().sort({ createdAt: -1 });
    return res.json(rows);
  })
);

router.get(
  "/measurements",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const rows = await Measurement.find({ source: "online" })
      .populate("customer", "name phone email")
      .sort({ createdAt: -1 });
    return res.json(rows);
  })
);

router.patch(
  "/measurements/:id/status",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const nextStatus = String(req.body.status || "").trim();
    if (!["new", "in_progress", "completed"].includes(nextStatus)) {
      res.status(400);
      throw new Error("Invalid measurement status.");
    }

    const updated = await Measurement.findByIdAndUpdate(
      req.params.id,
      { status: nextStatus },
      { new: true, runValidators: true }
    );

    if (!updated) {
      res.status(404);
      throw new Error("Measurement lead not found.");
    }

    return res.json(updated);
  })
);

router.patch(
  "/contacts/:id/status",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );
    if (!updated) {
      res.status(404);
      throw new Error("Contact message not found.");
    }
    return res.json(updated);
  })
);

router.get(
  "/gallery",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const rows = await GalleryImage.find().sort({ createdAt: -1 });
    return res.json(rows);
  })
);

router.post(
  "/gallery",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const created = await GalleryImage.create({
      ...req.body,
      uploadedBy: req.user._id
    });
    return res.status(201).json(created);
  })
);

router.put(
  "/gallery/:id",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const updated = await GalleryImage.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!updated) {
      res.status(404);
      throw new Error("Gallery image not found.");
    }
    return res.json(updated);
  })
);

router.delete(
  "/gallery/:id",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const deleted = await GalleryImage.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error("Gallery image not found.");
    }
    return res.json({ message: "Gallery image deleted." });
  })
);

export default router;
