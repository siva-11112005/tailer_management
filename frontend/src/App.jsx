import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { canAccessModule, getDefaultPathForUser, ROLES } from "./data/nav.js";

const AppLayout = lazy(() => import("./layouts/AppLayout.jsx"));
const LoginPage = lazy(() => import("./pages/auth/LoginPage.jsx"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage.jsx"));
const ForgotPasswordPage = lazy(() => import("./pages/auth/ForgotPasswordPage.jsx"));
const ResetPasswordPage = lazy(() => import("./pages/auth/ResetPasswordPage.jsx"));
const CustomersPage = lazy(() => import("./pages/customers/CustomersPage.jsx"));
const DashboardPage = lazy(() => import("./pages/dashboard/DashboardPage.jsx"));
const OrdersPage = lazy(() => import("./pages/orders/OrdersPage.jsx"));
const BillingPage = lazy(() => import("./pages/billing/BillingPage.jsx"));
const ExpensesPage = lazy(() => import("./pages/expenses/ExpensesPage.jsx"));
const StudentsPage = lazy(() => import("./pages/students/StudentsPage.jsx"));
const InventoryPage = lazy(() => import("./pages/inventory/InventoryPage.jsx"));
const ReportsPage = lazy(() => import("./pages/reports/ReportsPage.jsx"));
const NotificationsPage = lazy(() => import("./pages/notifications/NotificationsPage.jsx"));
const SettingsPage = lazy(() => import("./pages/settings/SettingsPage.jsx"));
const PublicWebsitePage = lazy(() => import("./pages/website/PublicWebsitePage.jsx"));

const RoleHome = () => {
  const { user } = useAuth();
  if (user?.role === ROLES.ADMIN || canAccessModule(user, "dashboard")) {
    return <DashboardPage />;
  }
  return <Navigate to={getDefaultPathForUser(user)} replace />;
};

const RouteLoader = () => (
  <div className="center-screen">
    <p className="muted">Loading...</p>
  </div>
);

const App = () => {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/public" element={<PublicWebsitePage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<RoleHome />} />
          <Route
            path="customers"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN]} moduleKey="customers">
                <CustomersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="orders"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN]} moduleKey="orders">
                <OrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="billing"
            element={
              <ProtectedRoute moduleKey="billing">
                <BillingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="expenses"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN]} moduleKey="expenses">
                <ExpensesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="students"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.STUDENT, ROLES.STAFF]} moduleKey="students">
                <StudentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="inventory"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN]} moduleKey="inventory">
                <InventoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="reports"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.STUDENT]} moduleKey="reports">
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="notifications"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.STUDENT]} moduleKey="notifications">
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="website"
            element={
              <ProtectedRoute moduleKey="website">
                <PublicWebsitePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="settings"
            element={
              <ProtectedRoute moduleKey="profile">
                <SettingsPage />
              </ProtectedRoute>
            }
          />
        </Route>
      </Routes>
    </Suspense>
  );
};

export default App;
