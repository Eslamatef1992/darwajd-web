import { applyRates } from './region';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Category, StoreSettings } from '../api/types';

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const s = await api<StoreSettings>('/settings');
      applyRates(s.currency_rates);
      return s;
    },
    staleTime: 5 * 60_000,
  });
}

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories'), staleTime: 5 * 60_000 });
}

export function whatsappLink(number: string | undefined, text?: string) {
  const n = (number ?? '').replace(/[^0-9]/g, '');
  if (!n) return null;
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function useDebounced<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Public mailbox (from the design). */
export const CONTACT_EMAIL = 'info@wajd.com.kw';
/** Number from the design footer, used until a WhatsApp number is saved in admin Settings. */
export const DEFAULT_WHATSAPP = '+96522123456';
export const whatsappNumber = (s?: { whatsapp_number?: string } | null) => s?.whatsapp_number?.trim() || DEFAULT_WHATSAPP;
