import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type Page } from '../../api/client';
import type { OrderSummary } from '../../api/types';
import { BookCover } from '../../components/books';
import { Badge, Empty, Pagination, Spinner, useTitle } from '../../components/ui';
import { dateOnly, kwd, orderStatus } from '../../lib/format';

const tabs = [
  { id: 'current', label: 'الحالية' },
  { id: 'completed', label: 'المكتملة' },
  { id: 'cancelled', label: 'الملغاة' },
] as const;

export function Orders() {
  useTitle('طلباتي');
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('current');
  const [page, setPage] = useState(1);
  const orders = useQuery({
    queryKey: ['account', 'orders', tab, page],
    queryFn: () => api<Page<OrderSummary> & { counts: Record<string, number> }>('/account/orders', { query: { tab, page, pageSize: 10 } }),
    placeholderData: keepPreviousData,
  });
  const counts = orders.data?.counts;
  return (
    <div>
      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'active' : ''} onClick={() => { setTab(t.id); setPage(1); }}>
            {t.label} {counts && <span className="num small">({counts[t.id] ?? 0})</span>}
          </button>
        ))}
      </div>
      {orders.isLoading && <Spinner />}
      {orders.data?.data.length === 0 && <Empty art="📦" title="لا توجد طلبات هنا"><Link to="/" className="btn btn-primary">تصفح الكتب</Link></Empty>}
      {!!orders.data?.data.length && (
        <div className="card">
          {orders.data.data.map((o) => (
            <Link to={`/account/orders/${o.number}`} key={o.id} className="order-row" style={{ color: 'inherit', textDecoration: 'none' }}>
              <BookCover src={o.cover_url} title="" />
              <div>
                <div className="row wrap"><b className="num">{o.number}</b><Badge tone={orderStatus[o.status].tone}>{orderStatus[o.status].label}</Badge></div>
                <div className="small muted">{dateOnly(o.created_at)} · {o.item_count} كتاب</div>
              </div>
              <b className="num">{kwd(o.total)}</b>
            </Link>
          ))}
        </div>
      )}
      <Pagination page={orders.data} onPage={setPage} />
    </div>
  );
}
