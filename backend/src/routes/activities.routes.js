import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import Activity from "../models/activity.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();
router.use(protect, authorize(ROLES.ADMIN));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const limit = Number(req.query.limit || 20);
    const rows = await Activity.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("actor", "name role");
    return res.json(rows);
  })
);

export default router;
