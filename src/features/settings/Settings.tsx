import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth/AuthProvider';
import {
  SUGGESTED_COMPARISONS,
  addComparison,
  deleteComparison,
  getComparisons,
} from '@/lib/comparisons';
import { formatMoney } from '@/lib/format';
import { posthog } from '@/lib/analytics';
import type { Comparison } from '@/lib/supabase/types';
import { DebtSettings } from './DebtSettings';
import { PaySettings } from './PaySettings';
import { ReminderSettings } from './ReminderSettings';

export function Settings() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<Comparison[]>([]);
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getComparisons()
      .then(setItems)
      .catch(() => setError('Could not load comparisons.'));
  }, []);

  async function add(l: string, a: number, source: 'suggested' | 'custom') {
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      const created = await addComparison(user.id, l, a);
      setItems((prev) =>
        [...prev, created].sort((x, y) => Number(x.amount) - Number(y.amount)),
      );
      posthog.capture('comparison_added', {
        source,
        comparison_count: items.length + 1,
      });
    } catch {
      setError('Could not save that one. Try again?');
    } finally {
      setBusy(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const a = Number(amount);
    if (!label.trim() || !(a > 0)) {
      setError('Give it a name and an amount above $0.');
      return;
    }
    await add(label, a, 'custom');
    setLabel('');
    setAmount('');
  }

  async function remove(id: string) {
    const prev = items;
    setItems(items.filter((c) => c.id !== id));
    try {
      await deleteComparison(id);
      posthog.capture('comparison_deleted');
    } catch {
      setItems(prev);
      setError('Could not delete that one.');
    }
  }

  const existing = new Set(items.map((c) => c.label.toLowerCase()));
  const suggestions = SUGGESTED_COMPARISONS.filter(
    (s) => !existing.has(s.label.toLowerCase()),
  );

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 bg-slate-950 p-6 text-slate-100">
      <header className="pt-4">
        <p className="text-sm font-medium tracking-widest text-emerald-400 uppercase">
          Settings
        </p>
      </header>

      <DebtSettings />

      <ReminderSettings />

      <PaySettings />

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Your comparisons</h2>
          <p className="text-sm text-slate-400">
            Things you’re tempted to spend on but are choosing debt freedom over
            instead. Penge shows your progress in these terms, like “That’s a
            trip to Japan, 2 times over.”
          </p>
        </div>

        {items.length > 0 && (
          <ul className="flex flex-col divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/50">
            {items.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-3 p-3 text-sm"
              >
                <span className="truncate">{c.label}</span>
                <span className="flex items-center gap-3">
                  <span className="text-slate-400 tabular-nums">
                    {formatMoney(Number(c.amount))}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(c.id)}
                    aria-label={`Delete ${c.label}`}
                    className="text-slate-500 hover:text-rose-400"
                  >
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={onSubmit} className="flex gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="a weekend in Napa"
            aria-label="What it is"
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          />
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="$"
            inputMode="decimal"
            aria-label="Amount"
            className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-medium text-slate-950 disabled:opacity-50"
          >
            Add
          </button>
        </form>

        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s.label}
                type="button"
                disabled={busy}
                onClick={() => add(s.label, s.amount, 'suggested')}
                className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:border-emerald-500 hover:text-emerald-300"
              >
                + {s.label} · {formatMoney(s.amount)}
              </button>
            ))}
          </div>
        )}

        {error && <p className="text-sm text-rose-400">{error}</p>}
      </section>

      <button
        type="button"
        onClick={async () => {
          await signOut();
          navigate('/signin', { replace: true });
        }}
        className="mt-6 text-sm text-slate-400 hover:text-slate-200"
      >
        Sign out
      </button>
    </main>
  );
}
