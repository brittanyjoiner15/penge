import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase/client';
import { posthog } from '@/lib/analytics';

/**
 * Tie PostHog's anonymous visitor to the Supabase user. Runs on fresh sign-in
 * AND on app load with a saved session, so returning users are always
 * identified. Uses the Supabase user id (stable) as the distinct id.
 */
function identify(session: Session | null) {
  if (!session) return;
  const { user } = session;
  posthog.identify(
    user.id,
    { email: user.email },
    { signed_up_at: user.created_at },
  );
}

interface AuthContextValue {
  /** Undefined while the initial session is still loading. */
  session: Session | null;
  user: User | null;
  /** True until the first session lookup resolves. */
  loading: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Seed from any persisted session, then subscribe to future changes.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      identify(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'SIGNED_IN') identify(nextSession);
      // Unlink this device from the user so the next person starts anonymous.
      if (event === 'SIGNED_OUT') posthog.reset();
    });

    return () => subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      async signUp(email, password) {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        // With email confirmation on there's no session yet, so identify now
        // using the new user id; the signup event then lands on their profile.
        if (data.user) {
          posthog.identify(
            data.user.id,
            { email },
            { signed_up_at: data.user.created_at },
          );
          posthog.capture('user_signed_up', {
            needs_email_confirmation: !data.session,
          });
        }
      },
      async signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        posthog.capture('user_signed_in');
      },
      async signOut() {
        // Capture before signOut so the event is still tied to the user.
        posthog.capture('user_signed_out');
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      },
    }),
    [session, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
