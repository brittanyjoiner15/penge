import { useEffect } from 'react';
import { posthog } from '@/lib/analytics';
import { installPlatform, type InstallPlatform } from '@/lib/install';

/**
 * Onboarding step 2 on iPhone/iPad: how to add Penge to the Home Screen, which
 * iOS requires before it allows push notifications. Once they open Penge from
 * the Home Screen, Home shows a one-tap "turn on reminders" card.
 */
export function InstallGuide({ onDone }: { onDone: () => void }) {
  const platform = installPlatform();

  useEffect(() => {
    posthog.capture('install_guide_shown', { platform });
  }, [platform]);

  function finish(outcome: 'done' | 'skipped') {
    posthog.capture('install_guide_finished', { platform, outcome });
    onDone();
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 bg-slate-950 p-6 text-slate-100">
      <header className="pt-4">
        <p className="text-sm font-medium tracking-widest text-emerald-400 uppercase">
          One last thing
        </p>
        <h1 className="mt-2 text-2xl font-semibold">
          Get your payment-day reminder
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          iPhone only sends notifications from apps on your Home Screen. It
          takes 20 seconds.
        </p>
      </header>

      <ol className="flex flex-col gap-3">
        {steps(platform).map((step, i) => (
          <li
            key={i}
            className="flex gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-sm"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-slate-950">
              {i + 1}
            </span>
            <span className="text-slate-200">{step}</span>
          </li>
        ))}
      </ol>

      <div className="mt-auto flex flex-col gap-2">
        <button
          type="button"
          onClick={() => finish('done')}
          className="rounded-lg bg-emerald-500 px-4 py-2 font-medium text-slate-950 transition hover:bg-emerald-400"
        >
          Got it
        </button>
        <button
          type="button"
          onClick={() => finish('skipped')}
          className="text-sm text-slate-400 hover:text-slate-200"
        >
          Skip for now (you can do this later from Settings)
        </button>
      </div>
    </main>
  );
}

function steps(platform: InstallPlatform): React.ReactNode[] {
  const addAndOpen: React.ReactNode[] = [
    <>
      Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.
    </>,
    <>
      Open <b>Penge</b> from your Home Screen. We’ll ask to turn on reminders
      there.
    </>,
  ];

  if (platform === 'ios-in-app') {
    return [
      <>
        You’re inside another app’s browser. Tap the <b>•••</b> or{' '}
        <b>compass</b> button and choose <b>Open in Safari</b>.
      </>,
      <>
        In Safari, tap the Share button <ShareIcon /> at the bottom.
      </>,
      ...addAndOpen,
    ];
  }

  if (platform === 'ios-browser') {
    return [
      <>
        Tap the Share button <ShareIcon /> in the address bar (or in the{' '}
        <b>•••</b> menu).
      </>,
      ...addAndOpen,
    ];
  }

  return [
    <>
      Tap the Share button <ShareIcon /> at the bottom of Safari.
    </>,
    ...addAndOpen,
  ];
}

/** iOS-style share glyph (box with an up arrow) so people know what to look for. */
function ShareIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-label="Share"
      role="img"
      className="inline h-4 w-4 -translate-y-0.5 text-sky-400"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
    </svg>
  );
}
