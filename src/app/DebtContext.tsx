import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Debt } from '@/lib/supabase/types';
import { getMyDebt } from '@/lib/debts';

interface DebtContextValue {
  debt: Debt | null;
  loading: boolean;
  /** Call after creating/updating the debt to refresh shared state. */
  setDebt: (debt: Debt | null) => void;
}

const DebtContext = createContext<DebtContextValue | undefined>(undefined);

export function DebtProvider({ children }: { children: ReactNode }) {
  const [debt, setDebt] = useState<Debt | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getMyDebt()
      .then((d) => {
        if (active) setDebt(d);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <DebtContext.Provider value={{ debt, loading, setDebt }}>
      {children}
    </DebtContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDebt(): DebtContextValue {
  const ctx = useContext(DebtContext);
  if (!ctx) throw new Error('useDebt must be used within a DebtProvider');
  return ctx;
}
