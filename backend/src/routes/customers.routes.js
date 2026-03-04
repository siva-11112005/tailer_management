import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import Customer from "../models/customer.model.js";
import Measurement from "../models/measurement.model.js";
import Order from "../models/order.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { logActivity } from "../utils/activity.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { phone, q } = req.query;
    const filter = {};

    if (phone) {
      filter.phone = { $regex: phone, $options: "i" };
    }
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { phone: { $regex: q, $options: "i" } }
      ];
    }

    const customers = await Customer.find(filter).sort({ createdAt: -1 });
    return res.json(customers);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const payload = req.body;
    const created = await Customer.create(payload);

    await logActivity({
      title: `Customer ${created.name} added`,
      type: "customer.created",
      actor: req.user._id,
      metadata: { customerId: created._id }
    });

    return res.status(201).json(created);
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      res.status(404);
      throw new Error("Customer not found.");
    }

    const [measurements, orders] = await Promise.all([
      Measurement.find({ customer: req.params.id }).sort({ createdAt: -1 }),
      Order.find({ customer: req.params.id }).sort({ createdAt: -1 })
    ]);

    return res.json({ customer, measurements, orders });
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const updated = await Customer.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updated) {
      res.status(404);
      throw new Error("Customer not found.");
    }

    return res.json(updated);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const deleted = await Customer.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error("Customer not found.");
    }

    await Promise.all([
      Measurement.deleteMany({ customer: req.params.id }),
      Order.deleteMany({ customer: req.params.id })
    ]);

    return res.json({ message: "Customer deleted." });
  })
);

export default router;
