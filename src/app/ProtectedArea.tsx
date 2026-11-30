import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/lib/auth/AuthProvider';
import { DebtProvider } from '@/app/DebtContext';
import { FullScreenSpinner } from '@/components/FullScreenSpinner';

/**
 * Gate for everything behind login. Waits for the initial session lookup,
 * redirects unauthenticated users to /signin, and otherwise provides the
 * shared debt state to the nested screens.
 */
export function ProtectedArea() {
  const { session, loading } = useAuth();

  if (loading) return <FullScreenSpinner />;
  if (!session) return <Navigate to="/signin" replace />;

  return (
    <DebtProvider>
      <Outlet />
    </DebtProvider>
  );
}
