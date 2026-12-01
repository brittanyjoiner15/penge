import { useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDebt } from '@/app/DebtContext';
import { deleteDebt, updateDebt } from '@/lib/debts';
import { formatMoney } from '@/lib/format';
import type { Debt, DebtStrategy } from '@/lib/supabase/types';
import { percentPaidOff, posthog } from '@/lib/analytics';

const STRATEGY_LABELS: Record<DebtStrategy, string> = {
  standard: 'Standard repayment',
  idr: 'Income-driven (IDR)',
  pslf: 'Forgiveness track (PSLF)',
  other: 'Something else',
};

/**
 * Settings section for the user's debt: shows it, lets them correct any field
 * (name, starting amount, balance, APR, minimum, plan), and delete it.
 */
export function DebtSettings() {
  const { debt, setDebt } = useDebt();
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const navigate = useNavigate();

  if (!debt) return null;

  async function onDelete() {
    if (!debt) return;
    try {
      await deleteDebt(debt.id);
      // Churn-ish signal: they wiped their debt and are back at onboarding.
      posthog.capture('debt_deleted', {
        strategy: debt.strategy,
        percent_paid_off: percentPaidOff(
          Number(debt.original_balance),
          Number(debt.current_balance),
        ),
      });
      setDebt(null);
      navigate('/onboarding', { replace: true });
    } catch {
      setStatus('Could not delete. Try again?');
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">Your debt</h2>
        <p className="text-sm text-slate-400">
          Fix a typo, update a refinanced rate, or switch plans.
        </p>
      </div>

      {editing ? (
        <DebtForm
          debt={debt}
          onCancel={() => setEditing(false)}
          onSaved={(d) => {
            setDebt(d);
            setEditing(false);
            setStatus('Saved.');
          }}
        />
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 text-sm">
          <dl className="divide-y divide-slate-800">
            <Row label="Name" value={debt.name} />
            <Row
              label="Current balance"
              value={formatMoney(Number(debt.current_balance))}
            />
            <Row
              label="Starting amount"
              value={formatMoney(Number(debt.original_balance))}
            />
            <Row
              label="Interest rate"
              value={`${Number(debt.interest_rate)}% APR`}
            />
            <Row
              label="Minimum payment"
              value={formatMoney(Number(debt.minimum_payment))}
            />
            <Row label="Plan" value={STRATEGY_LABELS[debt.strategy]} />
          </dl>
          <div className="border-t border-slate-800 p-3">
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                setStatus(null);
              }}
              className="w-full rounded-lg border border-slate-700 px-3 py-2 font-medium hover:border-emerald-500 hover:text-emerald-300"
            >
              Edit
            </button>
          </div>
        </div>
      )}

      {status && <p className="text-sm text-slate-400">{status}</p>}

      {!editing &&
        (confirmingDelete ? (
          <div className="flex flex-col gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm">
            <p className="text-rose-200">
              Delete “{debt.name}” and every payment logged against it? This
              can’t be undone. Your comparisons, skips and pay settings stay.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onDelete}
                className="rounded-lg bg-rose-500 px-3 py-2 font-medium text-slate-950"
              >
                Yes, delete it
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded-lg px-3 py-2 text-slate-300"
              >
                Keep it
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="self-start text-sm text-slate-500 hover:text-rose-400"
          >
            Delete this debt
          </button>
        ))}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 p-3">
      <dt className="text-slate-400">{label}</dt>
      <dd className="truncate text-right tabular-nums">{value}</dd>
    </div>
  );
}

function DebtForm({
  debt,
  onCancel,
  onSaved,
}: {
  debt: Debt;
  onCancel: () => void;
  onSaved: (d: Debt) => void;
}) {
  const [name, setName] = useState(debt.name);
  const [original, setOriginal] = useState(
    String(Number(debt.original_balance)),
  );
  const [current, setCurrent] = useState(String(Number(debt.current_balance)));
  const [rate, setRate] = useState(String(Number(debt.interest_rate)));
  const [minimum, setMinimum] = useState(String(Number(debt.minimum_payment)));
  const [strategy, setStrategy] = useState<DebtStrategy>(debt.strategy);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const o = Number(original);
    const c = Number(current);
    const r = Number(rate);
    const m = Number(minimum);

    if (!name.trim()) return setError('Give your debt a name.');
    if (!(o > 0)) return setError('Starting amount must be greater than 0.');
    if (current.trim() === '' || !(c >= 0))
      return setError('Current balance must be 0 or more.');
    if (c > o)
      return setError(
        'Current balance can’t be more than the starting amount.',
      );
    if (rate.trim() === '' || !(r >= 0))
      return setError('Interest rate must be 0 or more.');
    if (minimum.trim() === '' || !(m >= 0))
      return setError('Minimum payment must be 0 or more.');

    setSaving(true);
    try {
      const updated = await updateDebt(debt.id, {
        name: name.trim(),
        originalBalance: o,
        currentBalance: c,
        interestRate: r,
        minimumPayment: m,
        strategy,
      });
      posthog.capture('debt_updated', {
        strategy,
        strategy_changed: strategy !== debt.strategy,
        balance_changed: c !== Number(debt.current_balance),
      });
      onSaved(updated);
    } catch {
      setError('Could not save. Try again?');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3"
    >
      <Field label="Name">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Starting amount ($)">
          <NumberInput value={original} onChange={setOriginal} step="0.01" />
        </Field>
        <Field label="Current balance ($)">
          <NumberInput value={current} onChange={setCurrent} step="0.01" />
        </Field>
        <Field label="Interest rate (% APR)">
          <NumberInput value={rate} onChange={setRate} step="0.001" />
        </Field>
        <Field label="Minimum payment ($)">
          <NumberInput value={minimum} onChange={setMinimum} step="0.01" />
        </Field>
      </div>
      <Field label="Repayment plan">
        <select
          value={strategy}
          onChange={(e) => setStrategy(e.target.value as DebtStrategy)}
          className={inputClass}
        >
          {(Object.keys(STRATEGY_LABELS) as DebtStrategy[]).map((s) => (
            <option key={s} value={s}>
              {STRATEGY_LABELS[s]}
            </option>
          ))}
        </select>
      </Field>
      <p className="text-xs text-slate-500">
        Made a payment? Use Log instead so it counts toward your progress.
        Editing the balance here is for corrections.
      </p>
      {error && (
        <p role="alert" className="text-sm text-rose-400">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-medium text-slate-950 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-3 py-2 text-sm text-slate-300"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

const inputClass =
  'w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-slate-100 outline-none focus:border-emerald-400';

function NumberInput({
  value,
  onChange,
  step,
}: {
  value: string;
  onChange: (v: string) => void;
  step: string;
}) {
  return (
    <input
      type="number"
      inputMode="decimal"
      min="0"
      step={step}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={inputClass}
    />
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-slate-300">{label}</span>
      {children}
    </label>
  );
}
