import posthog from 'posthog-js';

const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN as string | undefined;
const host = import.meta.env.VITE_POSTHOG_HOST as string | undefined;

/**
 * Start PostHog. A missing token must never break the app: in production
 * this is a silent no-op, in dev it complains loudly so missed events are
 * noticed. Tests (MODE === 'test') skip both.
 */
export function initAnalytics() {
  if (!token) {
    if (import.meta.env.DEV && import.meta.env.MODE !== 'test') {
      console.error(
        'VITE_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_POSTHOG_PROJECT_TOKEN is configured',
      );
    }
    return;
  }

  posthog.init(token, {
    api_host: host || 'https://us.i.posthog.com',
    defaults: '2026-08-30',
    // Only create person profiles once someone signs in (identify). Signed-out
    // visitors stay anonymous, which is cheaper and all we need pre-login.
    person_profiles: 'identified_only',
    // Unhandled errors + promise rejections go to Error tracking.
    capture_exceptions: true,
    session_recording: {
      // Penge screens are full of balances and payment amounts. Inputs are
      // masked by default; also mask anything tagged data-ph-mask.
      maskAllInputs: true,
      maskTextSelector: '[data-ph-mask]',
    },
  });
}

/**
 * How far along the debt is, as a whole percent (0–100). We send this instead
 * of raw dollar amounts so analytics never holds someone's actual balance.
 */
export function percentPaidOff(
  original: number,
  current: number,
): number | null {
  if (!(original > 0)) return null;
  return Math.round(
    Math.min(100, Math.max(0, ((original - current) / original) * 100)),
  );
}

export { posthog };
