import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { sendSms } from "../utils/sms.js";
import { ROLES } from "../utils/constants.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN, ROLES.STUDENT));

router.post(
  "/delivery-reminder",
  asyncHandler(async (req, res) => {
    const { orderId, phone, customerName, deliveryDate } = req.body;
    const smsText = `Hi ${customerName || "Customer"}, your order ${orderId} is ready for delivery on ${
      deliveryDate || "scheduled date"
    }. - StitchFlow`;
    const smsResult = await sendSms({ to: phone, message: smsText });
    return res.json({
      message: `Delivery reminder processed for order ${orderId}`,
      sms: smsResult
    });
  })
);

router.post(
  "/fee-reminder",
  asyncHandler(async (req, res) => {
    const { studentId, phone, studentName, dueAmount } = req.body;
    const smsText = `Hi ${studentName || "Student"}, your fee due amount is INR ${dueAmount || 0}. Please complete payment. - StitchFlow Academy`;
    const smsResult = await sendSms({ to: phone, message: smsText });
    return res.json({
      message: `Fee due reminder processed for student ${studentId}`,
      sms: smsResult
    });
  })
);

export default router;
