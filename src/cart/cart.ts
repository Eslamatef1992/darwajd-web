/** Cart lines kept in the browser. Prices here are only for display; the API re-prices at quote and checkout. */
export interface CartLine {
  book_id: number;
  quantity: number;
  title: string;
  title_en?: string | null;
  slug: string;
  cover_url: string | null;
  author_name: string | null;
  author_name_en?: string | null;
  price: string;
  max_quantity: number;
  shelf_color?: string | null;
}

const KEY = 'darwajd.cart';
export const MAX_QTY = 20;

export function loadCart(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((l) => l && Number.isInteger(l.book_id) && l.quantity > 0) : [];
  } catch {
    return [];
  }
}

export function saveCart(lines: CartLine[]) {
  localStorage.setItem(KEY, JSON.stringify(lines));
}

export function addLine(lines: CartLine[], line: Omit<CartLine, 'quantity'>, quantity = 1): CartLine[] {
  const cap = Math.min(MAX_QTY, line.max_quantity || MAX_QTY);
  const existing = lines.find((l) => l.book_id === line.book_id);
  if (existing) return lines.map((l) => (l.book_id === line.book_id ? { ...l, ...line, quantity: Math.min(cap, l.quantity + quantity) } : l));
  return [...lines, { ...line, quantity: Math.min(cap, quantity) }];
}

export function setQuantity(lines: CartLine[], bookId: number, quantity: number): CartLine[] {
  if (quantity <= 0) return lines.filter((l) => l.book_id !== bookId);
  return lines.map((l) => (l.book_id === bookId ? { ...l, quantity: Math.min(quantity, MAX_QTY) } : l));
}

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0);

/** Access tokens for guest orders, so the result and retry pages work without an account. */
const ORDERS_KEY = 'darwajd.orders';
export const orderTokens = {
  get(number: string): string | undefined {
    try {
      return JSON.parse(localStorage.getItem(ORDERS_KEY) ?? '{}')[number];
    } catch {
      return undefined;
    }
  },
  set(number: string, token: string) {
    let all: Record<string, string> = {};
    try {
      all = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? '{}');
    } catch {
      /* start fresh */
    }
    all[number] = token;
    const entries = Object.entries(all).slice(-20);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(Object.fromEntries(entries)));
  },
};
