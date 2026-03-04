import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    date: {
      type: Date,
      required: true
    },
    serviceType: {
      type: String,
      required: true,
      trim: true
    },
    notes: String,
    status: {
      type: String,
      enum: ["new", "confirmed", "completed", "cancelled"],
      default: "new"
    }
  },
  { timestamps: true }
);

const Appointment = mongoose.model("Appointment", appointmentSchema);
export default Appointment;
