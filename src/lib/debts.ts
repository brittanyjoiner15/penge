import { supabase } from '@/lib/supabase/client';
import type { Debt, DebtStrategy } from '@/lib/supabase/types';

export interface NewDebtInput {
  name: string;
  originalBalance: number;
  currentBalance: number;
  interestRate: number;
  minimumPayment: number;
  strategy: DebtStrategy;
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
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}
