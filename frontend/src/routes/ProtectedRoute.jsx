import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Protects private routes and enforces role-based access.
 * Redirects unauthenticated visitors to /login.
 * Redirects users with unauthorized roles to their own dashboard.
 */
export default function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-500">Verifying session...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallbackPath = user.role === 'ADMIN' ? '/admin/dashboard' : '/staff/dashboard';
    return <Navigate to={fallbackPath} replace />;
  }

  return <Outlet />;
}
