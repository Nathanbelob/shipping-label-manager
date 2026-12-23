import { Navigate, Outlet } from 'react-router-dom';
import { Spinner } from '../../../components/ui/Spinner';
import { useAuth } from '../hooks/useAuth';

export function GuestRoute() {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Spinner size="md" className="text-blue-600" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/labels/new" replace />;
  }

  return <Outlet />;
}
