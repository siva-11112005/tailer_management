import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import User from "../models/user.model.js";
import { authorize, protect } from "../middleware/auth.middleware.js";
import { ROLES, STUDENT_MODULE_KEYS } from "../utils/constants.js";
import { logActivity } from "../utils/activity.js";

const router = express.Router();
const OWNER_ADMIN_EMAIL = (
  process.env.OWNER_ADMIN_EMAIL || "sivasakthivelpalanisamy11@gmail.com"
)
  .toLowerCase()
  .trim();

const EDITABLE_ROLES = [ROLES.CUSTOMER, ROLES.STUDENT, ROLES.STAFF];

const isOwnerEmail = (email) => String(email || "").toLowerCase().trim() === OWNER_ADMIN_EMAIL;

const toPublicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || "",
  role: isOwnerEmail(user.email) ? ROLES.ADMIN : user.role,
  assignedModules: isOwnerEmail(user.email) ? [] : user.assignedModules || [],
  isActive: isOwnerEmail(user.email) ? true : user.isActive,
  isOwner: isOwnerEmail(user.email)
});

const sanitizeModules = (modules) => {
  if (!Array.isArray(modules)) return [];
  const allowed = new Set(STUDENT_MODULE_KEYS);
  return [
    ...new Set(
      modules
        .map((entry) => String(entry || "").trim())
        .filter((entry) => allowed.has(entry))
    )
  ];
};

const normalizeRole = (role, fallback = ROLES.CUSTOMER) => {
  const normalized = String(role || "").trim().toLowerCase();
  return EDITABLE_ROLES.includes(normalized) ? normalized : fallback;
};

const sanitizePhone = (phone) => String(phone || "").replace(/\s+/g, "").trim();

const assertOwnerNotModified = (user, res) => {
  if (isOwnerEmail(user?.email)) {
    res.status(403);
    throw new Error("Owner admin account cannot be modified.");
  }
};

const ensureOwnerState = async (user) => {
  if (!isOwnerEmail(user?.email)) return user;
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
    await user.save({ validateBeforeSave: false });
  }
  return user;
};

const ensureUniqueContact = async ({ email, phone, excludeId, res }) => {
  if (email) {
    const emailExists = await User.findOne({
      _id: { $ne: excludeId },
      email: String(email).toLowerCase()
    });
    if (emailExists) {
      res.status(409);
      throw new Error("Email already exists.");
    }
  }

  if (phone) {
    const phoneExists = await User.findOne({
      _id: { $ne: excludeId },
      phone: sanitizePhone(phone)
    });
    if (phoneExists) {
      res.status(409);
      throw new Error("Mobile number already exists.");
    }
  }
};

router.use(protect);

router.get(
  "/",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const filter = req.user.role === ROLES.STAFF ? { role: ROLES.STUDENT } : {};
    const users = await User.find(filter).select("-password").sort({ createdAt: -1 });
    const normalizedUsers = await Promise.all(users.map((entry) => ensureOwnerState(entry)));
    return res.json(normalizedUsers.map(toPublicUser));
  })
);

router.post(
  "/",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { name, email, password, phone, role, assignedModules } = req.body;
    if (!name || !email || !password) {
      res.status(400);
      throw new Error("name, email, password are required.");
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    if (normalizedEmail === OWNER_ADMIN_EMAIL) {
      res.status(403);
      throw new Error("Owner admin account cannot be created from this form.");
    }

    await ensureUniqueContact({ email: normalizedEmail, phone, excludeId: null, res });

    const normalizedRole = normalizeRole(role, ROLES.CUSTOMER);
    const modules = normalizedRole === ROLES.STUDENT ? sanitizeModules(assignedModules) : [];

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: sanitizePhone(phone),
      password,
      role: normalizedRole,
      assignedModules: modules
    });

    await logActivity({
      title: `User ${user.name} created`,
      type: "user.created",
      actor: req.user._id,
      metadata: { userId: user._id }
    });

    return res.status(201).json(toPublicUser(user));
  })
);

router.patch(
  "/:id/status",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { isActive } = req.body;
    const existing = await User.findById(req.params.id);
    if (!existing) {
      res.status(404);
      throw new Error("User not found.");
    }

    assertOwnerNotModified(existing, res);
    existing.isActive = Boolean(isActive);
    await existing.save();

    return res.json(toPublicUser(existing));
  })
);

router.patch(
  "/:id/access",
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { role, assignedModules, isActive } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error("User not found.");
    }

    assertOwnerNotModified(user, res);

    const nextRole = normalizeRole(role, user.role);
    user.role = nextRole;
    user.assignedModules = nextRole === ROLES.STUDENT ? sanitizeModules(assignedModules) : [];

    if (isActive !== undefined) {
      user.isActive = Boolean(isActive);
    }

    await user.save();
    return res.json(toPublicUser(user));
  })
);

router.patch(
  "/:id/student-support",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const { name, email, phone, role, assignedModules, isActive } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error("User not found.");
    }

    assertOwnerNotModified(user, res);

    if (req.user.role === ROLES.STAFF && user.role !== ROLES.STUDENT) {
      res.status(403);
      throw new Error("Staff can only modify student accounts.");
    }

    if (name !== undefined) user.name = String(name || "").trim();
    if (email !== undefined) user.email = String(email || "").toLowerCase().trim();
    if (phone !== undefined) user.phone = sanitizePhone(phone);

    if (role !== undefined) {
      const nextRole = normalizeRole(role, user.role);
      if (req.user.role === ROLES.STAFF && nextRole !== ROLES.STUDENT) {
        res.status(403);
        throw new Error("Staff cannot change role to non-student.");
      }
      user.role = nextRole;
    }

    if (assignedModules !== undefined) {
      if (user.role === ROLES.STUDENT) {
        user.assignedModules = sanitizeModules(assignedModules);
      } else {
        user.assignedModules = [];
      }
    }

    if (isActive !== undefined) {
      user.isActive = Boolean(isActive);
    }

    await ensureUniqueContact({
      email: user.email,
      phone: user.phone,
      excludeId: user._id,
      res
    });

    await user.save();
    return res.json(toPublicUser(user));
  })
);

router.post(
  "/:id/student-password",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  asyncHandler(async (req, res) => {
    const { newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 6) {
      res.status(400);
      throw new Error("New password must be at least 6 characters.");
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error("User not found.");
    }

    assertOwnerNotModified(user, res);

    if (req.user.role === ROLES.STAFF && user.role !== ROLES.STUDENT) {
      res.status(403);
      throw new Error("Staff can only reset passwords for student accounts.");
    }

    user.password = String(newPassword);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.passwordOtpCode = undefined;
    user.passwordOtpExpires = undefined;
    await user.save();

    await logActivity({
      title: `Password reset for ${user.email}`,
      type: "user.password.reset",
      actor: req.user._id,
      metadata: { userId: user._id }
    });

    return res.json({ message: "Password updated successfully." });
  })
);

export default router;
