import { supabase } from '@/lib/supabase/client';
import type { Payment } from '@/lib/supabase/types';

/** A debt's payments, most recent first. */
export async function getPayments(debtId: string): Promise<Payment[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('debt_id', debtId)
    .order('paid_at', { ascending: false });
  if (error) throw error;
  return data;
}

/**
 * Log a payment atomically via the log_payment RPC: the server derives the
 * principal/interest split, inserts the payment, and updates the debt balance
 * in one shot. Returns the new payment row.
 */
export async function logPayment(
  debtId: string,
  amount: number,
  balanceAfter: number,
  note?: string,
): Promise<Payment> {
  const { data, error } = await supabase.rpc('log_payment', {
    _debt_id: debtId,
    _amount: amount,
    _balance_after: balanceAfter,
    _note: note ?? '',
  });
  if (error) throw error;
  return data;
}

