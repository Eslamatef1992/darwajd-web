import type { AddressInput, OrderStatus, PaymentMethod } from '../api/types';
import { dateLocale, isEn, t } from '../i18n';
import { country, countries } from './region';
import { areaEn, governorateEn } from './kuwait';

/**
 * A KWD amount (as stored) shown in the visitor's currency, e.g. "د.ك 2.900" or "ر.س 35.38".
 * The text is direction-isolated so it reads the same inside Arabic or English text.
 */
export function kwd(value: string | number | null | undefined, withUnit = true): string {
  return money(value, country.code, withUnit);
}

type Priced = { price: string; final_price: string; on_sale?: boolean; country_prices?: Record<string, string>; country_sale_prices?: Record<string, string> };

/** The admin's own regular / sale price for the visitor's country, when set (else null: convert from KWD). */
function localPrices(b: Priced): { regular: number; sale: number | null } | null {
  if (country.code === 'KW') return null;
  const regular = Number(b.country_prices?.[country.currency]);
  if (!(regular > 0)) return null;
  const sale = Number(b.country_sale_prices?.[country.currency]);
  return { regular, sale: sale > 0 && sale < regular ? sale : null };
}

/** True when the book is discounted in the visitor's country. */
export function bookOnSale(b: Priced): boolean {
  const l = localPrices(b);
  return l ? l.sale !== null : !!b.on_sale && Number(b.final_price) < Number(b.price);
}

/** Discount in % for the visitor's country (0 when not on sale). */
export function bookDiscount(b: Priced): number {
  if (!bookOnSale(b)) return 0;
  const l = localPrices(b);
  return l ? Math.round((1 - l.sale! / l.regular) * 100) : Math.round((1 - Number(b.final_price) / Number(b.price)) * 100);
}

/**
 * A book's price in the visitor's currency. Uses the admin's own price (and sale price) for that
 * country when set, otherwise converts the KWD price with the currency rates.
 */
export function bookPrice(b: Priced, which: 'final' | 'regular' = 'final'): string {
  const l = localPrices(b);
  if (!l) return kwd(which === 'final' ? b.final_price : b.price);
  return amount(which === 'final' && l.sale !== null ? l.sale : l.regular, country);
}

function amount(n: number, c: (typeof countries)[number]): string {
  const s = n.toLocaleString('en-US', { minimumFractionDigits: c.decimals, maximumFractionDigits: c.decimals });
  return isEn ? `\u2066${c.unitEn} ${s}\u2069` : `\u2067${s} ${c.unit}\u2069`;
}

/** Always KWD: what the customer is actually charged. */
export function kwdBase(value: string | number | null | undefined): string {
  return money(value, 'KW', true);
}

function money(value: string | number | null | undefined, code: string, withUnit: boolean): string {
  const c = countries.find((x) => x.code === code) ?? countries[0];
  const n = Number(value ?? 0) * c.rate;
  if (!withUnit) return n.toLocaleString('en-US', { minimumFractionDigits: c.decimals, maximumFractionDigits: c.decimals });
  return amount(n, c);
}

/** Fils (integer) helpers so cart maths stays exact. */
export const toFils = (v: string | number | null | undefined) => Math.round(Number(v ?? 0) * 1000);
export const fromFils = (f: number) => (f / 1000).toFixed(3);

const tz = 'Asia/Kuwait';
export function dateOnly(v: string | null | undefined): string {
  if (!v) return '—';
  return new Date(v).toLocaleDateString(dateLocale, { timeZone: tz, day: 'numeric', month: 'long', year: 'numeric' });
}
export function dateTime(v: string | null | undefined): string {
  if (!v) return '—';
  return new Date(v).toLocaleString(dateLocale, { timeZone: tz, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'gray';
export const orderStatus: Record<OrderStatus, { label: string; tone: Tone }> = {
  pending_payment: { label: t('بانتظار الدفع'), tone: 'amber' },
  payment_failed: { label: t('لم يكتمل الدفع'), tone: 'red' },
  paid: { label: t('تم الدفع'), tone: 'blue' },
  processing: { label: t('قيد التجهيز'), tone: 'blue' },
  shipped: { label: t('في الطريق إليك'), tone: 'amber' },
  delivered: { label: t('تم التوصيل'), tone: 'green' },
  cancelled: { label: t('ملغي'), tone: 'gray' },
  refunded: { label: t('مسترجع'), tone: 'gray' },
};

export const paymentMethods: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: 'knet', label: 'K-Net', hint: t('ستنتقل إلى صفحة K-Net الآمنة لإتمام الدفع.') },
  { id: 'cc', label: t('بطاقة ائتمان أو مدى'), hint: 'Visa · Mastercard' },
  { id: 'apple-pay', label: 'Apple Pay', hint: t('ادفع بلمسة من جهازك') },
  { id: 'google-pay', label: 'Google Pay', hint: '' },
];
export const paymentLabel = (m: string | null | undefined) =>
  paymentMethods.find((p) => p.id === m)?.label ?? ({ 'samsung-pay': 'Samsung Pay' } as Record<string, string>)[m ?? ''] ?? m ?? '—';

export function addressLine(a: Partial<AddressInput> | null | undefined): string {
  if (!a) return '';
  return [isEn ? governorateEn(a.governorate) : a.governorate, isEn ? areaEn(a.area) : a.area, a.block && t('قطعة {0}', a.block), a.street && t('شارع {0}', a.street), a.avenue && t('جادة {0}', a.avenue), a.house && t('منزل {0}', a.house), a.floor && t('دور {0}', a.floor), a.flat && t('شقة {0}', a.flat)]
    .filter(Boolean)
    .join(t('، '));
}

/** Normalises a Kuwait mobile to 8 digits for display/input. */
export function localPhone(p: string | null | undefined): string {
  return (p ?? '').replace(/^\+965/, '');
}

/** Arabic plural for book counts. */
export function booksCount(n: number): string {
  if (n === 0) return t('لا توجد كتب');
  if (n === 1) return t('كتاب واحد');
  if (n === 2) return t('كتابان');
  if (n <= 10) return t('{0} كتب', n);
  return t('{0} كتاباً', n);
}

/** "قبل 3 أيام" / "3 days ago" using the browser's relative time formatter. */
export function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(dateLocale, { numeric: 'auto' });
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [[60, 'second'], [60, 'minute'], [24, 'hour'], [7, 'day'], [4.35, 'week'], [12, 'month'], [Infinity, 'year']];
  let v = diff;
  for (const [n, unit] of steps) {
    if (Math.abs(v) < n) return rtf.format(-Math.round(v), unit);
    v /= n;
  }
  return '';
}
