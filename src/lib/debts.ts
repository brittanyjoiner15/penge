import { supabase } from '@/lib/supabase/client';
import type { Debt, DebtStrategy } from '@/lib/supabase/types';

export interface NewDebtInput {
  name: string;
  originalBalance: number;
  currentBalance: number;
  interestRate: number;
  minimumPayment: number;
  strategy: DebtStrategy;
  /** Day of the month (1–31) the payment is due; drives push reminders. */
  paymentDueDay?: number | null;
}

/**
 * The current user's single debt (v1 allows one per user), or null if they
 * haven't completed onboarding yet.
 */
export async function getMyDebt(): Promise<Debt | null> {
  const { data, error } = await supabase
    .from('debts')
    .select('*')
    .maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Create the user's debt. At onboarding, original and current balance are the
 * same starting point — progress is measured from here as payments are logged.
 */
export async function createDebt(
  userId: string,
  input: NewDebtInput,
): Promise<Debt> {
  const { data, error } = await supabase
    .from('debts')
    .insert({
      user_id: userId,
      name: input.name,
      original_balance: input.originalBalance,
      current_balance: input.currentBalance,
      interest_rate: input.interestRate,
      minimum_payment: input.minimumPayment,
      strategy: input.strategy,
      payment_due_day: input.paymentDueDay ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export type DebtUpdateInput = NewDebtInput;

/**
 * Edit the user's debt from Settings. Used for corrections (a typo at
 * onboarding, a refinanced rate, a changed plan). Logged payments keep their
 * stored principal/interest split; only future math uses the new values.
 */
export async function updateDebt(
  debtId: string,
  input: DebtUpdateInput,
): Promise<Debt> {
  const { data, error } = await supabase
    .from('debts')
    .update({
      name: input.name,
      original_balance: input.originalBalance,
      current_balance: input.currentBalance,
      interest_rate: input.interestRate,
      minimum_payment: input.minimumPayment,
      strategy: input.strategy,
    })
    .eq('id', debtId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Delete the user's debt. Payments, cheers and cheer-squad invites cascade
 * with it in the database. Comparisons, skips and pay settings are per user,
 * so they survive and carry over to the next debt.
 */
export async function deleteDebt(debtId: string): Promise<void> {
  const { error } = await supabase.from('debts').delete().eq('id', debtId);
  if (error) throw error;
}
