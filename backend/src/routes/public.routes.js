import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import Appointment from "../models/appointment.model.js";
import ContactMessage from "../models/contactMessage.model.js";
import GalleryImage from "../models/galleryImage.model.js";
import Course from "../models/course.model.js";
import Customer from "../models/customer.model.js";
import Measurement from "../models/measurement.model.js";
import { logActivity } from "../utils/activity.js";
import { getStudioSettings } from "../utils/studioSettings.js";

const router = express.Router();

router.get(
  "/meta",
  asyncHandler(async (req, res) => {
    const meta = await getStudioSettings();
    return res.json(meta);
  })
);

router.get(
  "/gallery",
  asyncHandler(async (req, res) => {
    const rows = await GalleryImage.find({ isActive: true }).sort({ createdAt: -1 });
    return res.json(rows);
  })
);

router.get(
  "/courses",
  asyncHandler(async (req, res) => {
    const rows = await Course.find({ active: true })
      .select("name level durationWeeks fee description syllabusModules")
      .sort({ createdAt: 1 });

    const levelOrder = new Map([
      ["beginner", 1],
      ["intermediate", 2],
      ["advanced", 3],
      ["expert", 4]
    ]);

    const orderedRows = [...rows].sort((a, b) => {
      const aLevel = levelOrder.get(String(a.level || "").toLowerCase()) || 999;
      const bLevel = levelOrder.get(String(b.level || "").toLowerCase()) || 999;
      if (aLevel !== bLevel) return aLevel - bLevel;
      return Number(a.fee || 0) - Number(b.fee || 0);
    });

    return res.json(orderedRows);
  })
);

router.post(
  "/appointments",
  asyncHandler(async (req, res) => {
    const { name, phone, date, serviceType, notes } = req.body;
    if (!name || !phone || !date || !serviceType) {
      res.status(400);
      throw new Error("name, phone, date, serviceType are required.");
    }

    const created = await Appointment.create({
      name,
      phone,
      date,
      serviceType,
      notes
    });

    await logActivity({
      title: `New appointment booking from ${created.name}`,
      type: "appointment.created",
      metadata: { appointmentId: created._id }
    });

    return res.status(201).json({
      message: "Appointment booked successfully.",
      appointmentId: created._id
    });
  })
);

router.post(
  "/contact",
  asyncHandler(async (req, res) => {
    const { name, email, phone, message } = req.body;
    if (!name || !email || !message) {
      res.status(400);
      throw new Error("name, email, message are required.");
    }

    const created = await ContactMessage.create({
      name,
      email,
      phone,
      message
    });

    await logActivity({
      title: `New contact message from ${created.name}`,
      type: "contact.created",
      metadata: { messageId: created._id }
    });

    return res.status(201).json({
      message: "Contact message submitted successfully.",
      contactId: created._id
    });
  })
);

router.post(
  "/measurements",
  asyncHandler(async (req, res) => {
    const {
      name,
      phone,
      email,
      address,
      label,
      chest,
      waist,
      shoulder,
      sleeveLength,
      pantLength,
      hip,
      neck,
      notes
    } = req.body;

    if (!name || !phone) {
      res.status(400);
      throw new Error("name and phone are required.");
    }

    const normalizedPhone = String(phone).replace(/\s+/g, "").trim();
    let customer = await Customer.findOne({ phone: normalizedPhone });

    if (!customer) {
      customer = await Customer.create({
        name: String(name).trim(),
        phone: normalizedPhone,
        email: String(email || "").trim(),
        address: String(address || "").trim(),
        notes: "Created from online measurement form."
      });
    } else {
      let changed = false;
      if (!customer.email && email) {
        customer.email = String(email).trim();
        changed = true;
      }
      if (!customer.address && address) {
        customer.address = String(address).trim();
        changed = true;
      }
      if (changed) {
        await customer.save();
      }
    }

    const toNumber = (value) => {
      if (value === null || value === undefined || value === "") return undefined;
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : undefined;
    };

    const measurement = await Measurement.create({
      customer: customer._id,
      label: String(label || "Online Submission").trim(),
      chest: toNumber(chest),
      waist: toNumber(waist),
      shoulder: toNumber(shoulder),
      sleeveLength: toNumber(sleeveLength),
      pantLength: toNumber(pantLength),
      hip: toNumber(hip),
      neck: toNumber(neck),
      notes: String(notes || "").trim(),
      source: "online",
      submittedName: String(name).trim(),
      submittedPhone: normalizedPhone,
      submittedEmail: String(email || "").trim()
    });

    await logActivity({
      title: `Online measurement submitted by ${name}`,
      type: "measurement.online.created",
      metadata: { measurementId: measurement._id, customerId: customer._id }
    });

    return res.status(201).json({
      message: "Measurement submitted successfully.",
      measurementId: measurement._id,
      customerId: customer._id
    });
  })
);

export default router;
