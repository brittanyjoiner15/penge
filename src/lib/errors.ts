/**
 * Turn a Supabase write error into something a person can act on.
 *
 * An RLS rejection (Postgres 42501) on our own-row writes almost always means
 * the request went out without a valid login, so tell them to sign in again
 * rather than showing the raw database message.
 */
export function saveErrorMessage(err: unknown, fallback: string): string {
  const e = err as { code?: string; message?: string } | null;
  if (e?.code === '42501' || e?.message?.includes('row-level security')) {
    return 'Your sign-in expired. Sign out, sign back in, and try again.';
  }
  return err instanceof Error && err.message ? err.message : fallback;
}
