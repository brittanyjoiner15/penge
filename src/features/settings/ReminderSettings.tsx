import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useDebt } from '@/app/DebtContext';
import { posthog } from '@/lib/analytics';
import {
  DUE_DAYS,
  ordinal,
  saveTimezone,
  setPaymentDueDay,
} from '@/lib/reminders';
import {
  disablePushOnThisDevice,
  enablePushOnThisDevice,
  isPushEnabledOnThisDevice,
  pushSupport,
  requestPermission,
} from '@/lib/push';

/**
 * Payment due day + "remind me" toggle. The toggle is per device: each phone
 * or browser has to allow notifications on its own.
 */
export function ReminderSettings() {
  const { user } = useAuth();
  const { debt, setDebt } = useDebt();
  const [support] = useState(pushSupport);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    isPushEnabledOnThisDevice()
      .then(setEnabled)
      .catch(() => {});
  }, []);

  if (!debt || !user) return null;

  async function changeDay(value: string) {
    if (!debt || !user) return;
    const day = value ? Number(value) : null;
    setStatus(null);
    try {
      setDebt(await setPaymentDueDay(debt.id, day));
      // Keep the timezone fresh in case they moved.
      await saveTimezone(user.id).catch(() => {});
      posthog.capture('payment_due_day_set', { has_due_day: day != null });
      setStatus('Saved.');
    } catch {
      setStatus('Could not save. Try again?');
    }
  }

  async function toggle() {
    if (!user) return;
    setStatus(null);
    if (enabled) {
      setBusy(true);
      try {
        await disablePushOnThisDevice();
        setEnabled(false);
        posthog.capture('payment_reminders_disabled');
      } catch {
        setStatus('Could not turn reminders off. Try again?');
      } finally {
        setBusy(false);
      }
      return;
    }

    // Start before any await so Safari shows the prompt (see push.ts).
    const permission = requestPermission();
    setBusy(true);
    try {
      await saveTimezone(user.id);
      const result = await enablePushOnThisDevice(permission);
      if (result === 'enabled') {
        setEnabled(true);
        posthog.capture('payment_reminders_enabled', { source: 'settings' });
      } else {
        posthog.capture('payment_reminders_permission_denied');
        setStatus(
          'Notifications are blocked for Penge. Allow them in your browser or phone settings, then try again.',
        );
      }
    } catch (err) {
      posthog.captureException(err, { flow: 'settings_enable_reminders' });
      setStatus('Could not turn reminders on. Try again?');
    } finally {
      setBusy(false);
    }
  }

  const dueDay = debt.payment_due_day;

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">Payment reminders</h2>
        <p className="text-sm text-slate-400">
          Penge pings you at 9am on payment day so you remember to log it.
        </p>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-slate-300">Payment due on</span>
        <select
          value={dueDay ?? ''}
          onChange={(e) => changeDay(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
        >
          <option value="">Not set</option>
          {DUE_DAYS.map((d) => (
            <option key={d} value={d}>
              The {ordinal(d)} of each month
            </option>
          ))}
        </select>
        {dueDay != null && dueDay > 28 && (
          <span className="text-xs text-slate-500">
            In shorter months, you’ll get it on the last day.
          </span>
        )}
      </label>

      {support === 'supported' && (
        <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-sm">
          <span>
            Reminders on this device
            {enabled && dueDay == null && (
              <span className="block text-xs text-amber-300">
                Pick a due day above to get them.
              </span>
            )}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="Reminders on this device"
            disabled={busy}
            onClick={toggle}
            className={`relative h-6 w-11 rounded-full transition disabled:opacity-50 ${enabled ? 'bg-emerald-500' : 'bg-slate-700'}`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${enabled ? 'left-5' : 'left-0.5'}`}
            />
          </button>
        </div>
      )}

      {support === 'needs-install' && (
        <p className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-sm text-slate-400">
          On iPhone, reminders only work once Penge is on your Home Screen. Tap
          Share → Add to Home Screen, open Penge from there, and come back here.
        </p>
      )}

      {support === 'unsupported' && (
        <p className="text-sm text-slate-500">
          This browser can’t show notifications. Try Penge in Chrome, Safari, or
          Firefox.
        </p>
      )}

      {status && <p className="text-sm text-slate-400">{status}</p>}
    </section>
  );
}
