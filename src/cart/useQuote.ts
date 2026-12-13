import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { Quote } from '../api/types';
import { useCart } from './CartContext';

/** Server-side price of the current cart (stock, coupon, delivery fee). */
export function useQuote(enabled = true) {
  const { lines, coupon } = useCart();
  const items = lines.map((l) => ({ book_id: l.book_id, quantity: l.quantity }));
  return useQuery({
    queryKey: ['quote', items, coupon],
    queryFn: () => api<Quote>('/cart/quote', { body: { items, coupon_code: coupon || null } }),
    enabled: enabled && items.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
}
