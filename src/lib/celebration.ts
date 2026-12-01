import type { Debt, Payment } from '@/lib/supabase/types';
import {
  effectivePace,
  computeLevel,
  leveledUp,
  monthlyStreak,
  monthsToPayoff,
} from '@/lib/gamification';

export interface CelebrationData {
  /** This payment's amount and derived split. */
  amount: number;
  principal: number;
  interest: number;
  /** Total paid off across the whole debt before / after this payment. */
  paidBefore: number;
  paidTotal: number;
  /** Whether this payment crossed into a new level. */
  leveledUp: boolean;
  newLevel: number;
  /** Whole months THIS payment shaved off the projected payoff (>= 0). */
  monthsCloser: number;
  /** Consecutive calendar months with a logged payment, including this one. */
  streak: number;
}

/**
 * Build the post-log celebration from the debt + payment history before and
 * after this payment.
 *
 * The freedom-date movement isolates *this payment's* effect: it holds the
 * monthly payment constant (the user's recent pace, or the minimum if there's
 * no pace yet) and compares payoff from the old balance vs the new one. That
 * keeps the number honest — attributable to this payment — and independent of
 * any timestamp/window race over whether the just-logged payment counts toward
 * pace yet.
 */
export function buildCelebration(
  debtBefore: Debt,
  debtAfter: Debt,
  _paymentsBefore: Payment[],
  paymentsAfter: Payment[],
  newPayment: Payment,
  asOf: Date = new Date(),
): CelebrationData {
  const original = Number(debtAfter.original_balance);
  const oldBalance = Number(debtBefore.current_balance);
  const newBalance = Number(debtAfter.current_balance);
  const rate = Number(debtAfter.interest_rate);

  const paidBefore = original - oldBalance;
  const paidTotal = original - newBalance;

  const monthlyForProjection =
    effectivePace(paymentsAfter, Number(debtAfter.minimum_payment), asOf) ??
    Number(debtAfter.minimum_payment);
  const beforeMonths = monthsToPayoff(oldBalance, rate, monthlyForProjection);
  const afterMonths = monthsToPayoff(newBalance, rate, monthlyForProjection);
  const monthsCloser =
    Number.isFinite(beforeMonths) && Number.isFinite(afterMonths)
      ? Math.max(0, Math.round(beforeMonths - afterMonths))
      : 0;

  const level = computeLevel(paidTotal);

  return {
    amount: Number(newPayment.amount),
    principal: Number(newPayment.principal_portion),
    interest: Number(newPayment.interest_portion),
    paidBefore: Math.max(0, paidBefore),
    paidTotal,
    leveledUp: leveledUp(paidBefore, paidTotal),
    newLevel: level.level,
    monthsCloser,
    streak: monthlyStreak(paymentsAfter, asOf),
  };
}
