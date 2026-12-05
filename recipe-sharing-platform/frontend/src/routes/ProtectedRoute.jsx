import { Navigate, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import Loader from "../components/common/Loader";

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loader />;

  return isAuthenticated ? (
    children
  ) : (
    <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />
  );
};

export default ProtectedRoute;
