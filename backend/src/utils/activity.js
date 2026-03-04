import Activity from "../models/activity.model.js";

export const logActivity = async ({ title, type, actor, metadata = {} }) => {
  try {
    await Activity.create({ title, type, actor, metadata });
  } catch (error) {
    // Keep main flow unaffected if activity logging fails.
  }
};
