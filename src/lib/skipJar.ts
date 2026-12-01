/** Pure skip-jar math, kept free of the Supabase client so it's testable. */

interface DatedAmount {
  amount: number;
  skipped_at: string;
}

/**
 * Skips since the most recent payment: the money that's "in the jar" waiting
 * to be sent to the loan. With no payments yet, every skip counts.
 */
export function skipJar(
  skips: DatedAmount[],
  payments: { paid_at: string }[],
): { total: number; count: number } {
  const last = payments.reduce<number>((max, p) => {
    const t = new Date(p.paid_at).getTime();
    return t > max ? t : max;
  }, -Infinity);
  const inJar = skips.filter((s) => new Date(s.skipped_at).getTime() > last);
  return {
    total: inJar.reduce((sum, s) => sum + Number(s.amount), 0),
    count: inJar.length,
  };
}

/** Everything ever skipped. */
export function lifetimeSkipped(skips: { amount: number }[]): number {
  return skips.reduce((sum, s) => sum + Number(s.amount), 0);
}
