import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api, type Page } from '../api/client';
import type { BookDetail, Review } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { BookCover, BookShelf, Price, QtyStepper, Stars, StockStatusLabel } from '../components/books';
import { Icon } from '../components/icons';
import { Button, ErrorState, Field, Input, Modal, Pagination, Spinner, Textarea, useTitle, useToast } from '../components/ui';
import { dateOnly } from '../lib/format';
import { t, loc } from '../i18n';

function NotifyMe({ slug }: { slug: string }) {
  const { customer } = useAuth();
  const [email, setEmail] = useState(customer?.email ?? '');
  const m = useMutation({ mutationFn: () => api(`/books/${slug}/notify-me`, { body: { email } }) });
  if (m.isSuccess) return <div className="notify-box"><b>{t('تم!')} </b>{t('سنرسل لك بريداً إلكترونياً فور عودة الكتاب إلى الرف.')}</div>;
  return (
    <form className="notify-box" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <b>{t('نفدت الكمية حالياً')}</b>
      <p className="small muted" style={{ margin: '4px 0 12px' }}>{t('اترك بريدك وسنخبرك عندما يتوفر من جديد.')}</p>
      <div className="row wrap">
        <Input type="email" required ltr placeholder="name@example.com" aria-label={t('البريد الإلكتروني')} value={email} onChange={(e) => setEmail(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
        <Button type="submit" loading={m.isPending}>{t('أعلمني')}</Button>
      </div>
      {m.error && <div className="small" style={{ color: 'var(--red-dark)', marginTop: 6 }}>{(m.error as Error).message}</div>}
    </form>
  );
}

function ReviewForm({ slug, onClose }: { slug: string; onClose: () => void }) {
  const { customer } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const m = useMutation({
    mutationFn: () => api(`/books/${slug}/reviews`, { body: { rating, body, name: customer ? undefined : name } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reviews', slug] });
      qc.invalidateQueries({ queryKey: ['book', slug] });
      toast(t('شكراً! تم نشر تقييمك'));
      onClose();
    },
  });
  const errs = m.error instanceof ApiError ? m.error.fieldErrors() : {};
  return (
    <Modal title={t('اكتب تقييمك')} onClose={onClose}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (rating) m.mutate(); }}>
        <div>
          <div className="small muted">{t('تقييمك')}</div>
          <div className="star-input" role="radiogroup" aria-label={t('التقييم')}>
            {[1, 2, 3, 4, 5].map((i) => (
              <button key={i} type="button" role="radio" aria-checked={rating === i} aria-label={t('{0} من 5', i)} className={i <= rating ? 'on' : ''} onClick={() => setRating(i)}>★</button>
            ))}
          </div>
        </div>
        {!customer && <Field label={t('اسمك')} error={errs.name}><Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} /></Field>}
        <Field label={t('رأيك في الكتاب (اختياري)')}><Textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={3000} /></Field>
        {m.error && !Object.keys(errs).length && <div className="alert alert-error">{(m.error as Error).message}</div>}
        <Button type="submit" disabled={!rating} loading={m.isPending}>{t('نشر التقييم')}</Button>
      </form>
    </Modal>
  );
}

function Reviews({ book }: { book: BookDetail }) {
  const [page, setPage] = useState(1);
  const [writing, setWriting] = useState(false);
  const reviews = useQuery({
    queryKey: ['reviews', book.slug, page],
    queryFn: () => api<Page<Review> & { breakdown: Record<string, number> }>(`/books/${book.slug}/reviews`, { query: { page, pageSize: 10 } }),
  });
  const r = reviews.data;
  return (
    <section className="section" id="reviews">
      <div className="section-head">
        <h2>{t('آراء القراء')}</h2>
        <Button variant="outline" onClick={() => setWriting(true)}><Icon name="star" size={18} /> {t('اكتب تقييماً')}</Button>
      </div>
      <div className="reviews-grid">
        <div className="card card-pad rating-summary">
          <div className="big num">{book.rating?.toFixed(1) ?? '—'}</div>
          <Stars value={book.rating} />
          <div className="small muted" style={{ marginBottom: 12 }}>{book.review_count} {t('تقييم')}</div>
          {[5, 4, 3, 2, 1].map((s) => {
            const n = r?.breakdown[s] ?? 0;
            return <div className="bar" key={s}><span className="num">{s}★</span><i><b style={{ width: `${r?.total ? (n / r.total) * 100 : 0}%` }} /></i><span className="num small muted">{n}</span></div>;
          })}
        </div>
        <div>
          {r && r.data.length === 0 && <p className="muted">{t('لا توجد تقييمات بعد. كن أول من يقيّم هذا الكتاب.')}</p>}
          {r?.data.map((rv) => (
            <div className="review" key={rv.id}>
              <div className="row"><b>{rv.name}</b><Stars value={rv.rating} /><span className="spacer" /><span className="small muted">{dateOnly(rv.created_at)}</span></div>
              {rv.body && <p style={{ marginTop: 6 }}>{rv.body}</p>}
            </div>
          ))}
          <Pagination page={r} onPage={setPage} />
        </div>
      </div>
      {writing && <ReviewForm slug={book.slug} onClose={() => setWriting(false)} />}
    </section>
  );
}

export function BookPage() {
  const { slug = '' } = useParams();
  const book = useQuery({ queryKey: ['book', slug], queryFn: () => api<BookDetail>(`/books/${slug}`) });
  const { add } = useCart();
  const { customer } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);
  useTitle(book.data?.title_ar);

  const fav = useMutation({
    mutationFn: (on: boolean) => api(`/account/favourites/${book.data!.id}`, { method: on ? 'PUT' : 'DELETE' }),
    onSuccess: (_d, on) => {
      qc.setQueryData<BookDetail>(['book', slug], (b) => (b ? { ...b, is_favourite: on } : b));
      qc.invalidateQueries({ queryKey: ['account', 'favourites'] });
      toast(on ? t('أضيف إلى المفضلة') : t('أزيل من المفضلة'));
    },
  });

  if (book.isLoading) return <Spinner />;
  if (book.error) return <div className="container page"><ErrorState error={book.error} retry={() => book.refetch()} /></div>;
  const b = book.data!;

  return (
    <div className="container page">
      <nav className="crumbs" aria-label={t('المسار')}>
        <Link to="/">{t('الرئيسية')}</Link> <span>‹</span>
        {b.category_slug && <><Link to={`/shelves/${b.category_slug}`}>{loc(b.category_name, b.category_name_en)}</Link> <span>‹</span></>}
        <span>{loc(b.title_ar, b.title_en)}</span>
      </nav>
      <div className="book-hero">
        <div><BookCover src={b.cover_url} title={loc(b.title_ar, b.title_en)} shelf={b.shelf_color} /></div>
        <div className="book-info">
          <div className="row wrap" style={{ gap: 6, marginBottom: 6 }}>
            {b.on_sale && <span className="badge badge-red">{t('خصم')}</span>}
            {b.category_name && <span className="badge badge-blue">{loc(b.category_name, b.category_name_en)}</span>}
          </div>
          <h1>{loc(b.title_ar, b.title_en)}</h1>
          {b.title_en && <div className="muted" dir="ltr" style={{ textAlign: 'right' }}>{b.title_en}</div>}
          {b.author_name && <div className="by">{t('تأليف')} {b.author_slug ? <Link to={`/authors/${b.author_slug}`}>{loc(b.author_name, b.author_name_en)}</Link> : b.author_name}</div>}
          {b.review_count > 0 && <a href="#reviews"><Stars value={b.rating} count={b.review_count} /></a>}
          <div style={{ marginTop: 16 }}><Price price={b.price} finalPrice={b.final_price} onSale={b.on_sale} large /></div>
          <StockStatusLabel status={b.stock_status} />

          {b.stock_status === 'out' ? (
            <NotifyMe slug={b.slug} />
          ) : (
            <div className="buy-box">
              <QtyStepper value={qty} max={b.max_quantity} onChange={setQty} />
              <Button size="lg" onClick={() => add(b, qty)} style={{ flex: 1, minWidth: 180 }}><Icon name="cart" size={20} /> {t('أضف إلى السلة')}</Button>
              <button type="button" className="icon-btn" aria-pressed={b.is_favourite} aria-label={b.is_favourite ? t('إزالة من المفضلة') : t('أضف إلى المفضلة')}
                style={{ border: '1.5px solid var(--paper-200)', width: 52, height: 52, color: b.is_favourite ? 'var(--red)' : undefined }}
                onClick={() => (customer ? fav.mutate(!b.is_favourite) : navigate(`/login?next=/books/${b.slug}`))}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill={b.is_favourite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7"><path d="M12 20s-7-4.4-9.2-8.6C1.4 8.6 3 5 6.5 5c2 0 3.4 1.2 5.5 3.3C14.1 6.2 15.5 5 17.5 5 21 5 22.6 8.6 21.2 11.4 19 15.6 12 20 12 20z" /></svg>
              </button>
            </div>
          )}

          {b.description && <div className="description">{b.description}</div>}
          <dl className="specs">
            {b.format && <div><dt>{t('نوع الغلاف')}</dt><dd>{b.format}</dd></div>}
            {b.pages && <div><dt>{t('عدد الصفحات')}</dt><dd className="num">{b.pages}</dd></div>}
            {b.isbn && <div><dt>ISBN</dt><dd className="num">{b.isbn}</dd></div>}
            <div><dt>{t('التوصيل')}</dt><dd>{t('١-٢ يوم عمل')}</dd></div>
          </dl>
        </div>
      </div>

      <Reviews book={b} />

      {b.related.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>{t('قد يعجبك أيضاً')}</h2></div>
          <BookShelf books={b.related} />
        </section>
      )}
    </div>
  );
}
