import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useDebt } from '@/app/DebtContext';
import { createDebt } from '@/lib/debts';
import type { DebtStrategy } from '@/lib/supabase/types';
import { percentPaidOff, posthog } from '@/lib/analytics';
import { saveErrorMessage } from '@/lib/errors';

const STRATEGIES: { value: DebtStrategy; label: string; hint: string }[] = [
  {
    value: 'standard',
    label: 'Standard repayment',
    hint: 'Paying it down on a fixed schedule.',
  },
  {
    value: 'idr',
    label: 'Income-driven (IDR)',
    hint: 'Payments based on income; remaining balance may be forgiven.',
  },
  {
    value: 'pslf',
    label: 'Forgiveness track (PSLF)',
    hint: 'Heading toward forgiveness after qualifying payments.',
  },
  { value: 'other', label: 'Something else', hint: '' },
];

export function Onboarding() {
  const { user } = useAuth();
  const { debt, setDebt } = useDebt();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [originalBalance, setOriginalBalance] = useState('');
  const [currentBalance, setCurrentBalance] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [minimumPayment, setMinimumPayment] = useState('');
  const [strategy, setStrategy] = useState<DebtStrategy>('standard');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Guard against a second debt in v1 (one per user).
  if (debt) {
    navigate('/home', { replace: true });
    return null;
  }

  const forgivenessTrack = strategy === 'idr' || strategy === 'pslf';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError(null);

    const original = Number(originalBalance);
    const current = Number(currentBalance);
    const rate = Number(interestRate);
    const minimum = Number(minimumPayment);

    if (!name.trim()) return setError('Give your debt a name.');
    if (!(original > 0))
      return setError('Original amount must be greater than 0.');
    if (!(current >= 0)) return setError('Current balance must be 0 or more.');
    if (current > original)
      return setError(
        'Current balance can’t be more than the original amount.',
      );
    if (!(rate >= 0)) return setError('Interest rate must be 0 or more.');
    if (!(minimum >= 0)) return setError('Minimum payment must be 0 or more.');

    setSubmitting(true);
    try {
      const created = await createDebt(user.id, {
        name: name.trim(),
        originalBalance: original,
        currentBalance: current,
        interestRate: rate,
        minimumPayment: minimum,
        strategy,
      });
      // Activation event. No dollar amounts, just the shape of the debt.
      posthog.capture('debt_created', {
        strategy,
        forgiveness_track: forgivenessTrack,
        percent_paid_off: percentPaidOff(original, current),
        has_interest: rate > 0,
      });
      setDebt(created);
      navigate('/home', { replace: true });
    } catch (err) {
      posthog.captureException(err, { flow: 'onboarding_create_debt' });
      setError(saveErrorMessage(err, 'Could not save your debt.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 bg-slate-950 p-6 text-slate-100">
      <header className="pt-4">
        <p className="text-sm font-medium tracking-widest text-emerald-400 uppercase">
          Let’s set this up
        </p>
        <h1 className="mt-2 text-2xl font-semibold">
          Tell Penge about your debt
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Just the basics. You’ll log payments against this as you go.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="What is it?">
          <input
            type="text"
            required
            placeholder="e.g. Student loans"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Original amount ($)">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              required
              placeholder="150000"
              value={originalBalance}
              onChange={(e) => setOriginalBalance(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Current balance ($)">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              required
              placeholder="139000"
              value={currentBalance}
              onChange={(e) => setCurrentBalance(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Interest rate (% APR)">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.001"
              required
              placeholder="6.5"
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Minimum payment ($)">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              required
              placeholder="1200"
              value={minimumPayment}
              onChange={(e) => setMinimumPayment(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Repayment plan">
          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value as DebtStrategy)}
            className={inputClass}
          >
            {STRATEGIES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>

        {forgivenessTrack && (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            Good to know — on this plan, paying extra isn’t always better and
            can reduce what’s forgiven. Penge won’t nudge you to overpay.
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-rose-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 rounded-lg bg-emerald-500 px-4 py-2 font-medium text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
        >
          {submitting ? 'Saving…' : 'Start tracking'}
        </button>
      </form>
    </main>
  );
}

const inputClass =
  'w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-emerald-400';

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-slate-300">{label}</span>
      {children}
    </label>
  );
}
