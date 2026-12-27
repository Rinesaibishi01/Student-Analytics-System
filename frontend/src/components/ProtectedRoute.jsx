import { Navigate } from "react-router-dom";

// Vetëm për përvojën e përdoruesit. Mbrojtja e vërtetë bëhet në server me JWT dhe role.
const ProtectedRoute = ({ children, role }) => {
  const allowed = localStorage.getItem("token") && localStorage.getItem("role") === role;
  return allowed ? children : <Navigate to="/" replace />;
};

export default ProtectedRoute;
