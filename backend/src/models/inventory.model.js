import mongoose from "mongoose";
import { INVENTORY_CATEGORIES } from "../utils/constants.js";

const usageSchema = new mongoose.Schema(
  {
    quantity: {
      type: Number,
      required: true,
      min: 0
    },
    usedAt: {
      type: Date,
      default: Date.now
    },
    notes: String
  },
  { _id: false }
);

const inventorySchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      enum: INVENTORY_CATEGORIES,
      required: true
    },
    quantity: {
      type: Number,
      default: 0
    },
    unit: {
      type: String,
      default: "pcs"
    },
    lowStockThreshold: {
      type: Number,
      default: 10
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier"
    },
    usageHistory: [usageSchema]
  },
  { timestamps: true }
);

const InventoryItem = mongoose.model("InventoryItem", inventorySchema);
export default InventoryItem;
