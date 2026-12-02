import { Navigate, useLocation } from "react-router-dom";
import { getAdminToken } from "../../lib/tokens";

// Guards every /admin page. No admin token -> go to /admin/login,
// remembering which page was asked for so login can send them back.
const RequireAdmin = ({ children }) => {
  const location = useLocation();

  if (!getAdminToken()) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return children;
};

export default RequireAdmin;