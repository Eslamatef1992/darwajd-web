import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { Order } from '../../api/types';
import { LogoMark } from '../../components/icons';
import { Icon } from '../../components/icons';
import { Badge, Button, ErrorState, Modal, Spinner, useTitle, useToast } from '../../components/ui';
import { addressLine, dateOnly, dateTime, kwd, orderStatus, paymentLabel, toFils } from '../../lib/format';
import { t } from '../../i18n';

const steps = [
  { id: 'paid', label: t('تم الدفع') },
  { id: 'processing', label: t('قيد التجهيز') },
  { id: 'shipped', label: t('في الطريق') },
  { id: 'delivered', label: t('تم التوصيل') },
];

function Timeline({ order }: { order: Order }) {
  if (['cancelled', 'refunded', 'pending_payment', 'payment_failed'].includes(order.status)) return null;
  const reached = steps.findIndex((s) => s.id === order.status);
  return (
    <div className="timeline" aria-label={t('حالة الطلب')}>
      {steps.map((s, i) => {
        const at = order.timeline.find((t) => t.to_status === s.id)?.created_at;
        return (
          <div key={s.id} className={`step ${i <= reached ? 'done' : ''}`}>
            <div>{s.label}</div>
            {at && <div className="num">{dateOnly(at)}</div>}
          </div>
        );
      })}
    </div>
  );
}

/** Invoice styled as a book: used on the order page and on the payment success page. */
export function Invoice({ order: o }: { order: Order }) {
  return (
    <div className="invoice">
      <div className="invoice-head">
        <div className="row" style={{ color: 'var(--blue-600)' }}>
          <span style={{ width: 44, height: 44, display: 'block' }}><LogoMark tone="ink" /></span>
          <div><b style={{ fontFamily: 'var(--font-display)', fontSize: 28 }}>{t('دار وجد')}</b><div className="small muted">{t('فاتورة')}</div></div>
        </div>
        <div style={{ textAlign: 'left' }} className="small">
          {o.invoice_number && <div>{t('فاتورة')} <b className="num">{o.invoice_number}</b></div>}
          <div>{t('طلب')} <b className="num">{o.number}</b></div>
          <div className="muted">{dateTime(o.created_at)}</div>
        </div>
      </div>
      <div className="grid-2 small" style={{ marginBottom: 16 }}>
        <div><div className="muted">{t('العميل')}</div><b>{o.customer_name}</b><div className="num">{o.customer_phone}</div><div dir="ltr" style={{ textAlign: 'right' }}>{o.customer_email}</div></div>
        <div><div className="muted">{t('عنوان التوصيل')}</div>{addressLine(o.shipping_address)}{o.shipping_address?.notes && <div className="muted">{o.shipping_address.notes}</div>}</div>
      </div>
      <table>
        <thead><tr><th>{t('الكتاب')}</th><th>{t('الكمية')}</th><th>{t('السعر')}</th><th>{t('المجموع')}</th></tr></thead>
        <tbody>
          {o.items.map((i) => (
            <tr key={i.id}>
              <td>{i.slug ? <Link to={`/books/${i.slug}`}>{i.title}</Link> : i.title}</td>
              <td className="num">{i.quantity}</td>
              <td className="num">{kwd(i.unit_price)}</td>
              <td className="num">{kwd(i.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ maxWidth: 320, marginInlineStart: 'auto', marginTop: 16 }} className="summary">
        <div className="line"><span>{t('المجموع الفرعي')}</span><span className="num">{kwd(o.subtotal)}</span></div>
        {toFils(o.discount) > 0 && <div className="line"><span>{t('الخصم')} {o.coupon_code && <span className="num small">({o.coupon_code})</span>}</span><span className="num">−{kwd(o.discount)}</span></div>}
        <div className="line"><span>{t('التوصيل')}</span><span className="num">{toFils(o.delivery_fee) ? kwd(o.delivery_fee) : t('مجاني')}</span></div>
        <div className="line total"><span>{t('الإجمالي')}</span><span className="num">{kwd(o.total)}</span></div>
        {toFils(o.refunded_total) > 0 && <div className="line" style={{ color: 'var(--red-dark)' }}><span>{t('المبلغ المسترجع')}</span><span className="num">{kwd(o.refunded_total)}</span></div>}
        {o.payment_method && <div className="line small muted"><span>{t('طريقة الدفع')}</span><span>{paymentLabel(o.payment_method)}</span></div>}
      </div>
      <p className="small muted" style={{ textAlign: 'center', marginTop: 24 }}>{t('شكراً لأنك تقرأ مع دار وجد')}</p>
    </div>
  );
}

export function OrderDetail() {
  const { number = '' } = useParams();
  useTitle(t('الطلب {0}', number));
  const qc = useQueryClient();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const order = useQuery({ queryKey: ['account', 'order', number], queryFn: () => api<Order>(`/account/orders/${number}`) });
  const cancel = useMutation({
    mutationFn: () => api<Order>(`/account/orders/${number}/cancel`, { body: {} }),
    onSuccess: (o) => {
      qc.setQueryData(['account', 'order', number], o);
      qc.invalidateQueries({ queryKey: ['account', 'orders'] });
      setConfirm(false);
      toast(t('تم إلغاء الطلب'));
    },
  });
  if (order.isLoading) return <Spinner />;
  if (order.error) return <ErrorState error={order.error} />;
  const o = order.data!;
  const st = orderStatus[o.status];
  return (
    <div className="stack">
      <div className="row wrap no-print">
        <Link to="/account/orders" className="btn btn-ghost btn-sm">{t('› طلباتي')}</Link>
        <h2 className="num" style={{ fontSize: 26 }}>{o.number}</h2>
        <Badge tone={st.tone}>{st.label}</Badge>
        <span className="spacer" />
        {o.can_retry_payment && <Link to={`/checkout/retry?order=${o.number}`} className="btn btn-primary btn-sm">{t('أكمل الدفع')}</Link>}
        {o.can_cancel && <Button variant="outline" size="sm" onClick={() => setConfirm(true)}>{t('إلغاء الطلب')}</Button>}
        <Button variant="ghost" size="sm" onClick={() => window.print()}><Icon name="print" size={16} /> {t('طباعة')}</Button>
      </div>
      {o.status === 'cancelled' && <div className="alert alert-info no-print">{t('أُلغي هذا الطلب. إذا كنت قد دفعت فسيُعاد المبلغ إلى وسيلة الدفع نفسها.')}</div>}
      {o.status === 'shipped' && <div className="alert alert-warn no-print">{t('طلبك مع المندوب وسيصلك قريباً.')}</div>}
      <div className="no-print"><Timeline order={o} /></div>
      <Invoice order={o} />
      {!o.can_cancel && ['paid', 'processing'].includes(o.status) && <p className="small muted no-print">{t('تريد إلغاء الطلب أو تعديله؟')} <Link to="/contact">{t('تواصل معنا')}</Link> {t('قبل شحنه.')}</p>}
      {confirm && (
        <Modal title={t('إلغاء الطلب')} onClose={() => setConfirm(false)} footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>{t('تراجع')}</Button><Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>{t('نعم، ألغِ الطلب')}</Button></>}>
          <p>{t('هل تريد إلغاء الطلب')} <b className="num">{o.number}</b>{t('؟ لا يمكن التراجع عن الإلغاء.')}</p>
          {cancel.error && <div className="alert alert-error">{cancel.error.message}</div>}
        </Modal>
      )}
    </div>
  );
}
