import mongoose from "mongoose";

const batchScheduleSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true
    },
    batch: {
      type: String,
      required: true,
      trim: true
    },
    classDate: {
      type: Date,
      required: true
    },
    startTime: {
      type: String,
      required: true
    },
    endTime: {
      type: String,
      required: true
    },
    topic: {
      type: String,
      required: true,
      trim: true
    },
    trainer: {
      type: String,
      trim: true
    },
    notes: String
  },
  { timestamps: true }
);

const BatchSchedule = mongoose.model("BatchSchedule", batchScheduleSchema);
export default BatchSchedule;
