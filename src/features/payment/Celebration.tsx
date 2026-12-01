import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDebt } from '@/app/DebtContext';
import { Confetti } from '@/components/Confetti';
import { useCountUp } from '@/components/useCountUp';
import type { CelebrationData } from '@/lib/celebration';
import { getComparisons } from '@/lib/comparisons';
import { computeLevel } from '@/lib/gamification';
import { formatMoney, formatMoneyCents } from '@/lib/format';
import {
  describeInComparison,
  describePaymentsWiped,
  formatMonthsDuration,
} from '@/lib/phrasing';
import type { Comparison } from '@/lib/supabase/types';

export function Celebration() {
  const { debt } = useDebt();
  const navigate = useNavigate();
  const location = useLocation();
  const data = location.state as CelebrationData | null;
  const [comparisons, setComparisons] = useState<Comparison[]>([]);

  useEffect(() => {
    getComparisons().then(setComparisons).catch(() => {});
  }, []);

  const paidBefore = data?.paidBefore ?? data?.paidTotal ?? 0;
  const paidTotal = data?.paidTotal ?? 0;
  const shown = useCountUp(paidBefore, paidTotal, 1400, 200);

  // Reached without logging a payment (e.g. a refresh) → back to home.
  if (!data || !debt) return <Navigate to="/home" replace />;

  const forgivenessTrack = debt.strategy === 'idr' || debt.strategy === 'pslf';
  const allInterest = data.principal <= 0 && data.interest > 0;

  // Level bar animates with the count-up so you watch it fill.
  const level = computeLevel(shown);
  const comparison =
    describeInComparison(
      paidTotal,
      comparisons.map((c) => ({ label: c.label, amount: Number(c.amount) })),
    ) ?? describePaymentsWiped(paidTotal, Number(debt.minimum_payment));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 bg-slate-950 p-6 text-center text-slate-100">
      {!allInterest && <Confetti pieces={data.leveledUp ? 220 : 110} />}

      <p className="text-sm font-medium tracking-widest text-emerald-400 uppercase">
        {data.leveledUp ? `Level up · Level ${data.newLevel}` : 'Payment logged'}
      </p>
      <div className="flex flex-col items-center gap-1">
        <p className="text-6xl font-bold text-emerald-400 tabular-nums">
          {formatMoney(shown)}
        </p>
        <p className="text-slate-300">paid off so far</p>
      </div>

      {data.streak >= 2 && (
        <p className="rounded-full border border-amber-400/40 bg-amber-400/10 px-4 py-1 text-sm font-medium text-amber-200">
          🔥 {data.streak} months in a row
        </p>
      )}

      {/* Level progress, filling live. */}
      <div className="flex w-full flex-col gap-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">Level {level.level}</span>
          <span className="text-slate-400 tabular-nums">
            {formatMoney(level.amountToNextLevel)} to Level {level.level + 1}
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500"
            style={{ width: `${Math.round(level.progressToNext * 100)}%` }}
          />
        </div>
      </div>

      <div className="flex w-full flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm">
        {allInterest ? (
          <p className="text-slate-200">
            This one covered{' '}
            <span className="font-semibold">{formatMoneyCents(data.interest)}</span> of
            interest. That kept your balance from growing, and that counts. Anything
            above the interest next time goes straight to principal.
          </p>
        ) : (
          <Row
            label="This payment"
            value={`${formatMoneyCents(data.principal)} principal · ${formatMoneyCents(data.interest)} interest`}
          />
        )}
        {comparison && <p className="text-slate-300">{comparison}.</p>}

        {forgivenessTrack ? (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
            Logged. On your plan, staying the course matters more than paying extra,
            so Penge keeps the focus on consistency, not speed.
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
