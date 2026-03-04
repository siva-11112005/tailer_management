import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { canAccessModule, getDefaultPathForUser } from "../data/nav.js";

const ProtectedRoute = ({ children, allowedRoles, moduleKey }) => {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return <div className="center-screen">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles?.length && !allowedRoles.includes(user?.role)) {
    return <Navigate to={getDefaultPathForUser(user)} replace />;
  }

  if (moduleKey && !canAccessModule(user, moduleKey)) {
    return <Navigate to={getDefaultPathForUser(user)} replace />;
  }

  return children;
};

export default ProtectedRoute;
