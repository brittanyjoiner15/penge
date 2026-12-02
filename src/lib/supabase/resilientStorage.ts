/**
 * Auth storage that survives the browser losing localStorage mid-session.
 *
 * Why: supabase-js re-reads the session from storage on EVERY request to get
 * the access token. Some in-app browsers (seen with the Google app on iOS,
 * opened from the signup confirmation email) wipe or block localStorage while
 * the page is still open. When that happens supabase-js silently sends
 * requests as the anonymous role, no SIGNED_OUT event fires, the UI still
 * looks signed in, and writes fail with "new row violates row-level security
 * policy".
 *
 * Fix: mirror every auth value in memory and fall back to that copy when
 * localStorage comes back empty or throws. removeItem clears both, so real
 * sign-outs (including ones synced from other tabs) still work.
 */
export function createResilientStorage(
  backing: Storage | undefined,
  onFallback?: (key: string) => void,
) {
  const memory = new Map<string, string>();

  return {
    getItem(key: string): string | null {
      let stored: string | null = null;
      try {
        stored = backing?.getItem(key) ?? null;
      } catch {
        // Storage access can throw (blocked storage, some private modes).
      }
      if (stored !== null) {
        memory.set(key, stored);
        return stored;
      }
      const remembered = memory.get(key) ?? null;
      if (remembered !== null) {
        onFallback?.(key);
        // Try to put it back so other code reading storage sees it too.
        try {
          backing?.setItem(key, remembered);
        } catch {
          // Ignore: memory copy still keeps this tab working.
        }
      }
      return remembered;
    },
    setItem(key: string, value: string) {
      memory.set(key, value);
      try {
        backing?.setItem(key, value);
      } catch {
        // Ignore: memory copy still keeps this tab working.
      }
    },
    removeItem(key: string) {
      memory.delete(key);
      try {
        backing?.removeItem(key);
      } catch {
        // Ignore.
      }
    },
  };
}
