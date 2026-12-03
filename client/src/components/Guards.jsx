import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Loading } from './ui.jsx';

/** Signed-in customers only. Sends everyone else to /login and back afterwards. */
export function RequireAuth() {
  const { fbUser, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!fbUser) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

/** Admins only. The server checks the role again on every admin API call. */
export function RequireAdmin() {
  const { fbUser, profile, isAdmin, loading } = useAuth();
  const location = useLocation();
  if (loading || (fbUser && !profile)) return <Loading />;
  if (!fbUser) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
