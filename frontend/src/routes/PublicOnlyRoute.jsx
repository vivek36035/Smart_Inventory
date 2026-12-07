import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Prevents already-logged-in users from seeing Login or Admin Registration pages.
 */
export default function PublicOnlyRoute() {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-500">Loading...</div>
      </div>
    );
  }

  if (isAuthenticated) {
    const homePath = user.role === 'ADMIN' ? '/admin/dashboard' : '/staff/dashboard';
    return <Navigate to={homePath} replace />;
  }

  return <Outlet />;
}
