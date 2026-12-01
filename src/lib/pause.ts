import { supabase } from '@/lib/supabase/client';
import type { Impulse, ImpulseStatus } from '@/lib/supabase/types';
import { addSkip } from '@/lib/skips';

/** Data access for Pause (impulses) and private user settings. */

export async function getImpulses(): Promise<Impulse[]> {
  const { data, error } = await supabase
    .from('impulses')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data;
}

/** Start a new impulse. "waiting" sits 48h (server default); others decide now. */
export async function addImpulse(
  userId: string,
  label: string,
  amount: number,
  status: ImpulseStatus,
): Promise<Impulse> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('impulses')
    .insert({
      user_id: userId,
      label: label.trim(),
      amount,
      status,
      ...(status === 'waiting' ? {} : { decided_at: now }),
    })
    .select()
    .single();
  if (error) throw error;
  if (status === 'skipped') await addSkip(userId, label, amount);
  return data;
}

/** Decide on a waiting item. Skipping also drops the money in the skip jar. */
export async function decideImpulse(
  userId: string,
  impulse: Impulse,
  status: Exclude<ImpulseStatus, 'waiting'>,
): Promise<Impulse> {
  const { data, error } = await supabase
    .from('impulses')
    .update({ status, decided_at: new Date().toISOString() })
    .eq('id', impulse.id)
    .select()
    .single();
  if (error) throw error;
  if (status === 'skipped')
    await addSkip(userId, impulse.label, Number(impulse.amount));
  return data;
}

export async function deleteImpulse(id: string): Promise<void> {
  const { error } = await supabase.from('impulses').delete().eq('id', id);
  if (error) throw error;
}

export async function getHourlyPay(): Promise<number | null> {
  const { data, error } = await supabase
    .from('user_settings')
    .select('hourly_pay')
    .maybeSingle();
  if (error) throw error;
  return data?.hourly_pay != null ? Number(data.hourly_pay) : null;
}

export async function setHourlyPay(
  userId: string,
  hourly: number | null,
): Promise<void> {
  const { error } = await supabase
    .from('user_settings')
    .upsert({
      user_id: userId,
      hourly_pay: hourly,
      updated_at: new Date().toISOString(),
    });
  if (error) throw error;
}
