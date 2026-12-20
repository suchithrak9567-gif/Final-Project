import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { getHomePathForRole } from '../../utils/constants';

export function ProtectedRoute({ allowedRoles, children }) {
  const { user } = useSelector((state) => state.auth);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return children;
}
