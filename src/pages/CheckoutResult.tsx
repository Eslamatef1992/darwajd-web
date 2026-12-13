import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Order, PaymentMethod } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { orderTokens } from '../cart/cart';
import { Button, Empty, Spinner, useTitle } from '../components/ui';
import { kwd } from '../lib/format';
import { Invoice } from './account/OrderDetail';
import { PaymentOptions } from './Checkout';

/**
 * UPayments sends the customer back here (returnUrl / cancelUrl) with ?order=W-1xxxx and its own
 * track_id. The API re-checks the payment with UPayments, so the page shows paid, failed or still verifying.
 */
export function CheckoutResult() {
  const [params] = useSearchParams();
  const number = params.get('order') ?? '';
  const trackId = params.get('track_id') ?? undefined;
  const cancelled = params.get('cancelled') === '1';
  const token = params.get('token') ?? orderTokens.get(number);
  const { customer, loading } = useAuth();
  const [polls, setPolls] = useState(0);

  const order = useQuery({
    queryKey: ['order-result', number, trackId],
    queryFn: () => api<Order>(`/orders/${encodeURIComponent(number)}`, { query: { token, track_id: trackId } }),
    enabled: !!number && !loading && (!!token || !!customer),
    retry: false,
    refetchInterval: (q) => (q.state.data?.status === 'pending_payment' && !cancelled && polls < 10 ? 3000 : false),
  });
  useEffect(() => {
    if (order.data?.status === 'pending_payment') setPolls((p) => p + 1);
  }, [order.dataUpdatedAt, order.data?.status]);

  const status = order.data?.status;
  useTitle(status === 'paid' || status === 'processing' ? 'تم استلام طلبك' : 'نتيجة الدفع');

  if (!number) return <div className="container page"><Empty title="لا يوجد طلب" /></div>;
  if (loading || order.isLoading) return <div className="container page result"><Spinner /><p className="muted">نتحقق من حالة الدفع…</p></div>;
  if (!token && !customer) {
    return (
      <div className="container page">
        <Empty art="🔐" title={`الطلب ${number}`}>
          <p>سجّل الدخول لعرض تفاصيل هذا الطلب، أو تحقق من بريدك الإلكتروني.</p>
          <Link to={`/login?next=${encodeURIComponent(`/checkout/result?order=${number}`)}`} className="btn btn-primary">تسجيل الدخول</Link>
        </Empty>
      </div>
    );
  }
  if (order.error || !order.data) return <div className="container page"><Empty art="⚠️" title="لم نجد هذا الطلب"><p>تواصل معنا وسنساعدك.</p><Link to="/contact" className="btn btn-outline">تواصل معنا</Link></Empty></div>;

  const o = order.data;
  if (['paid', 'processing', 'shipped', 'delivered'].includes(o.status)) {
    return (
      <div className="container page">
        <div className="result">
          <div className="icon ok">✓</div>
          <h1>شكراً لك، تم استلام طلبك</h1>
          <p className="muted">رقم الطلب <b className="num">{o.number}</b>. أرسلنا التفاصيل إلى {o.customer_email}. سيصلك الطلب خلال ١-٢ يوم عمل.</p>
          <div className="row wrap" style={{ justifyContent: 'center', margin: '16px 0 32px' }}>
            <Link to="/" className="btn btn-primary">متابعة التسوق</Link>
            {customer && <Link to={`/account/orders/${o.number}`} className="btn btn-outline">تتبع الطلب</Link>}
          </div>
        </div>
        <div style={{ maxWidth: 820, margin: '0 auto' }}><Invoice order={o} /></div>
      </div>
    );
  }
  if (o.status === 'pending_payment' && !cancelled) {
    return (
      <div className="container page result">
        <div className="icon wait">⏳</div>
        <h1>نتحقق من الدفع</h1>
        <p className="muted">لم يصلنا تأكيد البنك بعد. لا تدفع مرة أخرى؛ سنحدّث هذه الصفحة تلقائياً.</p>
        {polls >= 10 && <p>إذا خُصم المبلغ من حسابك فسيتأكد طلبك خلال دقائق وتصلك رسالة. <Link to="/contact">تواصل معنا</Link> إن احتجت مساعدة.</p>}
        <Button variant="outline" onClick={() => order.refetch()} loading={order.isFetching}>تحديث الحالة</Button>
      </div>
    );
  }
  if (o.can_retry_payment) return <RetryPayment order={o} token={token} cancelled={cancelled} />;
  return (
    <div className="container page">
      <Empty art="📦" title={`الطلب ${o.number}`}><p>حالة الطلب: {o.status === 'cancelled' ? 'ملغي' : o.status}</p><Link to="/" className="btn btn-primary">العودة للرئيسية</Link></Empty>
    </div>
  );
}

function RetryPayment({ order, token, cancelled }: { order: Order; token?: string; cancelled: boolean }) {
  const [method, setMethod] = useState<PaymentMethod>((order.payment_method as PaymentMethod) || 'knet');
  const pay = useMutation({
    mutationFn: () => api<{ payment_url: string }>(`/orders/${order.number}/pay`, { body: { token, payment_method: method } }),
    onSuccess: (r) => window.location.assign(r.payment_url),
  });
  return (
    <div className="container page">
      <div className="result" style={{ maxWidth: 520 }}>
        <div className="icon bad">!</div>
        <h1>{cancelled ? 'أُلغيت عملية الدفع' : 'لم تكتمل عملية الدفع'}</h1>
        <p className="muted">لم يُخصم أي مبلغ. طلبك <b className="num">{order.number}</b> بقيمة <b className="num">{kwd(order.total)}</b> محفوظ، ويمكنك المحاولة مرة أخرى أو اختيار طريقة دفع أخرى.</p>
        <div className="card card-pad stack" style={{ textAlign: 'start', marginTop: 16 }}>
          <PaymentOptions value={method} onChange={setMethod} />
          {pay.error && <div className="alert alert-error small">{pay.error.message}</div>}
          <Button size="lg" block loading={pay.isPending} onClick={() => pay.mutate()}>أعد المحاولة</Button>
          <Link to="/contact" className="btn btn-ghost btn-block">تحتاج مساعدة؟ تواصل معنا</Link>
        </div>
      </div>
    </div>
  );
}

/** Link from the payment-failed email: /checkout/retry?order=W-1xxxx */
export function CheckoutRetry() {
  return <CheckoutResult />;
}
