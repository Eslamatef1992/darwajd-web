import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { Quote } from '../api/types';
import { useCart } from './CartContext';

/** Server-side price of the current cart (stock, coupon, delivery fee). */
export function useQuote(enabled = true, address?: { governorate?: string | null; area?: string | null } | null) {
  const { lines, coupon } = useCart();
  const items = lines.map((l) => ({ book_id: l.book_id, quantity: l.quantity }));
  // The delivery fee depends on the area, so checkout sends the chosen address.
  const where = { governorate: address?.governorate || null, area: address?.area || null };
  return useQuery({
    queryKey: ['quote', items, coupon, where],
    queryFn: () => api<Quote>('/cart/quote', { body: { items, coupon_code: coupon || null, ...where } }),
    enabled: enabled && items.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
}
