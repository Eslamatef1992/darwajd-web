import { describe, expect, it } from 'vitest';
import { addressLine, booksCount, kwd, localPhone } from './format';

describe('format', () => {
  it('shows KWD with 3 decimals', () => {
    expect(kwd('2.9')).toBe('\u20672.900 د.ك\u2069');
    expect(kwd(1234.5, false)).toBe('1,234.500');
  });
  it('builds a Kuwait address line', () => {
    expect(addressLine({ governorate: 'حولي', area: 'السالمية', block: '5', street: '10', house: '3', avenue: null })).toBe('حولي، السالمية، قطعة 5، شارع 10، منزل 3');
  });
  it('helpers', () => {
    expect(localPhone('+96599998888')).toBe('99998888');
    expect(booksCount(1)).toBe('كتاب واحد');
    expect(booksCount(5)).toBe('5 كتب');
  });
});
