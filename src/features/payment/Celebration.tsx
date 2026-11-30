import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDebt } from '@/app/DebtContext';
import type { CelebrationData } from '@/lib/celebration';
import { formatMoney, formatMoneyCents } from '@/lib/format';
import { describePaymentsWiped, formatMonthsDuration } from '@/lib/phrasing';

export function Celebration() {
  const { debt } = useDebt();
  const navigate = useNavigate();
  const location = useLocation();
  const data = location.state as CelebrationData | null;

  // Reached without logging a payment (e.g. a refresh) → back to home.
  if (!data || !debt) return <Navigate to="/home" replace />;

  const forgivenessTrack = debt.strategy === 'idr' || debt.strategy === 'pslf';
  const comparison = describePaymentsWiped(
    data.paidTotal,
    Number(debt.minimum_payment),
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 bg-slate-950 p-6 text-center text-slate-100">
      {data.leveledUp ? (
        <>
          <p className="text-sm font-medium tracking-widest text-emerald-400 uppercase">
            Level up
          </p>
          <p className="text-6xl font-bold text-emerald-400">
            Level {data.newLevel}
          </p>
          <p className="text-slate-300">
            You’ve now paid off {formatMoney(data.paidTotal)}.
          </p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium tracking-widest text-emerald-400 uppercase">
            Payment logged
          </p>
          <p className="text-5xl font-bold text-emerald-400">
            {formatMoney(data.paidTotal)}
          </p>
          <p className="text-slate-300">paid off so far. Keep going.</p>
        </>
      )}

      <div className="flex w-full flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm">
        <Row
          label="This payment"
          value={`${formatMoneyCents(data.principal)} principal · ${formatMoneyCents(data.interest)} interest`}
        />
        {comparison && <p className="text-slate-400">{comparison}.</p>}

        {forgivenessTrack ? (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
            Logged. On your plan, staying the course matters more than paying
            extra — so Penge keeps the focus on consistency, not speed.
          </p>
        ) : (
          data.monthsCloser > 0 && (
            <p className="text-emerald-300">
              That moved your debt-free date{' '}
              <span className="font-semibold">
                {formatMonthsDuration(data.monthsCloser)}
              </span>{' '}
              closer.
            </p>
          )
        )}
      </div>

      <button
        type="button"
        onClick={() => navigate('/home', { replace: true })}
        className="rounded-lg bg-emerald-500 px-6 py-2 font-medium text-slate-950 transition hover:bg-emerald-400"
      >
        See my progress
      </button>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-slate-400">{label}</span>
      <span className="text-right text-slate-200">{value}</span>
    </div>
  );
}
