import { useSettings } from '../lib/queries';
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
import { addressLine, kwd, kwdBase, localPhone, paymentMethods, toFils } from '../lib/format';
import { country, isKuwait } from '../lib/region';
import { isEn, t } from '../i18n';
import { CouponBox, Totals } from './CartPage';

const payIcons: Record<string, string[]> = {
  knet: ['knet'],
  cc: ['visa', 'mastercard'],
  'apple-pay': ['apple-pay'],
  'google-pay': ['google-pay'],
};

export function PayIcon({ name }: { name: string }) {
  const alt: Record<string, string> = { knet: 'K-Net', visa: 'Visa', mastercard: 'Mastercard', 'apple-pay': 'Apple Pay', 'google-pay': 'Google Pay' };
  return <img className="pay-icon" src={`/img/pay/${name}.png`} alt={alt[name]} width={38} height={24} />;
}

/** The brands Tap accepts here, shown under the pay button. */
export function PayIconsRow() {
  return <div className="pay-icons" dir="ltr">{['knet', 'visa', 'mastercard', 'apple-pay', 'google-pay'].map((n) => <PayIcon key={n} name={n} />)}</div>;
}

export function PaymentOptions({ value, onChange }: { value: PaymentMethod; onChange: (m: PaymentMethod) => void }) {
  return (
    <div className="pay-options" role="radiogroup" aria-label={t('طريقة الدفع')}>
      {paymentMethods.map((p) => (
        <label key={p.id} className={`pay-option ${value === p.id ? 'selected' : ''}`}>
          <input type="radio" name="payment" value={p.id} checked={value === p.id} onChange={() => onChange(p.id)} />
          <span className="icons">{payIcons[p.id].map((n) => <PayIcon key={n} name={n} />)}</span>
          <span className="tx"><b>{p.label}</b>{p.hint && <small>{p.hint}</small>}</span>
        </label>
      ))}
    </div>
  );
}

function StepHead({ n, title, done, onEdit }: { n: number; title: string; done: boolean; onEdit?: () => void }) {
  return (
    <header className="step-head">
      <span className={`n ${done ? 'done' : ''}`}>{done ? <Icon name="check" size={16} /> : <span className="num">{n}</span>}</span>
      <h2>{title}</h2>
      {done && onEdit && <button type="button" className="link-btn" onClick={onEdit}>{t('تغيير')}</button>}
    </header>
  );
}

export function Checkout() {
  useTitle(t('إتمام الطلب'));
  const { lines, coupon, clear } = useCart();
  const { customer } = useAuth();
  const addresses = useQuery({ queryKey: ['account', 'addresses'], queryFn: () => api<Address[]>('/account/addresses'), enabled: !!customer });

  const [contact, setContact] = useState({ name: '', email: '', phone: '' });
  const [addressId, setAddressId] = useState<number | 'new' | null>(null);
  const [address, setAddress] = useState<AddressInput>(emptyAddress);
  const [saveAddress, setSaveAddress] = useState(true);
  const [method, setMethod] = useState<PaymentMethod>('knet');
  const [notes, setNotes] = useState('');
  const [step, setStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    if (customer) setContact((c) => ({ name: c.name || customer.name || '', email: c.email || customer.email, phone: c.phone || localPhone(customer.phone) }));
  }, [customer]);
  useEffect(() => {
    if (addresses.data && addressId === null) setAddressId(addresses.data.find((a) => a.is_default)?.id ?? addresses.data[0]?.id ?? 'new');
  }, [addresses.data, addressId]);

  const usingSaved = customer && typeof addressId === 'number';
  const quoteAddress = usingSaved ? addresses.data?.find((a) => a.id === addressId) : address;
  const quote = useQuote(true, quoteAddress);
  const byArea = !!useSettings().data?.delivery_by_area && !quoteAddress?.area;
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

  const fieldStep = Object.keys(errs).some((k) => k.startsWith('customer.') || k.startsWith('address')) ? 1 : null;
  const current = fieldStep ?? step;
  const savedAddress = usingSaved ? addresses.data?.find((a) => a.id === addressId) : undefined;
  const shownAddress = savedAddress ?? (address as Partial<Address>);
  const count = lines.reduce((n, l) => n + l.quantity, 0);

  return (
    <div className="container checkout">
      <div className="checkout-title">
        <h1>{t('إتمام الطلب')}</h1>
        <p>{t('ثلاث خطوات قصيرة، ويصلك طلبك خلال يومين.')}</p>
      </div>
      <div className="checkout-grid">
        <div className="steps">
          {/* 1. Contact and delivery address */}
          <section className={`step ${current === 1 ? 'open' : 'done'}`}>
            <StepHead n={1} title={t('عنوان التوصيل')} done={current !== 1} onEdit={() => setStep(1)} />
            {current !== 1 ? (
              <div className="step-sum with-flag">
                <span className="flag-kw" aria-hidden="true" />
                <div>
                  <b>{savedAddress?.label || t('العنوان')} · {contact.name}</b>
                  <small>{t('الكويت')}، {addressLine(shownAddress)}{contact.phone ? <> · <span dir="ltr">+965 {contact.phone}</span></> : null}</small>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); place.reset(); setStep(2); }}>
                {!customer && (
                  <div className="alert alert-info row wrap" style={{ marginBottom: 20 }}>
                    <span>{t('لديك حساب؟ سجّل الدخول لاستخدام عناوينك المحفوظة ومتابعة طلباتك.')}</span><span className="spacer" />
                    <Link to="/login?next=/checkout" className="btn btn-outline btn-sm">{t('تسجيل الدخول')}</Link>
                  </div>
                )}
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
                <div style={{ marginTop: 20 }}>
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
                </div>
                <Button type="submit" size="lg" style={{ marginTop: 20 }}>{t('متابعة')}</Button>
              </form>
            )}
          </section>

          {/* 2. Delivery */}
          <section className={`step ${current === 2 ? 'open' : current > 2 ? 'done' : 'todo'}`}>
            <StepHead n={2} title={t('التوصيل')} done={current > 2} onEdit={() => setStep(2)} />
            {current > 2 && <div className="step-sum"><small>{t('توصيل عادي')} · <span className="num">{q ? (toFils(q.delivery_fee) ? kwd(q.delivery_fee) : t('مجاني')) : ''}</span></small></div>}
            {current === 2 && (
              <form onSubmit={(e) => { e.preventDefault(); setStep(3); }}>
                <div className="pay-options">
                  <label className="pay-option selected">
                    <input type="radio" name="delivery" checked readOnly />
                    <span className="icons"><Icon name="truck" size={22} /></span>
                    <span className="tx"><b>{t('توصيل عادي')} · <span className="num">{q ? (toFils(q.delivery_fee) ? kwd(q.delivery_fee) : t('مجاني')) : ''}</span></b><small>{t('التوصيل داخل الكويت خلال ١-٢ يوم عمل.')}</small></span>
                  </label>
                </div>
                <Field label={t('ملاحظات على الطلب (اختياري)')} htmlFor="notes"><Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} style={{ minHeight: 80 }} /></Field>
                <Button type="submit" size="lg">{t('متابعة إلى الدفع')}</Button>
              </form>
            )}
          </section>

          {/* 3. Payment */}
          <section className={`step ${current === 3 ? 'open' : 'todo'}`}>
            <StepHead n={3} title={t('طريقة الدفع')} done={false} />
            {current === 3 && (
              <form id="pay-form" onSubmit={(e) => { e.preventDefault(); place.mutate(); }}>
                <PaymentOptions value={method} onChange={setMethod} />
              </form>
            )}
          </section>
        </div>

        <aside className="order-summary">
          <header><h3>{t('ملخص الطلب · {0}', count === 1 ? t('كتاب واحد') : count === 2 ? t('كتابان') : t('{0} كتب', count))}</h3><Link to="/cart" className="link-btn">{t('تعديل')}</Link></header>
          <div className="sum-lines">
            {(q?.lines ?? []).map((l) => (
              <div key={l.book_id} className="sum-line">
                <BookCover src={l.cover_url} title={l.title} className="mini-cover" />
                <div className="tx"><b>{l.title}</b><small>{l.author_name ? `${l.author_name} · ` : ''}{t('الكمية {0}', l.quantity)}</small></div>
                <span className="num">{kwd(l.line_total)}</span>
              </div>
            ))}
          </div>
          <CouponBox />
          {q && <div className="sum-totals"><Totals q={q} byArea={byArea} /></div>}
          {q && q.unavailable.length > 0 && <div className="alert alert-warn small">{t('تغيرت الكميات المتوفرة لبعض الكتب.')} <Link to="/cart">{t('راجع السلة')}</Link></div>}
          {place.error && !Object.keys(errs).length && (
            <div className="alert alert-error small">
              {place.error.message}
              {(place.error as ApiError).code === 'cart_changed' && <> <Link to="/cart">{t('راجع السلة')}</Link></>}
            </div>
          )}
          <Button type="submit" form="pay-form" size="lg" block loading={place.isPending}
            disabled={current !== 3 || !q || q.unavailable.length > 0 || (q.coupon !== null && !q.coupon.valid)}>
            {place.isPending ? t('جارٍ تحويلك للدفع…') : <><Icon name="lock" size={18} /> {t('ادفع')} {q ? <span className="num">{kwdBase(q.total)}</span> : ''}</>}
          </Button>
          <PayIconsRow />
          {!isKuwait && <div className="alert alert-info small">{t('الأسعار معروضة بعملة')} {isEn ? country.nameEn : country.name} {t('للتوضيح، ويتم الدفع بالدينار الكويتي. التوصيل حالياً داخل الكويت.')}</div>}
          <p className="terms">{t('بالضغط على «ادفع» توافق على')} <Link to="/pages/terms">{t('الشروط وسياسة الإرجاع')}</Link>.</p>
        </aside>
      </div>
    </div>
  );
}
