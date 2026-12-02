import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useDebt } from '@/app/DebtContext';
import { posthog } from '@/lib/analytics';
import { isStandalone } from '@/lib/install';
import {
  enablePushOnThisDevice,
  isPushEnabledOnThisDevice,
  pushSupport,
  requestPermission,
} from '@/lib/push';
import { ordinal, saveTimezone } from '@/lib/reminders';

const DISMISSED_KEY = 'penge:reminders-card-dismissed';

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Shown once someone opens Penge from their Home Screen (the last step of the
 * iPhone install guide) and reminders aren't on for this device yet. The
 * permission prompt needs a tap, so it can't fire automatically.
 */
export function EnableRemindersCard() {
  const { user } = useAuth();
  const { debt } = useDebt();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const eligible =
    !!debt?.payment_due_day &&
    pushSupport() === 'supported' &&
    isStandalone() &&
    !wasDismissed();

  useEffect(() => {
    if (!eligible) return;
    isPushEnabledOnThisDevice()
      .then((on) => setVisible(!on))
      .catch(() => {});
  }, [eligible]);

  if (!visible || !debt?.payment_due_day || !user) return null;

  async function enable() {
    if (!user) return;
    // Before any await, so iOS shows the prompt.
    const permission = requestPermission();
    setBusy(true);
    try {
      await saveTimezone(user.id);
      const result = await enablePushOnThisDevice(permission);
      if (result === 'enabled') {
        posthog.capture('payment_reminders_enabled', { source: 'home_card' });
        setMessage('You’re set. See you on payment day.');
        setTimeout(() => setVisible(false), 2500);
      } else {
        posthog.capture('payment_reminders_permission_denied');
        setMessage(
          'Notifications are off for Penge. Turn them on in Settings → Notifications → Penge.',
        );
      }
    } catch (err) {
      posthog.captureException(err, { flow: 'home_enable_reminders' });
      setMessage('Could not turn reminders on. Try again from Settings.');
    } finally {
      setBusy(false);
    }
  }

  function dismiss() {
    try {
      localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // Storage blocked: it just shows again next time.
    }
    posthog.capture('reminders_card_dismissed');
    setVisible(false);
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
      <div>
        <p className="font-semibold text-emerald-200">
          Turn on your payment-day reminder
        </p>
        <p className="mt-1 text-slate-300">
          We’ll ping you at 9am on the {ordinal(debt.payment_due_day)} so you
          remember to log it.
        </p>
      </div>
      {message ? (
        <p className="text-slate-200">{message}</p>
      ) : (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={enable}
            disabled={busy}
            className="rounded-lg bg-emerald-500 px-3 py-2 font-medium text-slate-950 disabled:opacity-50"
          >
            {busy ? 'Turning on…' : 'Turn on reminders'}
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="text-slate-400 hover:text-slate-200"
          >
            Not now
          </button>
        </div>
      )}
    </section>
  );
}
