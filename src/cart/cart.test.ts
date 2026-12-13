import { beforeEach, describe, expect, it } from 'vitest';
import { addLine, cartCount, loadCart, orderTokens, saveCart, setQuantity, type CartLine } from './cart';

const book = { book_id: 1, title: 'كتاب', slug: 'k', cover_url: null, author_name: null, price: '3.500', max_quantity: 3 };

describe('cart', () => {
  beforeEach(() => localStorage.clear());

  it('adds, merges and caps at the available quantity', () => {
    let lines: CartLine[] = [];
    lines = addLine(lines, book, 2);
    lines = addLine(lines, book, 2);
    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(3);
    lines = addLine(lines, { ...book, book_id: 2 }, 1);
    expect(cartCount(lines)).toBe(4);
  });

  it('removes a line when quantity reaches zero and survives reloads', () => {
    let lines = addLine([], book, 2);
    lines = setQuantity(lines, 1, 0);
    expect(lines).toHaveLength(0);
    saveCart(addLine([], book, 1));
    expect(loadCart()[0].book_id).toBe(1);
    localStorage.setItem('darwajd.cart', 'not json');
    expect(loadCart()).toEqual([]);
  });

  it('remembers guest order tokens', () => {
    orderTokens.set('W-10001', 'abc');
    expect(orderTokens.get('W-10001')).toBe('abc');
    expect(orderTokens.get('W-2')).toBeUndefined();
  });
});
