import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase env vars. Copy .env.example to .env.local and fill in ' +
      'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see README).',
  );
}

/**
 * The app-wide Supabase client, typed against the generated Database schema.
 * Penge lives entirely behind login, so every call runs as an authenticated
 * user and is subject to the RLS policies defined in supabase/migrations.
 */
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
