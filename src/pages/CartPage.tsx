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

export const couponReason: Record<string, string> = {
  invalid: 'الكوبون غير صحيح',
  expired: 'انتهت صلاحية الكوبون',
  not_started: 'الكوبون لم يبدأ بعد',
  used_up: 'تم استخدام هذا الكوبون بالكامل',
  min_order: 'قيمة الطلب أقل من الحد الأدنى لهذا الكوبون',
};

export function CouponBox() {
  const { coupon, setCoupon } = useCart();
  const quote = useQuote();
  const [code, setCode] = useState(coupon);
  const c = quote.data?.coupon;
  if (coupon && c?.valid) {
    return (
      <div className="alert alert-success row">
        <span>كوبون <b className="num">{c.code}</b> مُطبّق</span><span className="spacer" />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setCoupon(''); setCode(''); }}>إزالة</button>
      </div>
    );
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); setCoupon(code.trim()); }}>
      <div className="row">
        <Input placeholder="كود الخصم" aria-label="كود الخصم" ltr value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <Button type="submit" variant="outline" disabled={!code.trim()} loading={quote.isFetching && !!coupon && coupon === code}>تطبيق</Button>
      </div>
      {coupon && c && !c.valid && <div className="small" style={{ color: 'var(--red-dark)', marginTop: 4 }}>{couponReason[c.reason ?? 'invalid'] ?? couponReason.invalid}</div>}
    </form>
  );
}

export function Totals({ q }: { q: Quote }) {
  return (
    <>
      <div className="line"><span>المجموع الفرعي</span><span className="num">{kwd(q.subtotal)}</span></div>
      {toFils(q.discount) > 0 && <div className="line" style={{ color: 'var(--green-dark)' }}><span>الخصم</span><span className="num">−{kwd(q.discount)}</span></div>}
      <div className="line"><span>التوصيل</span><span className="num">{toFils(q.delivery_fee) === 0 ? 'مجاني' : kwd(q.delivery_fee)}</span></div>
      <div className="line total"><span>الإجمالي</span><span className="num">{kwd(q.total)}</span></div>
    </>
  );
}

export function CartPage() {
  useTitle('السلة');
  const { lines, setQty, remove } = useCart();
  const quote = useQuote();
  const navigate = useNavigate();
  const q = quote.data;
  if (lines.length === 0) {
    return <div className="container page"><Empty art="🛒" title="سلتك فارغة"><p>لم تضف أي كتاب بعد.</p><Link to="/" className="btn btn-primary">تصفح الكتب</Link></Empty></div>;
  }
  return (
    <div className="container page">
      <div className="page-title"><h1>سلة التسوق</h1></div>
      <div className="two-col">
        <div className="card card-pad" style={{ paddingBlock: 0 }}>
          {lines.map((l) => {
            const ql = q?.lines.find((x) => x.book_id === l.book_id);
            const short = q?.unavailable.find((u) => u.book_id === l.book_id);
            return (
              <div className="cart-item" key={l.book_id} style={{ gridTemplateColumns: '84px 1fr auto' }}>
                <Link to={`/books/${l.slug}`}><BookCover src={l.cover_url} title={l.title} shelf={l.shelf_color} /></Link>
                <div>
                  <Link to={`/books/${l.slug}`} className="t">{l.title}</Link>
                  {l.author_name && <div className="small muted">{l.author_name}</div>}
                  <div className="small num" style={{ margin: '4px 0 8px' }}>{kwd(ql?.unit_price ?? l.price)}</div>
                  <div className="row">
                    <QtyStepper value={l.quantity} max={Math.max(1, Math.min(20, ql?.stock ?? 20))} onChange={(n) => setQty(l.book_id, n)} />
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(l.book_id)}><Icon name="trash" size={16} /> حذف</button>
                  </div>
                  {short && (
                    <div className="alert alert-warn small" style={{ marginTop: 8 }}>
                      {short.reason === 'not_found' ? 'هذا الكتاب لم يعد متاحاً' : short.available > 0 ? `المتوفر ${short.available} نسخ فقط` : 'نفدت الكمية'}
                      {short.available > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQty(l.book_id, short.available)}>عدّل الكمية</button>}
                    </div>
                  )}
                </div>
                <b className="num">{kwd(ql?.line_total ?? fromFils(toFils(l.price) * l.quantity))}</b>
              </div>
            );
          })}
        </div>
        <aside className="card card-pad summary stack">
          <h3>ملخص الطلب</h3>
          {q && <FreeShippingProgress subtotal={fromFils(toFils(q.subtotal) - toFils(q.discount))} threshold={q.free_shipping_threshold} />}
          <CouponBox />
          {q ? <div><Totals q={q} /></div> : <div className="skeleton" style={{ height: 120 }} />}
          {q && q.unavailable.length > 0 && <div className="alert alert-warn small">عدّل الكميات المظللة لإتمام الطلب.</div>}
          <Button size="lg" block disabled={!q || q.unavailable.length > 0} onClick={() => navigate('/checkout')}>إتمام الطلب</Button>
          <Link to="/" className="btn btn-ghost btn-block">متابعة التسوق</Link>
        </aside>
      </div>
    </div>
  );
}
