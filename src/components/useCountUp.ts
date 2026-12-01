import { useEffect, useState } from 'react';

/**
 * Animate a number from `from` to `to` with an ease-out curve. Jumps straight
 * to `to` for users who prefer reduced motion.
 */
export function useCountUp(from: number, to: number, durationMs = 1400, delayMs = 0): number {
  const [value, setValue] = useState(from);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setValue(to);
      return;
    }
    let raf = 0;
    let start: number | null = null;
    const step = (t: number) => {
      if (start === null) start = t + delayMs;
      const elapsed = Math.max(0, t - start);
      const k = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - k, 3);
      setValue(from + (to - from) * eased);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [from, to, durationMs, delayMs]);

  return value;
}
