import express from "express";
import crypto from "crypto";
import asyncHandler from "../utils/asyncHandler.js";
import User from "../models/user.model.js";
import { protect } from "../middleware/auth.middleware.js";
import { signToken } from "../utils/token.js";
import { ROLES } from "../utils/constants.js";
import { sendOtp } from "../utils/sms.js";

const router = express.Router();
const OWNER_ADMIN_EMAIL = (
  process.env.OWNER_ADMIN_EMAIL || "sivasakthivelpalanisamy11@gmail.com"
)
  .toLowerCase()
  .trim();

const isOwnerAdmin = (user) => String(user?.email || "").toLowerCase() === OWNER_ADMIN_EMAIL;

const enforceOwnerRole = async (user) => {
  if (!user || !isOwnerAdmin(user)) return user;
  let changed = false;
  if (user.role !== ROLES.ADMIN) {
    user.role = ROLES.ADMIN;
    changed = true;
  }
  if (!user.isActive) {
    user.isActive = true;
    changed = true;
  }
  if (user.assignedModules?.length) {
    user.assignedModules = [];
    changed = true;
  }
  if (changed) {
    await user.save({ validateBeforeSave: false });
  }
  return user;
};

const sanitizePhone = (value) => String(value || "").replace(/\s+/g, "").trim();

const toPublicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || "",
  role: isOwnerAdmin(user) ? ROLES.ADMIN : user.role,
  assignedModules: isOwnerAdmin(user) ? [] : user.assignedModules || [],
  isActive: isOwnerAdmin(user) ? true : user.isActive,
  isOwner: isOwnerAdmin(user)
});

const canExposeResetToken = () =>
  process.env.NODE_ENV !== "production" || process.env.EXPOSE_RESET_TOKEN === "true";

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      res.status(400);
      throw new Error("Name, email and password are required.");
    }

    if (String(password).length < 6) {
      res.status(400);
      throw new Error("Password must be at least 6 characters.");
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    if (normalizedEmail === OWNER_ADMIN_EMAIL) {
      res.status(403);
      throw new Error("Owner admin account cannot be registered from public signup.");
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      res.status(409);
      throw new Error("An account with this email already exists.");
    }

    const normalizedPhone = sanitizePhone(phone);
    if (normalizedPhone) {
      const phoneExists = await User.findOne({ phone: normalizedPhone });
      if (phoneExists) {
        res.status(409);
        throw new Error("This mobile number is already linked to another account.");
      }
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      password,
      role: ROLES.CUSTOMER,
      assignedModules: []
    });

    const token = signToken({ id: user._id, role: user.role });

    return res.status(201).json({
      message: "Account created successfully.",
      token,
      user: toPublicUser(user)
    });
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error("Email and password are required.");
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      res.status(401);
      throw new Error("Invalid email or password.");
    }

    await enforceOwnerRole(user);

    if (!user.isActive) {
      res.status(403);
      throw new Error("Account is inactive. Please contact admin.");
    }

    const passwordMatch = await user.comparePassword(password);
    if (!passwordMatch) {
      res.status(401);
      throw new Error("Invalid email or password.");
    }

    if (user.role === ROLES.ADMIN && !isOwnerAdmin(user)) {
      res.status(403);
      throw new Error("Only owner admin account is allowed for admin access.");
    }

    const token = signToken({ id: user._id, role: user.role });

    return res.json({
      token,
      user: toPublicUser(user)
    });
  })
);

router.post(
  "/forgot-password",
  asyncHandler(async (req, res) => {
    const { email } = req.body;
    if (!email) {
      res.status(400);
      throw new Error("Email is required.");
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.json({
        message:
          "If an account with that email exists, a password reset token has been generated."
      });
    }

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const payload = {
      message:
        "If an account with that email exists, a password reset token has been generated."
    };

    if (canExposeResetToken()) {
      const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");
      payload.resetToken = resetToken;
      payload.resetUrl = `${clientUrl}/reset-password?token=${resetToken}`;
    }

    return res.json(payload);
  })
);

router.post(
  "/reset-password",
  asyncHandler(async (req, res) => {
    const { token, password } = req.body;

    if (!token || !password) {
      res.status(400);
      throw new Error("Reset token and new password are required.");
    }

    if (String(password).length < 6) {
      res.status(400);
      throw new Error("Password must be at least 6 characters.");
    }

    const hashedToken = crypto.createHash("sha256").update(String(token)).digest("hex");

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() }
    });

    if (!user) {
      res.status(400);
      throw new Error("Invalid or expired reset token.");
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    const authToken = signToken({ id: user._id, role: user.role });

    return res.json({
      message: "Password reset successful.",
      token: authToken,
      user: toPublicUser(user)
    });
  })
);

router.patch(
  "/profile/mobile",
  protect,
  asyncHandler(async (req, res) => {
    const { phone } = req.body;
    const normalizedPhone = sanitizePhone(phone);

    if (!normalizedPhone) {
      res.status(400);
      throw new Error("Mobile number is required.");
    }

    if (!/^\+?\d{10,15}$/.test(normalizedPhone)) {
      res.status(400);
      throw new Error("Enter a valid mobile number.");
    }

    const phoneExists = await User.findOne({
      _id: { $ne: req.user._id },
      phone: normalizedPhone
    });

    if (phoneExists) {
      res.status(409);
      throw new Error("This mobile number is already linked to another account.");
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { phone: normalizedPhone },
      { new: true }
    );

    return res.json({
      message: "Mobile number updated successfully.",
      user: toPublicUser(updated)
    });
  })
);

router.post(
  "/profile/change-password",
  protect,
  asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      res.status(400);
      throw new Error("Old password and new password are required.");
    }

    if (String(newPassword).length < 6) {
      res.status(400);
      throw new Error("New password must be at least 6 characters.");
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user) {
      res.status(404);
      throw new Error("User not found.");
    }

    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      res.status(400);
      throw new Error("Old password is incorrect.");
    }

    user.password = newPassword;
    user.passwordOtpCode = undefined;
    user.passwordOtpExpires = undefined;
    await user.save();

    const token = signToken({ id: user._id, role: user.role });

    return res.json({
      message: "Password changed successfully.",
      token,
      user: toPublicUser(user)
    });
  })
);

router.post(
  "/profile/password-otp/send",
  protect,
  asyncHandler(async (req, res) => {
    const inputPhone = sanitizePhone(req.body.phone);
    const user = await User.findById(req.user._id).select("+passwordOtpCode +passwordOtpExpires");
    if (!user) {
      res.status(404);
      throw new Error("User not found.");
    }

    const targetPhone = inputPhone || sanitizePhone(user.phone);
    if (!targetPhone) {
      res.status(400);
      throw new Error("Add mobile number first, then request OTP.");
    }

    if (!/^\+?\d{10,15}$/.test(targetPhone)) {
      res.status(400);
      throw new Error("Enter a valid mobile number.");
    }

    const phoneExists = await User.findOne({
      _id: { $ne: req.user._id },
      phone: targetPhone
    });
    if (phoneExists) {
      res.status(409);
      throw new Error("This mobile number is already linked to another account.");
    }

    user.phone = targetPhone;
    const otp = user.createPasswordOtp();
    await user.save({ validateBeforeSave: false });

    const smsResult = await sendOtp({ to: targetPhone, otp });

    const payload = {
      message: smsResult?.sent ? "Password OTP sent to mobile number." : "OTP generated, but SMS delivery failed.",
      sms: smsResult
    };

    if (canExposeResetToken()) {
      payload.otp = otp;
    }

    return res.json(payload);
  })
);

router.post(
  "/profile/password-otp/verify",
  protect,
  asyncHandler(async (req, res) => {
    const { otp, newPassword } = req.body;

    if (!otp || !newPassword) {
      res.status(400);
      throw new Error("OTP and new password are required.");
    }

    if (String(newPassword).length < 6) {
      res.status(400);
      throw new Error("New password must be at least 6 characters.");
    }

    const user = await User.findById(req.user._id).select(
      "+password +passwordOtpCode +passwordOtpExpires"
    );
    if (!user) {
      res.status(404);
      throw new Error("User not found.");
    }

    if (!user.passwordOtpCode || !user.passwordOtpExpires || user.passwordOtpExpires < new Date()) {
      res.status(400);
      throw new Error("OTP is invalid or expired.");
    }

    const hashedOtp = crypto.createHash("sha256").update(String(otp)).digest("hex");
    if (hashedOtp !== user.passwordOtpCode) {
      res.status(400);
      throw new Error("OTP is invalid or expired.");
    }

    user.password = newPassword;
    user.passwordOtpCode = undefined;
    user.passwordOtpExpires = undefined;
    await user.save();

    const token = signToken({ id: user._id, role: user.role });

    return res.json({
      message: "Password changed successfully using OTP.",
      token,
      user: toPublicUser(user)
    });
  })
);

router.get(
  "/me",
  protect,
  asyncHandler(async (req, res) => {
    return res.json(toPublicUser(req.user));
  })
);

router.post(
  "/logout",
  protect,
  asyncHandler(async (req, res) => {
    return res.json({ message: "Logged out. Remove token on client side." });
  })
);

export default router;
