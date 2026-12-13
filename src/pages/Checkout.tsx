import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ApiError, api } from '../api/client';
import type { Address, AddressInput, PaymentMethod } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { orderTokens } from '../cart/cart';
import { useCart } from '../cart/CartContext';
import { useQuote } from '../cart/useQuote';
import { AddressFields, cleanAddress, emptyAddress } from '../components/AddressForm';
import { BookCover } from '../components/books';
import { Icon } from '../components/icons';
import { Button, Field, Input, Textarea, useTitle } from '../components/ui';
import { addressLine, kwd, kwdBase, localPhone, paymentMethods } from '../lib/format';
import { country, isKuwait } from '../lib/region';
import { isEn, t } from '../i18n';
import { CouponBox, Totals } from './CartPage';

export function PaymentOptions({ value, onChange }: { value: PaymentMethod; onChange: (m: PaymentMethod) => void }) {
  return (
    <div className="options" role="radiogroup" aria-label={t('طريقة الدفع')}>
      {paymentMethods.map((p) => (
        <label key={p.id} className={`option ${value === p.id ? 'selected' : ''}`}>
          <input type="radio" name="payment" value={p.id} checked={value === p.id} onChange={() => onChange(p.id)} />
          <span><b>{p.label}</b><div className="small muted">{p.hint}</div></span>
        </label>
      ))}
    </div>
  );
}

export function Checkout() {
  useTitle(t('إتمام الطلب'));
  const { lines, coupon, clear } = useCart();
  const { customer } = useAuth();
  const quote = useQuote();
  const addresses = useQuery({ queryKey: ['account', 'addresses'], queryFn: () => api<Address[]>('/account/addresses'), enabled: !!customer });

  const [contact, setContact] = useState({ name: '', email: '', phone: '' });
  const [addressId, setAddressId] = useState<number | 'new' | null>(null);
  const [address, setAddress] = useState<AddressInput>(emptyAddress);
  const [saveAddress, setSaveAddress] = useState(true);
  const [method, setMethod] = useState<PaymentMethod>('knet');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (customer) setContact((c) => ({ name: c.name || customer.name || '', email: c.email || customer.email, phone: c.phone || localPhone(customer.phone) }));
  }, [customer]);
  useEffect(() => {
    if (addresses.data && addressId === null) setAddressId(addresses.data.find((a) => a.is_default)?.id ?? addresses.data[0]?.id ?? 'new');
  }, [addresses.data, addressId]);

  const usingSaved = customer && typeof addressId === 'number';
  const place = useMutation({
    mutationFn: () =>
      api<{ order_number: string; access_token: string; payment_url: string }>('/checkout', {
        body: {
          items: lines.map((l) => ({ book_id: l.book_id, quantity: l.quantity })),
          coupon_code: coupon || null,
          customer: contact,
          ...(usingSaved ? { address_id: addressId } : { address: cleanAddress(address), save_address: !!customer && saveAddress }),
          payment_method: method,
          notes: notes || null,
        },
      }),
    onSuccess: (r) => {
      orderTokens.set(r.order_number, r.access_token);
      clear();
      window.location.assign(r.payment_url);
    },
  });

  if (lines.length === 0 && !place.isPending && !place.isSuccess) return <Navigate to="/cart" replace />;
  const q = quote.data;
  const errs = place.error instanceof ApiError ? place.error.fieldErrors() : {};
  const setC = (k: keyof typeof contact) => (e: React.ChangeEvent<HTMLInputElement>) => setContact({ ...contact, [k]: e.target.value });

  return (
    <div className="container page">
      <div className="page-title"><h1>{t('إتمام الطلب')}</h1></div>
      {!customer && (
        <div className="alert alert-info row wrap" style={{ marginBottom: 24 }}>
          <span>{t('لديك حساب؟ سجّل الدخول لاستخدام عناوينك المحفوظة ومتابعة طلباتك.')}</span><span className="spacer" />
          <Link to="/login?next=/checkout" className="btn btn-outline btn-sm">{t('تسجيل الدخول')}</Link>
        </div>
      )}
      <form className="two-col" onSubmit={(e) => { e.preventDefault(); place.mutate(); }}>
        <div>
          <section className="card card-pad checkout-step">
            <h3><span className="n">{t('١')}</span> {t('بيانات التواصل')}</h3>
            <div className="stack">
              <Field label={t('الاسم الكامل')} error={errs['customer.name']} htmlFor="c-name"><Input id="c-name" required autoComplete="name" value={contact.name} onChange={setC('name')} invalid={!!errs['customer.name']} /></Field>
              <div className="grid-2">
                <Field label={t('رقم الجوال')} hint={t('8 أرقام، مثال 99123456')} error={errs['customer.phone']} htmlFor="c-phone">
                  <Input id="c-phone" required ltr type="tel" inputMode="tel" autoComplete="tel-national" placeholder="+965" value={contact.phone} onChange={setC('phone')} invalid={!!errs['customer.phone']} />
                </Field>
                <Field label={t('البريد الإلكتروني')} hint={t('نرسل إليه تأكيد الطلب')} error={errs['customer.email']} htmlFor="c-email">
                  <Input id="c-email" required ltr type="email" autoComplete="email" value={contact.email} onChange={setC('email')} invalid={!!errs['customer.email']} />
                </Field>
              </div>
            </div>
          </section>

          <section className="card card-pad checkout-step">
            <h3><span className="n">{t('٢')}</span> {t('عنوان التوصيل')}</h3>
            {customer && (addresses.data?.length ?? 0) > 0 && (
              <div className="options" style={{ marginBottom: 16 }}>
                {addresses.data!.map((a) => (
                  <label key={a.id} className={`option ${addressId === a.id ? 'selected' : ''}`}>
                    <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} />
                    <span><b>{a.label || t('عنوان')}</b><div className="small muted">{addressLine(a)}</div></span>
                  </label>
                ))}
                <label className={`option ${addressId === 'new' ? 'selected' : ''}`}>
                  <input type="radio" name="address" checked={addressId === 'new'} onChange={() => setAddressId('new')} />
                  <span><b>{t('عنوان جديد')}</b></span>
                </label>
              </div>
            )}
            {!usingSaved && (
              <>
                <AddressFields value={address} onChange={setAddress} errors={errs} prefix="address." />
                {customer && <label className="check" style={{ marginTop: 12 }}><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /> {t('احفظ هذا العنوان في حسابي')}</label>}
              </>
            )}
            <p className="small muted" style={{ marginTop: 12 }}><Icon name="truck" size={16} /> {t('التوصيل داخل الكويت خلال ١-٢ يوم عمل.')}</p>
          </section>

          <section className="card card-pad checkout-step">
            <h3><span className="n">{t('٣')}</span> {t('طريقة الدفع')}</h3>
            <PaymentOptions value={method} onChange={setMethod} />
            <p className="small muted" style={{ marginTop: 12 }}>{t('ستنتقل إلى صفحة الدفع الآمنة لإتمام العملية ثم تعود إلى دار وجد.')}</p>
            <Field label={t('ملاحظات على الطلب (اختياري)')} htmlFor="notes"><Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} style={{ minHeight: 80 }} /></Field>
          </section>
        </div>

        <aside className="card card-pad summary stack">
          <h3>{t('طلبك (')}{lines.reduce((n, l) => n + l.quantity, 0)})</h3>
          <div style={{ maxHeight: 260, overflow: 'auto' }}>
            {(q?.lines ?? []).map((l) => (
              <div key={l.book_id} className="row" style={{ padding: '6px 0', alignItems: 'start' }}>
                <BookCover src={l.cover_url} title={l.title} className="mini-cover" />
                <div style={{ flex: 1 }}><div style={{ fontWeight: 500 }}>{l.title}</div><div className="small muted num">{l.quantity} × {kwd(l.unit_price)}</div></div>
                <span className="num small">{kwd(l.line_total)}</span>
              </div>
            ))}
          </div>
          <CouponBox />
          {q && <div><Totals q={q} /></div>}
          {q && q.unavailable.length > 0 && <div className="alert alert-warn small">{t('تغيرت الكميات المتوفرة لبعض الكتب.')} <Link to="/cart">{t('راجع السلة')}</Link></div>}
          {place.error && !Object.keys(errs).length && (
            <div className="alert alert-error small">
              {place.error.message}
              {(place.error as ApiError).code === 'cart_changed' && <> <Link to="/cart">{t('راجع السلة')}</Link></>}
            </div>
          )}
          <Button type="submit" size="lg" block loading={place.isPending} disabled={!q || q.unavailable.length > 0 || (q.coupon !== null && !q.coupon.valid)}>
            {place.isPending ? t('جارٍ تحويلك للدفع…') : <>{t('ادفع')} {q ? <span className="num">{kwdBase(q.total)}</span> : ''}</>}
          </Button>
          {!isKuwait && <div className="alert alert-info small">{t('الأسعار معروضة بعملة')} {isEn ? country.nameEn : country.name} {t('للتوضيح، ويتم الدفع بالدينار الكويتي. التوصيل حالياً داخل الكويت.')}</div>}
          <div className="secure"><Icon name="lock" size={16} /> {t('دفع آمن عبر UPayments')}</div>
          <p className="small muted" style={{ textAlign: 'center', margin: 0 }}>{t('بإتمام الطلب أنت توافق على')} <Link to="/pages/terms">{t('الشروط والأحكام')}</Link>.</p>
        </aside>
      </form>
    </div>
  );
}
