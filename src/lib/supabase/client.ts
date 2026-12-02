import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { createResilientStorage } from './resilientStorage';
import { posthog } from '@/lib/analytics';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase env vars. Copy .env.example to .env.local and fill in ' +
      'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see README).',
  );
}

let fallbackReported = false;

// Merely touching window.localStorage throws when storage is blocked.
function safeLocalStorage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The app-wide Supabase client, typed against the generated Database schema.
 * Penge lives entirely behind login, so every call runs as an authenticated
 * user and is subject to the RLS policies defined in supabase/migrations.
 */
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    // See resilientStorage.ts: keeps the session alive when an in-app browser
    // wipes localStorage, which otherwise turns writes into anonymous requests.
    storage: createResilientStorage(safeLocalStorage(), () => {
      // Fires on every request while storage is gone; report once per tab so
      // we can see how often this happens without flooding events.
      if (fallbackReported) return;
      fallbackReported = true;
      posthog.capture('auth_storage_fallback_used');
    }),
  },
});
