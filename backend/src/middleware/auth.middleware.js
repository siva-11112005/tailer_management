import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { ROLES } from "../utils/constants.js";

const OWNER_ADMIN_EMAIL = (
  process.env.OWNER_ADMIN_EMAIL || "sivasakthivelpalanisamy11@gmail.com"
)
  .toLowerCase()
  .trim();

export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized. Missing token." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (user && String(user.email).toLowerCase() === OWNER_ADMIN_EMAIL) {
      let changed = false;
      if (user.role !== ROLES.ADMIN) {
        user.role = ROLES.ADMIN;
        changed = true;
      }
      if (!user.isActive) {
        user.isActive = true;
        changed = true;
      }
      if (user.assignedModules?.length) {
        user.assignedModules = [];
        changed = true;
      }
      if (changed) {
        await user.save();
      }
    }

    if (!user || !user.isActive) {
      return res.status(401).json({ message: "Unauthorized. Invalid user." });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ message: "Unauthorized. Invalid token." });
  }
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Forbidden. Insufficient role." });
  }
  return next();
};
