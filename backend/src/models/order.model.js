import mongoose from "mongoose";
import { ORDER_STATUS } from "../utils/constants.js";

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true
    },
    dressType: {
      type: String,
      required: true,
      trim: true
    },
    deliveryDate: {
      type: Date,
      required: true
    },
    trialDate: Date,
    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.CUTTING
    },
    referenceImageUrl: String,
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    advancePayment: {
      type: Number,
      default: 0,
      min: 0
    },
    balanceAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    notes: String,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);
export default Order;
