import { supabase } from '@/lib/supabase/client';
import type { Comparison } from '@/lib/supabase/types';

/**
 * Comparisons are the user's own reference points: things they're tempted to
 * spend on but are choosing debt freedom over instead ("a trip to Japan" =
 * $4,000). Progress gets translated into these. Private to the owner (RLS).
 */

/** One-tap starters for the settings screen, so it isn't empty on day one. */
export const SUGGESTED_COMPARISONS: { label: string; amount: number }[] = [
  { label: 'a takeout night', amount: 40 },
  { label: 'a concert ticket', amount: 150 },
  { label: 'a new phone', amount: 1000 },
  { label: 'a new couch', amount: 1500 },
  { label: 'a trip to Japan', amount: 4000 },
];

export async function getComparisons(): Promise<Comparison[]> {
  const { data, error } = await supabase
    .from('comparisons')
    .select('*')
    .order('amount', { ascending: true });
  if (error) throw error;
  return data;
}

export async function addComparison(
  userId: string,
  label: string,
  amount: number,
): Promise<Comparison> {
  const { data, error } = await supabase
    .from('comparisons')
    .insert({ user_id: userId, label: label.trim(), amount })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteComparison(id: string): Promise<void> {
  const { error } = await supabase.from('comparisons').delete().eq('id', id);
  if (error) throw error;
}
