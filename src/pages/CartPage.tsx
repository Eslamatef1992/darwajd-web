import { useSettings } from '../lib/queries';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../cart/CartContext';
import { useQuote } from '../cart/useQuote';
import { BookCover, QtyStepper } from '../components/books';
import { FreeShippingProgress } from '../components/Layout';
import { Icon } from '../components/icons';
import { Button, Empty, Input, useTitle } from '../components/ui';
import { fromFils, kwd, toFils } from '../lib/format';
import type { Quote } from '../api/types';
import { t, loc } from '../i18n';

export const couponReason: Record<string, string> = {
  invalid: t('الكوبون غير صحيح'),
  expired: t('انتهت صلاحية الكوبون'),
  not_started: t('الكوبون لم يبدأ بعد'),
  used_up: t('تم استخدام هذا الكوبون بالكامل'),
  min_order: t('قيمة الطلب أقل من الحد الأدنى لهذا الكوبون'),
  login_required: t('هذا الكوبون للعملاء الجدد. سجّل الدخول أو أنشئ حساباً لاستخدامه.'),
  not_new_customer: t('هذا الكوبون لأول طلب فقط'),
  reviewers_only: t('هذا الكوبون لمن وصله بالبريد بعد كتابة رأي'),
  already_used: t('استخدمت هذا الكوبون من قبل'),
};

/** A coupon amount: "5%" or a price. Isolated so the % stays beside its number in Arabic. */
const off = (type: 'percent' | 'fixed' | undefined, v: string) => `\u2068${type === 'fixed' ? kwd(v) : `${Number(v)}%`}\u2069`;

export function CouponBox() {
  const { coupon, setCoupon } = useCart();
  const quote = useQuote();
  const [code, setCode] = useState(coupon);
  const c = quote.data?.coupon;
  if (coupon && c?.valid) {
    return (
      <div>
        <div className="alert alert-success row">
          <span>{t('كوبون')} <b className="num">{c.code}</b> {t('مُطبّق')}{c.tier && <> · {t('خصم {0}', off(c.type, c.tier.value))}</>}</span><span className="spacer" />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setCoupon(''); setCode(''); }}>{t('إزالة')}</button>
        </div>
        {c.next_tier && <div className="small" style={{ color: 'var(--green-dark)', marginTop: 4 }}>{t('أضف {0} لتحصل على خصم {1}', kwd(c.next_tier.remaining), off(c.type, c.next_tier.value))}</div>}
      </div>
    );
  }
  const short = c && !c.valid && c.reason === 'min_order' && c.min_order && quote.data ? toFils(c.min_order) - toFils(quote.data.subtotal) : 0;
  return (
    <form onSubmit={(e) => { e.preventDefault(); setCoupon(code.trim()); }}>
      <div className="row">
        <Input placeholder={t('كود الخصم')} aria-label={t('كود الخصم')} ltr value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <Button type="submit" variant="outline" disabled={!code.trim()} loading={quote.isFetching && !!coupon && coupon === code}>{t('تطبيق')}</Button>
      </div>
      {coupon && c && !c.valid && (
        <div className="small" style={{ color: 'var(--red-dark)', marginTop: 4 }}>
          {short > 0 ? t('أضف {0} لاستخدام هذا الكوبون', kwd(fromFils(short))) : couponReason[c.reason ?? 'invalid'] ?? couponReason.invalid}
          {c.reason === 'login_required' && <> <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} style={{ textDecoration: 'underline' }}>{t('تسجيل الدخول')}</Link> · <Link to={`/register?next=${encodeURIComponent(location.pathname)}`} style={{ textDecoration: 'underline' }}>{t('إنشاء حساب')}</Link></>}
          {c.tiers && c.tiers.length > 0 && <div className="muted">{c.tiers.map((x) => t('خصم {0} عند {1}', off(c.type, x.value), kwd(x.min_order))).join(' · ')}</div>}
        </div>
      )}
    </form>
  );
}

export function Totals({ q, byArea }: { q: Quote; byArea?: boolean }) {
  // With fees per area and no area chosen yet, the fee is unknown: leave it out of the total instead of guessing.
  const pending = byArea && toFils(q.delivery_fee) > 0;
  const total = pending ? (toFils(q.total) - toFils(q.delivery_fee)) / 1000 : q.total;
  return (
    <>
      <div className="line"><span>{t('المجموع الفرعي')}</span><span className="num">{kwd(q.subtotal)}</span></div>
      {toFils(q.discount) > 0 && <div className="line" style={{ color: 'var(--green-dark)' }}><span>{t('الخصم')}</span><span className="num">−{kwd(q.discount)}</span></div>}
      <div className="line"><span>{t('التوصيل')}</span>{pending ? <span className="small muted">{t('يُحدد حسب المنطقة')}</span> : <span className="num">{toFils(q.delivery_fee) === 0 ? t('مجاني') : kwd(q.delivery_fee)}</span>}</div>
      <div className="line total"><span>{pending ? t('الإجمالي قبل التوصيل') : t('الإجمالي')}</span><span className="num">{kwd(total)}</span></div>
    </>
  );
}

export function CartPage() {
  useTitle(t('السلة'));
  const { lines, setQty, remove } = useCart();
  const quote = useQuote();
  const settings = useSettings().data;
  const navigate = useNavigate();
  const q = quote.data;
  if (lines.length === 0) {
    return <div className="container page"><Empty title={t('سلة المشتريات فارغة')}><p>{t('الرفوف مليئة بكتب تنتظرك. ابدأ بالأكثر مبيعًا أو تصفّح الأقسام.')}</p><div className="empty-actions"><Link to="/books" className="btn btn-primary">{t('تصفّح الرفوف')}</Link><Link to="/bestsellers" className="btn btn-outline">{t('الأكثر مبيعاً')}</Link></div></Empty></div>;
  }
  return (
    <div className="container page">
      <div className="page-title"><h1>{t('سلة التسوق')}</h1></div>
      <div className="two-col">
        <div className="card card-pad" style={{ paddingBlock: 0 }}>
          {lines.map((l) => {
            const ql = q?.lines.find((x) => x.book_id === l.book_id);
            const short = q?.unavailable.find((u) => u.book_id === l.book_id);
            return (
              <div className="cart-item" key={l.book_id} style={{ gridTemplateColumns: '84px 1fr auto' }}>
                <Link to={`/books/${l.slug}`}><BookCover src={l.cover_url} title={l.title} shelf={l.shelf_color} /></Link>
                <div>
                  <Link to={`/books/${l.slug}`} className="t">{loc(l.title, l.title_en)}</Link>
                  {l.author_name && <div className="small muted">{loc(l.author_name, l.author_name_en)}</div>}
                  <div className="small num" style={{ margin: '4px 0 8px' }}>{kwd(ql?.unit_price ?? l.price)}</div>
                  <div className="row">
                    <QtyStepper value={l.quantity} max={Math.max(1, Math.min(20, ql?.stock ?? 20))} onChange={(n) => setQty(l.book_id, n)} />
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(l.book_id)}><Icon name="trash" size={16} /> {t('حذف')}</button>
                  </div>
                  {short && (
                    <div className="alert alert-warn small" style={{ marginTop: 8 }}>
                      {short.reason === 'not_found' ? t('هذا الكتاب لم يعد متاحاً') : short.available > 0 ? t('المتوفر {0} نسخ فقط', short.available) : t('نفدت الكمية')}
                      {short.available > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQty(l.book_id, short.available)}>{t('عدّل الكمية')}</button>}
                    </div>
                  )}
                </div>
                <b className="num">{kwd(ql?.line_total ?? fromFils(toFils(l.price) * l.quantity))}</b>
              </div>
            );
          })}
        </div>
        <aside className="card card-pad summary stack">
          <h3>{t('ملخص الطلب')}</h3>
          {q && <FreeShippingProgress subtotal={fromFils(toFils(q.subtotal) - toFils(q.discount))} threshold={q.free_shipping_threshold} />}
          <CouponBox />
          {q ? <div><Totals q={q} byArea={settings?.delivery_by_area} /></div> : <div className="skeleton" style={{ height: 120 }} />}
          {q && q.unavailable.length > 0 && <div className="alert alert-warn small">{t('عدّل الكميات المظللة لإتمام الطلب.')}</div>}
          <Button size="lg" block disabled={!q || q.unavailable.length > 0} onClick={() => navigate('/checkout')}>{t('إتمام الطلب')}</Button>
          <Link to="/" className="btn btn-ghost btn-block">{t('متابعة التسوق')}</Link>
        </aside>
      </div>
    </div>
  );
}
