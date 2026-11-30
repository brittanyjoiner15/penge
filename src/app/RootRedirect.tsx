import { Navigate } from 'react-router-dom';
import { useDebt } from '@/app/DebtContext';
import { FullScreenSpinner } from '@/components/FullScreenSpinner';

/**
 * Entry point for a signed-in user: send them to onboarding until they've set
 * up their debt, then to the home/progress screen.
 */
export function RootRedirect() {
  const { debt, loading } = useDebt();

  if (loading) return <FullScreenSpinner />;
  return <Navigate to={debt ? '/home' : '/onboarding'} replace />;
}
