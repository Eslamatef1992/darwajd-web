const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
import { lang, t } from '../i18n';
const TOKEN_KEY = 'darwajd.customer';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
  /** Field errors from the API's validation_error response, keyed by field path. */
  fieldErrors(): Record<string, string> {
    if (this.code !== 'validation_error' || !Array.isArray(this.details)) return {};
    return Object.fromEntries((this.details as { path: string; message: string }[]).map((d) => [d.path, fieldText(d.message)]));
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

type Query = Record<string, string | number | boolean | undefined | null>;

export function qs(params: Query = {}): string {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '' && v !== false) s.set(k, String(v));
  const out = s.toString();
  return out ? `?${out}` : '';
}

/** Calls the store API (`/api/store/...`). */
export async function api<T>(path: string, opts: { method?: string; body?: unknown; query?: Query } = {}): Promise<T> {
  const token = tokenStore.get();
  const method = opts.method ?? (opts.body ? 'POST' : 'GET');
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/store${path}${qs(opts.query)}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        // Site language, so emails (sign-up, orders, payments) come in the customer's language first.
        // Sent only on writes: those are preflighted already, so plain GETs stay fast.
        ...(method !== 'GET' ? { 'X-Lang': lang } : {}),
        ...(opts.body && !(opts.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      },
      body: opts.body instanceof FormData ? opts.body : opts.body ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network_error', t('تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت.'));
  }
  if (res.status === 401 && token) onUnauthorized?.();
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = body?.error ?? {};
    throw new ApiError(res.status, e.code ?? 'http_error', errorText[e.code] ?? (res.status >= 500 ? t('حدث خطأ في الخادم، حاول مرة أخرى') : e.message ?? t('حدث خطأ غير متوقع')), e.details);
  }
  return body as T;
}

/** Arabic messages for the API error codes customers can see. */
const errorText: Record<string, string> = {
  invalid_file_type: t('أرفق ملف Word فقط (.doc أو .docx)'),
  invalid_credentials: t('البريد الإلكتروني أو كلمة المرور غير صحيحة'),
  unauthenticated: t('الرجاء تسجيل الدخول'),
  validation_error: t('تحقق من الحقول المظللة'),
  insufficient_stock: t('الكمية المتوفرة لا تكفي'),
  cart_changed: t('تغيرت الكميات المتوفرة لبعض الكتب في سلتك'),
  empty_cart: t('سلتك فارغة'),
  invalid_coupon: t('لا يمكن استخدام هذا الكوبون'),
  email_taken: t('يوجد حساب بهذا البريد الإلكتروني. سجّل الدخول بدلاً من ذلك'),
  invalid_token: t('رابط إعادة التعيين غير صالح أو انتهت صلاحيته'),
  not_cancellable: t('لا يمكن إلغاء هذا الطلب من هنا، تواصل معنا'),
  not_payable: t('هذا الطلب لا ينتظر الدفع'),
  payment_start_failed: t('تعذر بدء عملية الدفع، حاول مرة أخرى'),
  payment_gateway_error: t('تعذر بدء عملية الدفع، حاول مرة أخرى'),
  payments_not_configured: t('الدفع الإلكتروني غير متاح حالياً'),
  login_required: t('سجّل الدخول لاستخدام عنوان محفوظ'),
  not_found: t('غير موجود'),
  network_error: t('تعذر الاتصال بالخادم'),
};

/** Field messages come from the API in English; show the common ones in Arabic. */
function fieldText(m: string): string {
  if (/kuwait mobile/i.test(m)) return t('أدخل رقم هاتف كويتي من 8 أرقام');
  if (/email/i.test(m)) return t('أدخل بريداً إلكترونياً صحيحاً');
  if (/at least 8|>=8/i.test(m)) return t('كلمة المرور 8 أحرف على الأقل');
  if (/required|expected string/i.test(m)) return t('هذا الحقل مطلوب');
  if (/too small|>=1|>=2|at least/i.test(m)) return t('هذا الحقل مطلوب');
  return m;
}

export interface Page<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
}
