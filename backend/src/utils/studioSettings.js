import AppSetting from "../models/appSetting.model.js";

const DEFAULT_MAP_URL = "https://www.google.com/maps?q=Chennai&output=embed";

const normalizeText = (value) => String(value || "").trim();
const normalizeWhatsapp = (value) => String(value || "").replace(/\D/g, "");

export const getDefaultStudioSettings = () => {
  const adminPhone = normalizeText(process.env.ADMIN_PHONE || "+919000000000");
  const whatsappFromAdmin = normalizeWhatsapp(adminPhone);
  const configuredWhatsapp = normalizeWhatsapp(process.env.WHATSAPP_NUMBER || "");

  return {
    studioName: normalizeText(process.env.STUDIO_NAME || "StitchFlow"),
    adminPhone,
    whatsappNumber: configuredWhatsapp || whatsappFromAdmin || "919000000000",
    hours: normalizeText(process.env.STUDIO_HOURS || "9:00 AM - 8:00 PM (Mon-Sat)"),
    address: normalizeText(process.env.STUDIO_ADDRESS || "Chennai, Tamil Nadu"),
    mapEmbedUrl: normalizeText(process.env.STUDIO_MAP_EMBED_URL || DEFAULT_MAP_URL)
  };
};

const mergeStudioSettings = (base, patch = {}) => {
  const merged = {
    studioName: normalizeText(patch.studioName ?? base.studioName),
    adminPhone: normalizeText(patch.adminPhone ?? base.adminPhone),
    whatsappNumber: normalizeWhatsapp(patch.whatsappNumber ?? base.whatsappNumber),
    hours: normalizeText(patch.hours ?? base.hours),
    address: normalizeText(patch.address ?? base.address),
    mapEmbedUrl: normalizeText(patch.mapEmbedUrl ?? base.mapEmbedUrl)
  };

  if (!merged.whatsappNumber) {
    merged.whatsappNumber = normalizeWhatsapp(merged.adminPhone) || normalizeWhatsapp(base.adminPhone);
  }

  if (!merged.mapEmbedUrl) {
    merged.mapEmbedUrl = base.mapEmbedUrl || DEFAULT_MAP_URL;
  }

  return merged;
};

export const getStudioSettings = async () => {
  const defaults = getDefaultStudioSettings();
  const settings = await AppSetting.findOne({ key: "studio" }).lean();
  if (!settings) return defaults;
  return mergeStudioSettings(defaults, settings);
};

export const saveStudioSettings = async ({ patch, updatedBy }) => {
  const defaults = getDefaultStudioSettings();
  const existing = await AppSetting.findOne({ key: "studio" });

  if (!existing) {
    const initial = mergeStudioSettings(defaults, patch);
    const created = await AppSetting.create({
      key: "studio",
      ...initial,
      updatedBy
    });
    return mergeStudioSettings(defaults, created.toObject());
  }

  const current = mergeStudioSettings(defaults, existing.toObject());
  const next = mergeStudioSettings(current, patch);
  Object.assign(existing, next, { updatedBy });
  await existing.save();
  return next;
};
