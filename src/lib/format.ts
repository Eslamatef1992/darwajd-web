import type { AddressInput, OrderStatus, PaymentMethod } from '../api/types';

/** KWD with 3 decimals, shown as "د.ك 2.900" (isolated so it reads the same in any text direction). Values arrive from the API as strings. */
export function kwd(value: string | number | null | undefined, withUnit = true): string {
  const n = Number(value ?? 0);
  const s = n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  return withUnit ? `\u2067${s} د.ك\u2069` : s;
}

/** Fils (integer) helpers so cart maths stays exact. */
export const toFils = (v: string | number | null | undefined) => Math.round(Number(v ?? 0) * 1000);
export const fromFils = (f: number) => (f / 1000).toFixed(3);

const tz = 'Asia/Kuwait';
export function dateOnly(v: string | null | undefined): string {
  if (!v) return '—';
  return new Date(v).toLocaleDateString('ar-KW-u-nu-latn', { timeZone: tz, day: 'numeric', month: 'long', year: 'numeric' });
}
export function dateTime(v: string | null | undefined): string {
  if (!v) return '—';
  return new Date(v).toLocaleString('ar-KW-u-nu-latn', { timeZone: tz, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'gray';
export const orderStatus: Record<OrderStatus, { label: string; tone: Tone }> = {
  pending_payment: { label: 'بانتظار الدفع', tone: 'amber' },
  payment_failed: { label: 'لم يكتمل الدفع', tone: 'red' },
  paid: { label: 'تم الدفع', tone: 'blue' },
  processing: { label: 'قيد التجهيز', tone: 'blue' },
  shipped: { label: 'في الطريق إليك', tone: 'amber' },
  delivered: { label: 'تم التوصيل', tone: 'green' },
  cancelled: { label: 'ملغي', tone: 'gray' },
  refunded: { label: 'مسترجع', tone: 'gray' },
};

export const paymentMethods: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: 'knet', label: 'كي نت', hint: 'بطاقات البنوك الكويتية' },
  { id: 'cc', label: 'فيزا / ماستركارد', hint: 'بطاقات الائتمان' },
  { id: 'apple-pay', label: 'Apple Pay', hint: 'من أجهزة آبل' },
  { id: 'google-pay', label: 'Google Pay', hint: 'من أجهزة أندرويد' },
];
export const paymentLabel = (m: string | null | undefined) =>
  paymentMethods.find((p) => p.id === m)?.label ?? ({ 'samsung-pay': 'Samsung Pay' } as Record<string, string>)[m ?? ''] ?? m ?? '—';

export function addressLine(a: Partial<AddressInput> | null | undefined): string {
  if (!a) return '';
  return [a.governorate, a.area, a.block && `قطعة ${a.block}`, a.street && `شارع ${a.street}`, a.avenue && `جادة ${a.avenue}`, a.house && `منزل ${a.house}`, a.floor && `دور ${a.floor}`, a.flat && `شقة ${a.flat}`]
    .filter(Boolean)
    .join('، ');
}

/** Normalises a Kuwait mobile to 8 digits for display/input. */
export function localPhone(p: string | null | undefined): string {
  return (p ?? '').replace(/^\+965/, '');
}

/** Arabic plural for book counts. */
export function booksCount(n: number): string {
  if (n === 0) return 'لا توجد كتب';
  if (n === 1) return 'كتاب واحد';
  if (n === 2) return 'كتابان';
  if (n <= 10) return `${n} كتب`;
  return `${n} كتاباً`;
}
