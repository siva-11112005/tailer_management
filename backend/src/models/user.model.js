import bcrypt from "bcryptjs";
import crypto from "crypto";
import mongoose from "mongoose";
import { ROLES, STUDENT_MODULE_KEYS } from "../utils/constants.js";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      trim: true,
      default: ""
    },
    password: {
      type: String,
      required: true,
      minlength: 6
    },
    passwordResetToken: {
      type: String,
      select: false
    },
    passwordResetExpires: {
      type: Date,
      select: false
    },
    passwordOtpCode: {
      type: String,
      select: false
    },
    passwordOtpExpires: {
      type: Date,
      select: false
    },
    role: {
      type: String,
      enum: [ROLES.ADMIN, ROLES.STUDENT, ROLES.CUSTOMER, ROLES.STAFF],
      default: ROLES.CUSTOMER
    },
    assignedModules: {
      type: [String],
      default: [],
      enum: STUDENT_MODULE_KEYS
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

userSchema.methods.createPasswordResetToken = function createPasswordResetToken() {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

  this.passwordResetToken = hashedToken;
  this.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);

  return rawToken;
};

userSchema.methods.createPasswordOtp = function createPasswordOtp() {
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  this.passwordOtpCode = crypto.createHash("sha256").update(otp).digest("hex");
  this.passwordOtpExpires = new Date(Date.now() + 5 * 60 * 1000);
  return otp;
};

const User = mongoose.model("User", userSchema);
export default User;
