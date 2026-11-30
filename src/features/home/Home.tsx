import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useDebt } from '@/app/DebtContext';
import { getPayments } from '@/lib/payments';
import type { Payment } from '@/lib/supabase/types';
import {
  computeDebtFreeProjection,
  computeLevel,
  interestAvoided,
  principalShare,
} from '@/lib/gamification';
import { formatMoney, formatMonthYear } from '@/lib/format';
import { formatMonthsDuration } from '@/lib/phrasing';

export function Home() {
  const { signOut } = useAuth();
  const { debt } = useDebt();
  const navigate = useNavigate();
  const [payments, setPayments] = useState<Payment[]>([]);

  useEffect(() => {
    if (debt) getPayments(debt.id).then(setPayments).catch(() => {});
  }, [debt]);

  if (!debt) {
    navigate('/onboarding', { replace: true });
    return null;
  }

  const original = Number(debt.original_balance);
  const current = Number(debt.current_balance);
  const paidTotal = Math.max(0, original - current);
  const forgivenessTrack = debt.strategy === 'idr' || debt.strategy === 'pslf';

  const level = computeLevel(paidTotal);
  const projection = computeDebtFreeProjection(
    { current_balance: current, interest_rate: Number(debt.interest_rate), minimum_payment: Number(debt.minimum_payment) },
    payments,
  );
  const avoided = interestAvoided(
    { current_balance: current, interest_rate: Number(debt.interest_rate), minimum_payment: Number(debt.minimum_payment) },
    payments,
  );
  const lastShare = payments.length > 0 ? principalShare(payments[0]) : null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 bg-slate-950 p-6 text-slate-100">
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

      {/* Hero: count up, not down. */}
      <section className="flex flex-col items-center gap-1 text-center">
        <p className="text-sm text-slate-400">Paid off on {debt.name}</p>
        <p className="text-5xl font-bold text-emerald-400">{formatMoney(paidTotal)}</p>
        <p className="text-sm text-slate-500">
          {formatMoney(current)} to go of {formatMoney(original)}
        </p>
      </section>

      {/* Level + progress to next. */}
      <section className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">Level {level.level}</span>
          <span className="text-slate-400">
            {formatMoney(level.amountToNextLevel)} to Level {level.level + 1}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500"
            style={{ width: `${Math.round(level.progressToNext * 100)}%` }}
          />
        </div>
      </section>

      {/* Debt-free date: pace hero vs minimums baseline. */}
      <section className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <p className="text-sm text-slate-400">Debt-free date</p>
        {projection.pace?.date && !forgivenessTrack ? (
          <>
            <p className="text-2xl font-semibold text-emerald-400">
              {formatMonthYear(projection.pace.date)}
            </p>
            {projection.minimums.date && (
              <p className="text-sm text-slate-500">
                at your recent pace · {formatMonthYear(projection.minimums.date)} on
                minimums
              </p>
            )}
            {projection.monthsSaved != null && projection.monthsSaved > 0 && (
              <p className="text-sm text-emerald-300">
                Your pace is {formatMonthsDuration(projection.monthsSaved)} ahead of
                the minimum.
              </p>
            )}
          </>
        ) : projection.minimums.date ? (
          <>
            <p className="text-2xl font-semibold text-slate-100">
              {formatMonthYear(projection.minimums.date)}
            </p>
            <p className="text-sm text-slate-500">
              {payments.length === 0
                ? 'on your minimum payment — log a payment to see your real pace'
                : 'on your minimum payment'}
            </p>
          </>
        ) : (
          <p className="text-sm text-slate-500">
            Your minimum payment barely covers interest — even a little extra moves
            this a lot.
          </p>
        )}
      </section>

      {/* Interest avoided + principal share (suppressed for forgiveness track). */}
      {!forgivenessTrack && (avoided != null || lastShare != null) && (
        <section className="grid grid-cols-2 gap-3">
          {avoided != null && Number.isFinite(avoided) && (
            <Stat label="Interest avoided" value={formatMoney(avoided)} />
          )}
          {lastShare != null && (
            <Stat
              label="Last payment to principal"
              value={`${Math.round(lastShare * 100)}%`}
            />
          )}
        </section>
      )}

      {forgivenessTrack && (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
          You’re on a forgiveness-track plan, so Penge focuses on consistency, not
          paying extra — overpaying can reduce what’s forgiven.
        </p>
      )}

      <button
        type="button"
        onClick={() => navigate('/log')}
        className="mt-auto rounded-lg bg-emerald-500 px-4 py-3 font-medium text-slate-950 transition hover:bg-emerald-400"
      >
        Log a payment
      </button>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <span className="text-2xl font-semibold text-emerald-400">{value}</span>
      <span className="text-xs text-slate-400">{label}</span>
    </div>
  );
}
