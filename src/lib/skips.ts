import { supabase } from '@/lib/supabase/client';
import type { Skip } from '@/lib/supabase/types';

/**
 * The skip log: things the user was tempted to buy and didn't. Skipping only
 * helps the debt if the money actually goes to it, so the app keeps a "jar" of
 * skips since the last logged payment and nudges adding it to the next one.
 */

export async function getSkips(limit = 200): Promise<Skip[]> {
  const { data, error } = await supabase
    .from('skips')
    .select('*')
    .order('skipped_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

export async function addSkip(
  userId: string,
  label: string,
  amount: number,
): Promise<Skip> {
  const { data, error } = await supabase
    .from('skips')
    .insert({ user_id: userId, label: label.trim(), amount })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteSkip(id: string): Promise<void> {
  const { error } = await supabase.from('skips').delete().eq('id', id);
  if (error) throw error;
}

export { lifetimeSkipped, skipJar } from '@/lib/skipJar';
