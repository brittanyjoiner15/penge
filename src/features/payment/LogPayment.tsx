import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDebt } from '@/app/DebtContext';
import { getPayments, logPayment } from '@/lib/payments';
import { buildCelebration } from '@/lib/celebration';
import type { Payment } from '@/lib/supabase/types';
import { formatMoney, formatMoneyCents } from '@/lib/format';
import { daysSinceLastPayment, estimatePaymentSplit } from '@/lib/interest';
import { percentPaidOff, posthog } from '@/lib/analytics';
import { saveErrorMessage } from '@/lib/errors';

export function LogPayment() {
  const { debt, setDebt } = useDebt();
  const navigate = useNavigate();
  const location = useLocation();
  const jar = (location.state as { jar?: number } | null)?.jar ?? 0;
  const [jarAdded, setJarAdded] = useState(false);

  const [amount, setAmount] = useState('');
  const [balanceAfter, setBalanceAfter] = useState('');
  // Once the user types their own new balance, stop auto-filling it.
  const [balanceEdited, setBalanceEdited] = useState(false);
  const [note, setNote] = useState('');
  const [paymentsBefore, setPaymentsBefore] = useState<Payment[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (debt)
      getPayments(debt.id)
        .then(setPaymentsBefore)
        .catch(() => {});
  }, [debt]);

  if (!debt) {
    navigate('/onboarding', { replace: true });
    return null;
  }

  const current = Number(debt.current_balance);
  const apr = Number(debt.interest_rate);
  const interestDays = daysSinceLastPayment(paymentsBefore);
  const amountNum = Number(amount);
  const balanceNum = Number(balanceAfter);

  // Live preview of the derived split, mirroring the server's derivation.
  const principalPreview =
    balanceAfter !== '' && balanceNum >= 0 && balanceNum <= current
      ? current - balanceNum
      : null;
  const interestPreview =
    principalPreview != null && amount !== '' && amountNum >= principalPreview
      ? amountNum - principalPreview
      : null;

  function updateAmount(v: string) {
    setAmount(v);
    if (!balanceEdited) {
      const paid = Number(v);
      setBalanceAfter(
        v === '' || !(paid >= 0)
          ? ''
          : estimatePaymentSplit(
              current,
              apr,
              interestDays,
              paid,
            ).balanceAfter.toFixed(2),
      );
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!debt) return;
    setError(null);

    if (!(amountNum >= 0)) return setError('Enter the amount you paid.');
    if (!(balanceNum >= 0)) return setError('Enter your new balance.');
    if (balanceNum > current)
      return setError(
        'Your new balance can’t be higher than your current balance.',
      );
    if (current - balanceNum > amountNum)
      return setError(
        'Your balance dropped more than you paid — double-check the numbers.',
      );

    setSubmitting(true);
    try {
      const newPayment = await logPayment(
        debt.id,
        amountNum,
        balanceNum,
        note.trim(),
      );
      const debtAfter = { ...debt, current_balance: balanceNum };
      const celebration = buildCelebration(
        debt,
        debtAfter,
        paymentsBefore,
        [newPayment, ...paymentsBefore],
        newPayment,
      );
      posthog.capture('payment_logged', {
        payment_number: paymentsBefore.length + 1,
        days_since_last_payment: paymentsBefore.length ? interestDays : null,
        // false = they trusted our estimate; true = typed their statement balance.
        balance_edited_manually: balanceEdited,
        used_skip_jar: jarAdded,
        has_note: note.trim() !== '',
        percent_paid_off: percentPaidOff(
          Number(debt.original_balance),
          balanceNum,
        ),
        paid_off: balanceNum === 0,
      });
      setDebt(debtAfter);
      navigate('/celebrate', { replace: true, state: celebration });
    } catch (err) {
      posthog.captureException(err, { flow: 'log_payment' });
      setError(saveErrorMessage(err, 'Could not log your payment.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 bg-slate-950 p-6 text-slate-100">
      <header className="flex items-center justify-between pt-4">
        <h1 className="text-xl font-semibold">Log a payment</h1>
        <button
          type="button"
          onClick={() => navigate('/home')}
          className="text-sm text-slate-400 hover:text-slate-200"
        >
          Cancel
        </button>
      </header>

      <p className="text-sm text-slate-400">
        Enter what you paid and we’ll estimate the interest and your new
        balance. Current balance:{' '}
        <span className="text-slate-200">{formatMoneyCents(current)}</span>
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-300">Amount you paid ($)</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            required
            value={amount}
            onChange={(e) => updateAmount(e.target.value)}
            className={inputClass}
          />
          {jar > 0 && !jarAdded && (
            <button
              type="button"
              onClick={() => {
                setJarAdded(true);
                updateAmount(((Number(amount) || 0) + jar).toFixed(2));
              }}
              className="self-start rounded-full border border-amber-400/50 px-3 py-1 text-xs text-amber-200 hover:bg-amber-400/10"
            >
              🫙 + {formatMoney(jar)} from your skip jar
            </button>
          )}
          {jarAdded && (
            <span className="text-xs text-amber-200">
              Includes {formatMoney(jar)} from your skip jar. Make sure you
              actually sent it.
            </span>
          )}
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-300">New balance ($)</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            required
            value={balanceAfter}
            onChange={(e) => {
              setBalanceAfter(e.target.value);
              setBalanceEdited(e.target.value !== '');
            }}
            className={inputClass}
          />
          {!balanceEdited && balanceAfter !== '' && (
            <span className="text-xs text-slate-500">
              Estimated from your {apr}% APR over {interestDays} days. If your
              statement shows a different balance, enter that instead.
            </span>
          )}
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-300">Note (optional)</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={inputClass}
          />
        </label>

        {principalPreview != null && interestPreview != null && (
          <p className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-sm text-slate-300">
            {!balanceEdited && 'About '}
            {formatMoneyCents(principalPreview)} to principal ·{' '}
            {formatMoneyCents(interestPreview)} to interest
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
          {submitting ? 'Logging…' : 'Log payment'}
        </button>
      </form>
    </main>
  );
}

const inputClass =
  'w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-emerald-400';
