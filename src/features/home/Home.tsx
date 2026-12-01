import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDebt } from '@/app/DebtContext';
import { useAuth } from '@/lib/auth/AuthProvider';
import { SkipJar } from './SkipJar';
import { getComparisons } from '@/lib/comparisons';
import { getPayments } from '@/lib/payments';
import type { Comparison, Payment } from '@/lib/supabase/types';
import {
  computeDebtFreeProjection,
  computeLevel,
  interestAvoided,
  monthlyStreak,
  principalShare,
  principalShareByMonth,
} from '@/lib/gamification';
import { formatMoney, formatMonthYear } from '@/lib/format';
import { describeInComparison, formatMonthsDuration } from '@/lib/phrasing';
import { buildIdeas, ideaOfTheDay } from '@/lib/ideas';
import { extraMonthlyImpact } from '@/lib/whatif';

export function Home() {
  const { user } = useAuth();
  const { debt } = useDebt();
  const navigate = useNavigate();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [comparisons, setComparisons] = useState<Comparison[]>([]);
  const [extra, setExtra] = useState(100);
  const [ideaOffset, setIdeaOffset] = useState(0);

  useEffect(() => {
    if (debt) getPayments(debt.id).then(setPayments).catch(() => {});
    getComparisons().then(setComparisons).catch(() => {});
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
  const shareTrend = principalShareByMonth(
    payments.map((p) => ({
      amount: Number(p.amount),
      principal_portion: Number(p.principal_portion),
      paid_at: p.paid_at,
    })),
  );
  const firstShare = shareTrend.length >= 2 ? shareTrend[0] : null;
  const latestShare = shareTrend.length >= 2 ? shareTrend[shareTrend.length - 1] : null;

  const streak = monthlyStreak(payments);
  const comparison = describeInComparison(
    paidTotal,
    comparisons.map((c) => ({ label: c.label, amount: Number(c.amount) })),
  );

  // What-if + ideas are priced against what the user pays now.
  const snapshot = {
    balance: current,
    rate: Number(debt.interest_rate),
    monthly: projection.pace?.monthlyPayment ?? Number(debt.minimum_payment),
  };
  const whatIf = extraMonthlyImpact(snapshot, extra);
  const ideas = buildIdeas(snapshot);
  const idea =
    ideas.length > 0 ? ideas[(ideaOfTheDay(ideas) + ideaOffset) % ideas.length] : null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 bg-slate-950 p-6 text-slate-100">
      <header className="flex items-center justify-between pt-4">
        <p className="text-sm font-medium tracking-widest text-emerald-400 uppercase">
          Penge
        </p>
        <button
          type="button"
          onClick={() => navigate('/settings')}
          aria-label="Settings"
          className="text-lg text-slate-400 hover:text-slate-200"
        >
          ⚙︎
        </button>
      </header>

      {/* Hero: count up, not down. */}
      <section className="flex flex-col items-center gap-1 text-center">
        <p className="text-sm text-slate-400">Paid off on {debt.name}</p>
        <p className="text-5xl font-bold text-emerald-400">{formatMoney(paidTotal)}</p>
        <p className="text-sm text-slate-500">
          {formatMoney(current)} to go of {formatMoney(original)}
        </p>
        {comparison ? (
          <p className="mt-2 text-sm text-slate-300">{comparison}.</p>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="mt-2 text-sm text-emerald-300 underline-offset-2 hover:underline"
          >
            Add things you’re skipping to see your progress in real terms →
          </button>
        )}
        {streak >= 1 && (
          <p className="mt-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-0.5 text-xs font-medium text-amber-200">
            🔥 {streak} {streak === 1 ? 'month' : 'months'} in a row
          </p>
        )}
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

      {user && (
        <SkipJar
          userId={user.id}
          payments={payments}
          comparisons={comparisons}
          forgivenessTrack={forgivenessTrack}
        />
      )}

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

      {!forgivenessTrack && firstShare && latestShare && latestShare.share > firstShare.share && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm">
          <p className="text-slate-400">Quiet win</p>
          <p className="mt-1 text-slate-200">
            In {formatMonth(firstShare.month)},{' '}
            <span className="font-semibold">{Math.round(firstShare.share * 100)}%</span> of
            your payment hit principal. Now it’s{' '}
            <span className="font-semibold text-emerald-300">
              {Math.round(latestShare.share * 100)}%
            </span>
            .
          </p>
        </section>
      )}

      {!forgivenessTrack && whatIf && (
        <section className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">What if I paid more?</span>
            <span className="font-semibold text-slate-100 tabular-nums">
              +{formatMoney(extra)}/mo
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1000}
            step={25}
            value={extra}
            onChange={(e) => setExtra(Number(e.target.value))}
            aria-label="Extra per month"
            className="w-full accent-emerald-500"
          />
          {extra === 0 ? (
            <p className="text-sm text-slate-500">Slide to see what a little extra does.</p>
          ) : (
            <p className="text-sm text-slate-200">
              Debt-free{' '}
              <span className="font-semibold text-emerald-300">
                {whatIf.date ? formatMonthYear(whatIf.date) : 'sooner'}
              </span>
              {whatIf.monthsSaved > 0 && <> · {formatMonthsDuration(whatIf.monthsSaved)} sooner</>}
              {' '}· {formatMoney(whatIf.interestSaved)} less interest
            </p>
          )}
        </section>
      )}

      {!forgivenessTrack && idea && (
        <section className="flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-widest text-emerald-400 uppercase">
              Idea of the day
            </span>
            <button
              type="button"
              onClick={() => setIdeaOffset((o) => o + 1)}
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              Another →
            </button>
          </div>
          <p className="font-medium text-slate-100">{idea.title}</p>
          <p className="text-sm text-slate-400">{idea.detail}</p>
          <p className="text-sm text-emerald-300">{idea.payoff}</p>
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

function formatMonth(yyyyMm: string): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <span className="text-2xl font-semibold text-emerald-400">{value}</span>
      <span className="text-xs text-slate-400">{label}</span>
    </div>
  );
}
