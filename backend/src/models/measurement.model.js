import mongoose from "mongoose";

const measurementSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true
    },
    label: {
      type: String,
      trim: true,
      default: "Default"
    },
    chest: Number,
    waist: Number,
    shoulder: Number,
    sleeveLength: Number,
    pantLength: Number,
    hip: Number,
    neck: Number,
    notes: String,
    source: {
      type: String,
      enum: ["admin", "online"],
      default: "admin"
    },
    submittedName: {
      type: String,
      trim: true
    },
    submittedPhone: {
      type: String,
      trim: true
    },
    submittedEmail: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ["new", "in_progress", "completed"],
      default: "new"
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { timestamps: true }
);

const Measurement = mongoose.model("Measurement", measurementSchema);
export default Measurement;
