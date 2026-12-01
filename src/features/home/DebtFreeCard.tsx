import { useState } from 'react';
import type { DebtFreeProjection } from '@/lib/gamification';
import { formatMoney, formatMonthYear } from '@/lib/format';
import { formatMonthsDuration } from '@/lib/phrasing';
import {
  compareScenario,
  isEmptyScenario,
  type Frequency,
  type ScenarioInputs,
} from '@/lib/scenarios';
import { posthog } from '@/lib/analytics';

type ScenarioKey = 'bump' | 'recurring' | 'lump';

const DEFAULTS = { bump: 20, recurring: 50, lump: 1000 };

interface Props {
  projection: DebtFreeProjection;
  balance: number;
  rate: number;
  /** What the user pays each month now (recent pace, else minimum). */
  monthly: number;
  forgivenessTrack: boolean;
  hasPayments: boolean;
}

export function DebtFreeCard({
  projection,
  balance,
  rate,
  monthly,
  forgivenessTrack,
  hasPayments,
}: Props) {
  const [active, setActive] = useState<Record<ScenarioKey, boolean>>({
    bump: false,
    recurring: false,
    lump: false,
  });
  const [bump, setBump] = useState(DEFAULTS.bump);
  const [recurring, setRecurring] = useState(DEFAULTS.recurring);
  const [frequency, setFrequency] = useState<Frequency>('month');
  const [lump, setLump] = useState(DEFAULTS.lump);

  const scenario: ScenarioInputs = {
    bumpMonthly: active.bump ? bump : 0,
    recurring: { amount: active.recurring ? recurring : 0, frequency },
    lumpSum: active.lump ? lump : 0,
  };
  const empty = isEmptyScenario(scenario);
  const result = compareScenario(balance, rate, monthly, scenario);

  const toggle = (k: ScenarioKey) => {
    // Which "what if" levers people actually pull (bump / recurring / lump).
    posthog.capture('payoff_scenario_toggled', {
      scenario: k,
      enabled: !active[k],
    });
    setActive((a) => ({ ...a, [k]: !a[k] }));
  };

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      {/* Headline: unchanged from before. */}
      <div className="flex flex-col gap-2">
        <p className="text-sm text-slate-400">Debt-free date</p>
        {projection.pace?.date && !forgivenessTrack ? (
          <>
            <p className="text-2xl font-semibold text-emerald-400">
              {formatMonthYear(projection.pace.date)}
            </p>
            {projection.minimums.date && (
              <p className="text-sm text-slate-500">
                at your recent pace ·{' '}
                {formatMonthYear(projection.minimums.date)} on minimums
              </p>
            )}
            {projection.monthsSaved != null && projection.monthsSaved > 0 && (
              <p className="text-sm text-emerald-300">
                Your pace is {formatMonthsDuration(projection.monthsSaved)}{' '}
                ahead of the minimum.
              </p>
            )}
          </>
        ) : projection.minimums.date ? (
          <>
            <p className="text-2xl font-semibold text-slate-100">
              {formatMonthYear(projection.minimums.date)}
            </p>
            <p className="text-sm text-slate-500">
              {hasPayments
                ? 'on your minimum payment'
                : 'on your minimum payment, log a payment to see your real pace'}
            </p>
          </>
        ) : (
          <p className="text-sm text-slate-500">
            Your minimum payment barely covers interest. Even a little extra
            moves this a lot.
          </p>
        )}
      </div>

      {!forgivenessTrack && monthly > 0 && (
        <>
          <div className="h-px bg-slate-800" />

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-slate-200">Try a scenario</p>
            <div className="flex flex-wrap gap-2">
              <Chip on={active.bump} onClick={() => toggle('bump')}>
                Bigger monthly payment
              </Chip>
              <Chip on={active.recurring} onClick={() => toggle('recurring')}>
                Extra payments
              </Chip>
              <Chip on={active.lump} onClick={() => toggle('lump')}>
                One-time payment
              </Chip>
            </div>
          </div>

          {active.bump && (
            <Slider
              label={`Add ${formatMoney(bump)} to your monthly payment`}
              value={bump}
              min={5}
              max={500}
              step={5}
              onChange={setBump}
            />
          )}

          {active.recurring && (
            <div className="flex flex-col gap-2">
              <Slider
                label={`Pay an extra ${formatMoney(recurring)} every ${frequency}`}
                value={recurring}
                min={10}
                max={1000}
                step={10}
                onChange={setRecurring}
              />
              <div className="flex rounded-lg border border-slate-800 p-0.5 text-sm">
                {(['week', 'month', 'year'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFrequency(f)}
                    aria-pressed={frequency === f}
                    className={`flex-1 rounded-md py-1 capitalize ${
                      frequency === f
                        ? 'bg-slate-700 text-slate-100'
                        : 'text-slate-400'
                    }`}
                  >
                    {f === 'week'
                      ? 'Weekly'
                      : f === 'month'
                        ? 'Monthly'
                        : 'Yearly'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {active.lump && (
            <Slider
              label={`Pay ${formatMoney(lump)} once, today`}
              value={lump}
              min={100}
              max={10000}
              step={100}
              onChange={setLump}
            />
          )}

          {empty ? (
            <p className="text-sm text-slate-500">
              Tap a scenario to see how it moves your date. Stack them to
              combine.
            </p>
          ) : result.scenario ? (
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-emerald-500/5 p-3">
              <Result
                label="New debt-free date"
                value={formatMonthYear(result.scenario.date)}
                sub={
                  result.monthsSooner != null && result.monthsSooner > 0
                    ? `${formatMonthsDuration(result.monthsSooner)} sooner`
                    : result.baseline
                      ? 'same month'
                      : 'paid off for good'
                }
              />
              <Result
                label="Interest you'd pay"
                value={formatMoney(result.scenario.totalInterest)}
                sub={
                  result.interestSaved != null
                    ? `${formatMoney(result.interestSaved)} less`
                    : undefined
                }
              />
              {result.baseline && (
                <p className="col-span-2 text-xs text-slate-500">
                  vs. {formatMonthYear(result.baseline.date)} and{' '}
                  {formatMoney(result.baseline.totalInterest)} interest at{' '}
                  {formatMoney(monthly)}/mo
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Still not enough to cover the interest.
            </p>
          )}
        </>
      )}
    </section>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-full border px-3 py-1 text-sm ${
        on
          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-200'
          : 'border-slate-700 text-slate-300'
      }`}
    >
      {on ? '✓ ' : '+ '}
      {children}
    </button>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-2 text-sm text-slate-200">
      <span className="tabular-nums">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-emerald-500"
      />
    </label>
  );
}

function Result({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-xl font-semibold text-emerald-400 tabular-nums">
        {value}
      </span>
      {sub && <span className="text-xs text-emerald-300">{sub}</span>}
    </div>
  );
}
