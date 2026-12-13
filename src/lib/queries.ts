import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Category, StoreSettings } from '../api/types';

export function useSettings() {
  return useQuery({ queryKey: ['settings'], queryFn: () => api<StoreSettings>('/settings'), staleTime: 5 * 60_000 });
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
