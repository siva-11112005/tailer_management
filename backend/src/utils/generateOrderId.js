import Order from "../models/order.model.js";

export const generateOrderId = async () => {
  const count = await Order.countDocuments();
  const next = String(count + 1).padStart(6, "0");
  return `ORD-${next}`;
};
