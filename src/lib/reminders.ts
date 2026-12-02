import { supabase } from '@/lib/supabase/client';
import type { Debt } from '@/lib/supabase/types';

/** Due-day options for the picker: 1–31. */
export const DUE_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

/** 1 → "1st", 22 → "22nd", 13 → "13th". */
export function ordinal(n: number): string {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'}`;
}

export function browserTimezone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

/** Set or clear the day of the month the payment is due. */
export async function setPaymentDueDay(
  debtId: string,
  day: number | null,
): Promise<Debt> {
  const { data, error } = await supabase
    .from('debts')
    .update({ payment_due_day: day })
    .eq('id', debtId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Store the browser's timezone so reminders land at 9am local. Only touches
 * the timezone column; hourly pay and other settings are left as they are.
 */
export async function saveTimezone(userId: string): Promise<void> {
  const timezone = browserTimezone();
  if (!timezone) return;
  const { error } = await supabase
    .from('user_settings')
    .upsert({ user_id: userId, timezone });
  if (error) throw error;
}
