import mongoose from "mongoose";

const appSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "studio",
      unique: true
    },
    studioName: {
      type: String,
      trim: true,
      default: "StitchFlow"
    },
    adminPhone: {
      type: String,
      trim: true,
      default: "+919000000000"
    },
    whatsappNumber: {
      type: String,
      trim: true,
      default: "919000000000"
    },
    hours: {
      type: String,
      trim: true,
      default: "9:00 AM - 8:00 PM (Mon-Sat)"
    },
    address: {
      type: String,
      trim: true,
      default: "Chennai, Tamil Nadu"
    },
    mapEmbedUrl: {
      type: String,
      trim: true,
      default: "https://www.google.com/maps?q=Chennai&output=embed"
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { timestamps: true }
);

const AppSetting = mongoose.model("AppSetting", appSettingSchema);
export default AppSetting;
