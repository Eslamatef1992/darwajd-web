import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Book } from '../api/types';
import { addLine, cartCount, loadCart, saveCart, setQuantity, type CartLine } from './cart';

interface CartCtx {
  lines: CartLine[];
  count: number;
  coupon: string;
  drawerOpen: boolean;
  add: (book: Book, quantity?: number) => void;
  setQty: (bookId: number, quantity: number) => void;
  remove: (bookId: number) => void;
  clear: () => void;
  setCoupon: (code: string) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const Ctx = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(loadCart);
  const [coupon, setCoupon] = useState(() => localStorage.getItem('darwajd.coupon') ?? '');
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    saveCart(lines);
  }, [lines]);
  useEffect(() => {
    localStorage.setItem('darwajd.coupon', coupon);
  }, [coupon]);
  // Keep tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === 'darwajd.cart' && setLines(loadCart());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const add = useCallback((b: Book, quantity = 1) => {
    setLines((ls) => addLine(ls, {
      book_id: b.id, title: b.title_ar, title_en: b.title_en, slug: b.slug, cover_url: b.cover_url, author_name: b.author_name, author_name_en: b.author_name_en,
      price: b.final_price, max_quantity: b.max_quantity, shelf_color: b.shelf_color,
    }, quantity));
    setDrawerOpen(true);
  }, []);

  const value = useMemo<CartCtx>(() => ({
    lines, count: cartCount(lines), coupon, drawerOpen, add,
    setQty: (id, q) => setLines((ls) => setQuantity(ls, id, q)),
    remove: (id) => setLines((ls) => setQuantity(ls, id, 0)),
    clear: () => {
      // Saved right away: checkout leaves the page for the payment gateway before effects run.
      saveCart([]);
      localStorage.setItem('darwajd.coupon', '');
      setLines([]);
      setCoupon('');
    },
    setCoupon,
    openDrawer: () => setDrawerOpen(true),
    closeDrawer: () => setDrawerOpen(false),
  }), [lines, coupon, drawerOpen, add]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart outside CartProvider');
  return c;
}
