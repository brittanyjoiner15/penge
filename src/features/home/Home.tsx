import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useDebt } from '@/app/DebtContext';
import { formatMoney } from '@/lib/format';

/**
 * Placeholder progress screen. Phase 5 builds the real mechanics (debt-free
 * date, principal-share trend, interest avoided, levels, cheer feed). For now
 * this proves a real user's stored debt renders with the count-up framing.
 */
export function Home() {
  const { signOut } = useAuth();
  const { debt } = useDebt();
  const navigate = useNavigate();

  // ProtectedArea guarantees auth; RootRedirect routes here only with a debt.
  if (!debt) {
    navigate('/onboarding', { replace: true });
    return null;
  }

  const paidOff = Math.max(0, Number(debt.original_balance) - Number(debt.current_balance));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-8 bg-slate-950 p-6 text-slate-100">
      <header className="flex items-center justify-between pt-4">
        <p className="text-sm font-medium tracking-widest text-emerald-400 uppercase">
          Penge
        </p>
        <button
          type="button"
          onClick={async () => {
            await signOut();
            navigate('/signin', { replace: true });
          }}
          className="text-sm text-slate-400 hover:text-slate-200"
        >
          Sign out
        </button>
      </header>

      <section className="flex flex-col items-center gap-2 text-center">
        <p className="text-sm text-slate-400">Paid off so far on {debt.name}</p>
        <p className="text-5xl font-bold text-emerald-400">{formatMoney(paidOff)}</p>
        <p className="text-sm text-slate-500">
          {formatMoney(Number(debt.current_balance))} to go of{' '}
          {formatMoney(Number(debt.original_balance))}
        </p>
      </section>

      <p className="mt-auto text-center text-xs text-slate-600">
        Progress mechanics and payment logging arrive next.
      </p>
    </main>
  );
}
