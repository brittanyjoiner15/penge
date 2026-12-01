import { useEffect, useState, type FormEvent } from 'react';
import { useDebt } from '@/app/DebtContext';
import { Confetti } from '@/components/Confetti';
import { useAuth } from '@/lib/auth/AuthProvider';
import { formatMoney } from '@/lib/format';
import { computeDebtFreeProjection } from '@/lib/gamification';
import { getPayments } from '@/lib/payments';
import {
  addImpulse,
  decideImpulse,
  deleteImpulse,
  getHourlyPay,
  getImpulses,
} from '@/lib/pause';
import type { Impulse, ImpulseStatus, Payment } from '@/lib/supabase/types';
import {
  computeTradeoff,
  formatDays,
  formatHours,
  readyToDecide,
  timeLeft,
} from '@/lib/tradeoff';
import { NavLink } from 'react-router-dom';
import { posthog } from '@/lib/analytics';

const GUT_CHECKS = [
  'Would you still want it in a week?',
  'Do you already own something that does this?',
  'Is it a need, or a want? Both are allowed.',
];

type Decision = Exclude<ImpulseStatus, 'waiting'> | 'waiting';

export function Pause() {
  const { user } = useAuth();
  const { debt } = useDebt();
  const [items, setItems] = useState<Impulse[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [hourly, setHourly] = useState<number | null>(null);
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [flash, setFlash] = useState<{
    kind: Decision;
    text: string;
    key: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getImpulses()
      .then(setItems)
      .catch(() => {});
    getHourlyPay()
      .then(setHourly)
      .catch(() => {});
    if (debt)
      getPayments(debt.id)
        .then(setPayments)
        .catch(() => {});
  }, [debt]);

  if (!debt || !user) return null;

  const forgivenessTrack = debt.strategy === 'idr' || debt.strategy === 'pslf';
  const current = Number(debt.current_balance);
  const paidTotal = Math.max(0, Number(debt.original_balance) - current);
  const projection = computeDebtFreeProjection(
    {
      current_balance: current,
      interest_rate: Number(debt.interest_rate),
      minimum_payment: Number(debt.minimum_payment),
    },
    payments,
  );
  const snapshot = {
    balance: current,
    rate: Number(debt.interest_rate),
    monthly: projection.pace?.monthlyPayment ?? Number(debt.minimum_payment),
  };

  const amountNum = Number(amount);
  const valid = label.trim() !== '' && amountNum > 0;
  const tradeoff =
    amountNum > 0
      ? computeTradeoff(amountNum, snapshot, paidTotal, hourly)
      : null;

  const waiting = items.filter((i) => i.status === 'waiting');
  const ready = waiting.filter((i) => readyToDecide(i.decide_after));
  const cooling = waiting.filter((i) => !readyToDecide(i.decide_after));
  const skipped = items.filter((i) => i.status === 'skipped');
  const decided = items.filter((i) => i.status !== 'waiting');
  const kept = skipped.reduce((s, i) => s + Number(i.amount), 0);

  function celebrate(kind: Decision, what: string, amt: number) {
    const text =
      kind === 'skipped'
        ? `Nice. ${formatMoney(amt)} in your skip jar for letting go of ${what}.`
        : kind === 'waiting'
          ? `On hold. ${what} comes back in 48 hours. Most cravings don’t make it.`
          : `Enjoy ${what}. You thought it through, and that counts.`;
    setFlash({ kind, text, key: Date.now() });
  }

  async function onDecideNew(kind: Decision) {
    if (!user || !valid) return;
    setBusy(true);
    setError(null);
    try {
      const created = await addImpulse(user.id, label, amountNum, kind);
      setItems((prev) => [created, ...prev]);
      posthog.capture('impulse_decided', {
        decision: kind,
        after_cooling_off: false,
        has_hourly_pay: hourly != null,
      });
      celebrate(kind, label.trim(), amountNum);
      setLabel('');
      setAmount('');
    } catch {
      setError('Could not save that. Try again?');
    } finally {
      setBusy(false);
    }
  }

  async function onDecideWaiting(item: Impulse, kind: 'skipped' | 'bought') {
    if (!user) return;
    try {
      const updated = await decideImpulse(user.id, item, kind);
      setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
      // after_cooling_off: this came back from the 48h "waiting" list.
      posthog.capture('impulse_decided', {
        decision: kind,
        after_cooling_off: true,
        has_hourly_pay: hourly != null,
      });
      celebrate(kind, item.label, Number(item.amount));
    } catch {
      setError('Could not save that. Try again?');
    }
  }

  async function onRemove(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    await deleteImpulse(id).catch(() => setError('Could not remove that one.'));
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 bg-slate-950 p-6 text-slate-100">
      {flash?.kind === 'skipped' && <Confetti key={flash.key} pieces={90} />}

      <header className="flex flex-col gap-1 pt-4">
        <p className="text-sm font-medium tracking-widest text-emerald-400 uppercase">
          Pause
        </p>
        <h1 className="text-2xl font-semibold">
          Tempted? Weigh it here first.
        </h1>
        {decided.length > 0 && (
          <p className="text-sm text-slate-400">
            You’ve let go of{' '}
            <span className="font-semibold text-amber-300">
              {skipped.length} of {decided.length}
            </span>{' '}
            things you paused on · {formatMoney(kept)} kept
          </p>
        )}
      </header>

      {flash && (
        <p
          className={`rounded-xl p-3 text-sm ${
            flash.kind === 'skipped'
              ? 'border border-amber-400/40 bg-amber-400/10 text-amber-200'
              : 'border border-slate-800 bg-slate-900/60 text-slate-200'
          }`}
        >
          {flash.text}
        </p>
      )}

      {/* 48 hours are up: decide now. */}
      {ready.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-amber-300">
            Ready to decide
          </h2>
          {ready.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-xl border border-amber-400/40 bg-amber-400/5 p-4"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{item.label}</span>
                <span className="text-slate-300 tabular-nums">
                  {formatMoney(Number(item.amount))}
                </span>
              </div>
              <p className="text-sm text-slate-400">
                48 hours later. Do you still want it?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onDecideWaiting(item, 'skipped')}
                  className="rounded-lg bg-amber-400 px-3 py-2 text-sm font-medium text-slate-950"
                >
                  Let it go
                </button>
                <button
                  type="button"
                  onClick={() => onDecideWaiting(item, 'bought')}
                  className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200"
                >
                  Still want it
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* New impulse. */}
      <section className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
          }}
          className="flex gap-2"
        >
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="What is it?"
            aria-label="What you want to buy"
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          />
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="$"
            inputMode="decimal"
            aria-label="Price"
            className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          />
        </form>

        {tradeoff ? (
          <div className="flex flex-col gap-2 text-sm">
            {forgivenessTrack ? (
              <p className="text-slate-200">
                That’s{' '}
                <span className="font-semibold">{formatMoney(amountNum)}</span>{' '}
                you could keep in savings instead.
              </p>
            ) : (
              <>
                <p className="text-slate-400">
                  If this went to your loan instead:
                </p>
                <ul className="flex flex-col gap-1.5">
                  <li>
                    📅 Debt-free{' '}
                    <span className="font-semibold text-emerald-300">
                      {formatDays(tradeoff.daysSooner)} sooner
                    </span>
                  </li>
                  {tradeoff.interestSaved >= 1 && (
                    <li>
                      💸{' '}
                      <span className="font-semibold text-emerald-300">
                        {formatMoney(tradeoff.interestSaved)}
                      </span>{' '}
                      less interest, ever
                    </li>
                  )}
                  <li>
                    🏁{' '}
                    <span className="font-semibold text-emerald-300">
                      {Math.max(1, Math.round(tradeoff.levelShare * 100))}%
                    </span>{' '}
                    of the way to a level
                  </li>
                </ul>
              </>
            )}
            {tradeoff.hoursOfWork != null ? (
              <p>
                ⏱️ About{' '}
                <span className="font-semibold text-amber-300">
                  {formatHours(tradeoff.hoursOfWork)}
                </span>{' '}
                of work
              </p>
            ) : (
              <NavLink
                to="/settings"
                className="text-xs text-slate-500 underline-offset-2 hover:underline"
              >
                Add your pay in Settings to see this in hours of work →
              </NavLink>
            )}
          </div>
        ) : (
          <ul className="flex flex-col gap-1 text-sm text-slate-400">
            {GUT_CHECKS.map((q) => (
              <li key={q}>• {q}</li>
            ))}
          </ul>
        )}

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={!valid || busy}
            onClick={() => onDecideNew('skipped')}
            className="rounded-lg bg-amber-400 px-2 py-2 text-sm font-medium text-slate-950 disabled:opacity-40"
          >
            Skip it
          </button>
          <button
            type="button"
            disabled={!valid || busy}
            onClick={() => onDecideNew('waiting')}
            className="rounded-lg border border-emerald-500/60 px-2 py-2 text-sm text-emerald-200 disabled:opacity-40"
          >
            Wait 48h
          </button>
          <button
            type="button"
            disabled={!valid || busy}
            onClick={() => onDecideNew('bought')}
            className="rounded-lg border border-slate-700 px-2 py-2 text-sm text-slate-300 disabled:opacity-40"
          >
            Buy it
          </button>
        </div>
        {error && <p className="text-sm text-rose-400">{error}</p>}
      </section>

      {/* Cooling off. */}
      {cooling.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-slate-400">Cooling off</h2>
          <ul className="flex flex-col divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/50">
            {cooling.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 p-3 text-sm"
              >
                <span className="truncate">{item.label}</span>
                <span className="flex items-center gap-3">
                  <span className="text-slate-400 tabular-nums">
                    {formatMoney(Number(item.amount))}
                  </span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                    {timeLeft(item.decide_after)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`Remove ${item.label}`}
                    className="text-slate-500 hover:text-rose-400"
                  >
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
