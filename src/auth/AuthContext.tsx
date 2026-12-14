import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '../api/client';
import type { Customer } from '../api/types';

interface AuthCtx {
  customer: Customer | null;
  loading: boolean;
  signIn: (token: string, customer: Customer) => void;
  signOut: () => void;
  setCustomer: (c: Customer) => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [hasToken, setHasToken] = useState(() => Boolean(tokenStore.get()));
  const me = useQuery({
    queryKey: ['me'],
    queryFn: () => api<{ customer: Customer }>('/auth/me').then((r) => r.customer),
    enabled: hasToken,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const signOut = useCallback(() => {
    tokenStore.clear();
    setHasToken(false);
    qc.setQueryData(['me'], null);
    qc.removeQueries({ queryKey: ['account'] });
  }, [qc]);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
  }, [signOut]);

  const value = useMemo<AuthCtx>(() => ({
    customer: hasToken ? me.data ?? null : null,
    loading: hasToken && me.isLoading,
    signIn: (token, customer) => {
      tokenStore.set(token);
      qc.setQueryData(['me'], customer);
      setHasToken(true);
    },
    signOut,
    setCustomer: (c) => qc.setQueryData(['me'], c),
  }), [hasToken, me.data, me.isLoading, qc, signOut]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
}
