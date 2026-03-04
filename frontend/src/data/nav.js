import {
  BarChart3,
  Bell,
  Boxes,
  CircleDollarSign,
  Wallet,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Shirt,
  UserRoundSearch,
  Globe
} from "lucide-react";

export const ROLES = {
  ADMIN: "admin",
  STUDENT: "student",
  CUSTOMER: "customer",
  STAFF: "staff"
};

export const CUSTOMER_ALLOWED_MODULES = ["website", "billing", "profile"];
export const STAFF_ALLOWED_MODULES = [
  "dashboard",
  "students",
  "profile"
];

export const STUDENT_MODULE_OPTIONS = [
  { key: "dashboard", label: "Dashboard" },
  { key: "students", label: "Students" },
  { key: "billing", label: "Billing" },
  { key: "reports", label: "Reports" },
  { key: "notifications", label: "Notifications" },
  { key: "website", label: "Website" }
];

export const MODULE_TO_PATH = {
  dashboard: "/",
  customers: "/customers",
  orders: "/orders",
  billing: "/billing",
  expenses: "/expenses",
  students: "/students",
  inventory: "/inventory",
  reports: "/reports",
  notifications: "/notifications",
  website: "/website",
  settings: "/settings",
  profile: "/settings"
};

const fullNav = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    path: "/",
    moduleKey: "dashboard",
    roles: [ROLES.ADMIN, ROLES.STUDENT, ROLES.STAFF]
  },
  { label: "Customers", icon: UserRoundSearch, path: "/customers", moduleKey: "customers", roles: [ROLES.ADMIN] },
  { label: "Orders", icon: Shirt, path: "/orders", moduleKey: "orders", roles: [ROLES.ADMIN] },
  {
    label: "Billing",
    icon: CircleDollarSign,
    path: "/billing",
    moduleKey: "billing",
    roles: [ROLES.ADMIN, ROLES.STUDENT, ROLES.CUSTOMER]
  },
  { label: "Expenses", icon: Wallet, path: "/expenses", moduleKey: "expenses", roles: [ROLES.ADMIN] },
  {
    label: "Students",
    icon: GraduationCap,
    path: "/students",
    moduleKey: "students",
    roles: [ROLES.ADMIN, ROLES.STUDENT, ROLES.STAFF]
  },
  { label: "Inventory", icon: Boxes, path: "/inventory", moduleKey: "inventory", roles: [ROLES.ADMIN] },
  {
    label: "Reports",
    icon: BarChart3,
    path: "/reports",
    moduleKey: "reports",
    roles: [ROLES.ADMIN, ROLES.STUDENT]
  },
  {
    label: "Notifications",
    icon: Bell,
    path: "/notifications",
    moduleKey: "notifications",
    roles: [ROLES.ADMIN, ROLES.STUDENT]
  },
  {
    label: "Website",
    icon: Globe,
    path: "/website",
    moduleKey: "website",
    roles: [ROLES.ADMIN, ROLES.STUDENT, ROLES.CUSTOMER]
  },
  {
    label: "Settings",
    icon: Settings,
    path: "/settings",
    moduleKey: "profile",
    roles: [ROLES.ADMIN, ROLES.STUDENT, ROLES.CUSTOMER, ROLES.STAFF]
  }
];

const getAllowedModulesForUser = (user) => {
  if (!user) return [];
  if (user.role === ROLES.ADMIN) return fullNav.map((item) => item.moduleKey);
  if (user.role === ROLES.CUSTOMER) return CUSTOMER_ALLOWED_MODULES;
  if (user.role === ROLES.STAFF) return STAFF_ALLOWED_MODULES;
  if (user.role === ROLES.STUDENT) return Array.isArray(user.assignedModules) ? user.assignedModules : [];
  return [];
};

export const canAccessModule = (user, moduleKey) => {
  if (!user) return false;
  if (moduleKey === "profile") return true;
  if (user.role === ROLES.ADMIN) return true;
  const allowedModules = new Set(getAllowedModulesForUser(user));
  return allowedModules.has(moduleKey);
};

export const getDefaultPathForUser = (user) => {
  if (!user) return "/login";
  if (user.role === ROLES.ADMIN) return "/";

  const allowedModules = getAllowedModulesForUser(user);
  const first = allowedModules.find((key) => MODULE_TO_PATH[key]);
  return first ? MODULE_TO_PATH[first] : "/website";
};

export const getAppNav = (user) =>
  fullNav.filter((item) => item.roles.includes(user?.role) && canAccessModule(user, item.moduleKey));
