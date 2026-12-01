import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  addSkip,
  deleteSkip,
  getSkips,
  lifetimeSkipped,
  skipJar,
} from '@/lib/skips';
import { formatMoney } from '@/lib/format';
import { posthog } from '@/lib/analytics';
import type { Comparison, Payment, Skip } from '@/lib/supabase/types';

/** Quick-tap chips are for small everyday skips; bigger ones go through Pause. */
const QUICK_SKIP_MAX = 250;

interface Props {
  userId: string;
  payments: Payment[];
  comparisons: Comparison[];
  /** IDR/PSLF: don't nudge sending skipped money to the loan. */
  forgivenessTrack: boolean;
}

/**
 * The skip log on home: tap when you resist a purchase. Money skipped since
 * the last payment sits in a jar you can add to your next payment.
 */
export function SkipJar({
  userId,
  payments,
  comparisons,
  forgivenessTrack,
}: Props) {
  const navigate = useNavigate();
  const [skips, setSkips] = useState<Skip[]>([]);
  const [lastAdded, setLastAdded] = useState<Skip | null>(null);
  const [custom, setCustom] = useState(false);
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSkips()
      .then(setSkips)
      .catch(() => {});
  }, []);

  const jar = skipJar(
    skips.map((s) => ({ amount: Number(s.amount), skipped_at: s.skipped_at })),
    payments,
  );
  const lifetime = lifetimeSkipped(
    skips.map((s) => ({ amount: Number(s.amount) })),
  );

  async function skip(l: string, a: number, source: 'quick_chip' | 'custom') {
    setError(null);
    try {
      const created = await addSkip(userId, l, a);
      setSkips((prev) => [created, ...prev]);
      setLastAdded(created);
      posthog.capture('skip_logged', { source, skip_count: skips.length + 1 });
    } catch (err) {
      posthog.captureException(err, { flow: 'log_skip' });
      setError('Could not save that skip. Try again?');
    }
  }

  async function undo() {
    if (!lastAdded) return;
    const id = lastAdded.id;
    setLastAdded(null);
    setSkips((prev) => prev.filter((s) => s.id !== id));
    posthog.capture('skip_undone');
    await deleteSkip(id).catch(() => setError('Could not undo that one.'));
  }

  async function onCustom(e: FormEvent) {
    e.preventDefault();
    const a = Number(amount);
    if (!label.trim() || !(a > 0))
      return setError('What was it, and how much?');
    await skip(label, a, 'custom');
    setLabel('');
    setAmount('');
    setCustom(false);
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-400">Skip jar</p>
          <p className="text-3xl font-semibold text-amber-300 tabular-nums">
            {formatMoney(jar.total)}
          </p>
          <p className="text-xs text-slate-500">
            {jar.count === 0
              ? 'Resist something? Tap it below.'
              : `${jar.count} ${jar.count === 1 ? 'skip' : 'skips'} since your last payment`}
            {lifetime > 0 && ` · ${formatMoney(lifetime)} all-time`}
          </p>
        </div>
        <span aria-hidden="true" className="text-3xl">
          🫙
        </span>
      </div>

      {lastAdded && (
        <p className="flex items-center justify-between rounded-lg bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
          <span>
            Nice. +{formatMoney(Number(lastAdded.amount))} for skipping{' '}
            {lastAdded.label}.
          </span>
          <button
            type="button"
            onClick={undo}
            className="text-xs text-slate-400 hover:text-slate-200"
          >
            Undo
          </button>
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {comparisons
          .filter((c) => Number(c.amount) <= QUICK_SKIP_MAX)
          .map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => skip(c.label, Number(c.amount), 'quick_chip')}
              className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:border-amber-400 hover:text-amber-200"
            >
              Skipped {c.label} · {formatMoney(Number(c.amount))}
            </button>
          ))}
        <button
          type="button"
          onClick={() => setCustom((v) => !v)}
          className="rounded-full border border-dashed border-slate-700 px-3 py-1 text-xs text-slate-400 hover:text-slate-200"
        >
          + Something else
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          posthog.capture('pause_opened', { source: 'skip_jar' });
          navigate('/pause');
        }}
        className="-mt-1 self-start text-xs text-slate-500 underline-offset-2 hover:underline"
      >
        Weighing something bigger? Pause on it first →
      </button>

      {custom && (
        <form onSubmit={onCustom} className="flex gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="new sneakers"
            aria-label="What you skipped"
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          />
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="$"
            inputMode="decimal"
            aria-label="Amount"
            className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-amber-400 px-3 py-2 text-sm font-medium text-slate-950"
          >
            Skip
          </button>
        </form>
      )}

      {error && <p className="text-sm text-rose-400">{error}</p>}

      {jar.total > 0 &&
        (forgivenessTrack ? (
          <p className="text-xs text-slate-500">
            On your plan, this is money kept, not money to send to the loan.
            Savings count too.
          </p>
        ) : (
          <button
            type="button"
            onClick={() => {
              posthog.capture('skip_jar_payment_started');
              navigate('/log', { state: { jar: jar.total } });
            }}
            className="rounded-lg border border-amber-400/50 px-3 py-2 text-sm font-medium text-amber-200 hover:bg-amber-400/10"
          >
            Add {formatMoney(jar.total)} to my next payment →
          </button>
        ))}
      {jar.total > 0 && !forgivenessTrack && (
        <p className="-mt-1 text-xs text-slate-500">
          Skipping only helps the loan once the money actually goes to it.
        </p>
      )}
    </section>
  );
}
