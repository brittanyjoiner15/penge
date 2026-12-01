import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth/AuthProvider';
import { getHourlyPay, setHourlyPay } from '@/lib/pause';
import { formatMoneyCents } from '@/lib/format';
import { posthog } from '@/lib/analytics';
import { WORK_HOURS_PER_YEAR, hourlyFromAnnual } from '@/lib/tradeoff';

/**
 * Optional pay, used only to show "that's X hours of work" in Pause. Enter an
 * annual salary and Penge works out the hourly rate, or type hourly directly.
 * Stored privately (user_settings), never visible to the cheer squad.
 */
export function PaySettings() {
  const { user } = useAuth();
  const [mode, setMode] = useState<'annual' | 'hourly'>('annual');
  const [value, setValue] = useState('');
  const [saved, setSaved] = useState<number | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    getHourlyPay()
      .then(setSaved)
      .catch(() => {});
  }, []);

  const n = Number(value);
  const hourly = mode === 'annual' ? hourlyFromAnnual(n) : n > 0 ? n : null;

  async function save() {
    if (!user || hourly == null) return;
    try {
      await setHourlyPay(user.id, hourly);
      setSaved(hourly);
      posthog.capture('hourly_pay_saved', { input_mode: mode });
      setValue('');
      setStatus('Saved.');
    } catch {
      setStatus('Could not save. Try again?');
    }
  }

  async function clear() {
    if (!user) return;
    try {
      await setHourlyPay(user.id, null);
      setSaved(null);
      posthog.capture('hourly_pay_cleared');
      setStatus('Removed.');
    } catch {
      setStatus('Could not remove. Try again?');
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">Hours of work</h2>
        <p className="text-sm text-slate-400">
          Optional. Add your pay and Pause will show what something costs in
          hours of your life. Private to you, never shared with your cheer
          squad.
        </p>
      </div>

      {saved != null && (
        <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-sm">
          <span>
            Using{' '}
            <span className="font-semibold">
              {formatMoneyCents(saved)}/hour
            </span>
          </span>
          <button
            type="button"
            onClick={clear}
            className="text-xs text-slate-400 hover:text-rose-400"
          >
            Remove
          </button>
        </div>
      )}

      <div className="flex w-fit rounded-lg border border-slate-800 p-0.5 text-xs">
        {(['annual', 'hourly'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-md px-3 py-1 ${mode === m ? 'bg-slate-800 text-slate-100' : 'text-slate-400'}`}
          >
            {m === 'annual' ? 'Annual salary' : 'Hourly'}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setStatus(null);
          }}
          inputMode="decimal"
          placeholder={
            mode === 'annual'
              ? '$ per year, e.g. 65000'
              : '$ per hour, e.g. 31.25'
          }
          aria-label={mode === 'annual' ? 'Annual salary' : 'Hourly pay'}
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={save}
          disabled={hourly == null}
          className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-medium text-slate-950 disabled:opacity-40"
        >
          Save
        </button>
      </div>

      {mode === 'annual' && hourly != null && (
        <p className="text-sm text-slate-300">
          {`That's about `}
          <span className="font-semibold">{formatMoneyCents(hourly)}/hour</span>
          {` (${WORK_HOURS_PER_YEAR.toLocaleString()} hours a year: 40 hrs × 52 weeks).`}
        </p>
      )}
      <p className="text-xs text-slate-500">
        Tip: take-home pay (after taxes) is more honest than gross salary. It’s
        what you actually have to spend.
      </p>
      {status && <p className="text-sm text-slate-400">{status}</p>}
    </section>
  );
}
