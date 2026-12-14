import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type Page } from '../api/client';
import type { Author, BookDetail, Review } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { BookCover, BookShelf, Price, QtyStepper, Stars, StockStatusLabel } from '../components/books';
import { Icon } from '../components/icons';
import { Button, ErrorState, Input, Pagination, Spinner, useTitle, useToast } from '../components/ui';
import { Initial, LoginToReview, ReviewCard, ReviewModal, StarRow, useFollow } from '../components/social';
import { isEn, t, loc } from '../i18n';
import { bookOnSale } from '../lib/format';

const nf = new Intl.NumberFormat('en-US');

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

function Reviews({ book }: { book: BookDetail }) {
  const [page, setPage] = useState(1);
  const [writing, setWriting] = useState(false);
  const { customer } = useAuth();
  const toast = useToast();
  const reviews = useQuery({
    queryKey: ['reviews', book.slug, page],
    queryFn: () => api<Page<Review> & { breakdown: Record<string, number> }>(`/books/${book.slug}/reviews`, { query: { page, pageSize: 6 } }),
  });
  const r = reviews.data;
  const title = loc(book.title_ar, book.title_en);
  const quoted = isEn ? `“${title}”` : `«${title}»`;
  const author = book.author_name ? loc(book.author_name, book.author_name_en ?? null) : '';
  return (
    <section className="author-reviews book-reviews" id="reviews">
      <div className="ar-head">
        <h2>{t('آراء القرّاء في {0}', quoted)}</h2>
      </div>
      <div className="reward-bar"><Icon name="star" size={18} /> {t('اكتب رأيك في أي كتاب. وإن كنت اشتريته من وجد، تحصل على خصم 5% على طلبك القادم.')} <span className="reward-pill">{t('خصم 5%')}</span></div>
      <div className="br-grid">
        <div className="review-list">
          {r && r.data.length === 0 && (
            <div className="first-review">
              <Icon name="star" size={22} />
              <b>{t('ما رأيك في {0}؟', quoted)}</b>
              <p className="muted small">{t('رأيك يساعد قارئًا آخر على الاختيار')}</p>
              <button type="button" className="btn btn-outline" onClick={() => setWriting(true)}><Icon name="star" size={18} /> {t('اكتب رأيك')}</button>
            </div>
          )}
          {r?.data.map((rv) => <ReviewCard key={rv.id} review={rv} />)}
          <Pagination page={r} onPage={setPage} />
        </div>
        <aside className="rating-card">
          <div className="score"><b className="num">{book.rating ? book.rating.toFixed(1) : '—'}</b><div><StarRow value={book.rating ?? 0} size={18} /><small>{t('من {0} رأي', nf.format(book.review_count))}</small></div></div>
          {[5, 4, 3, 2, 1].map((s) => {
            const n = r?.breakdown[s] ?? 0;
            const pct = r?.total ? Math.round((n / r.total) * 100) : 0;
            return <div className="bar" key={s}><span className="num">{s} ★</span><i><b style={{ width: `${pct}%` }} /></i><span className="num pct">{pct}%</span></div>;
          })}
          <Button block onClick={() => setWriting(true)}><Icon name="star" size={18} /> {t('اكتب رأيك')}</Button>
        </aside>
      </div>
      {writing && (customer
        ? <ReviewModal books={[book]} subtitle={`${isEn ? '' : 'عن '}${quoted}${author ? ` — ${author}` : ''}`} onClose={() => setWriting(false)}
            onDone={(reward) => toast(reward ? t('شكراً! نُشر رأيك. كود خصمك 5%: {0}', reward.code) : t('شكراً! نُشر رأيك'))} />
        : <LoginToReview onClose={() => setWriting(false)} />)}
    </section>
  );
}

/** "عن الكاتب" card on the book page, with the same follow flow as the author page. */
function AboutAuthor({ slug }: { slug: string }) {
  const author = useQuery({ queryKey: ['author', slug], queryFn: () => api<Author>(`/authors/${slug}`) });
  const a = author.data;
  const follow = useFollow(a);
  if (!a) return null;
  const name = loc(a.name_ar, a.name_en);
  const bio = loc(a.bio ?? '', a.bio_en ?? null);
  return (
    <section className="about-author">
      {a.photo_url ? <img className="pic" src={a.photo_url} alt={name} /> : <Initial name={name} className="pic" />}
      <div className="txt">
        <small>{t('عن الكاتب')}</small>
        <h3><Link to={`/authors/${a.slug}`}>{name}</Link></h3>
        {bio && <p>{bio}</p>}
      </div>
      <div className="acts">
        {follow.following
          ? <button type="button" className="btn follow-outline on" onClick={follow.open}><Icon name="check" size={18} /> {t('تتابعه')}</button>
          : <button type="button" className="btn follow-outline" onClick={follow.open}><Icon name="bell" size={18} /> {t('تابع {0}', name)}</button>}
        <Link className="link-btn" to={`/authors/${a.slug}`}>{t('كل كتب {0} ({1})', name, nf.format(a.books.length))} <Icon name="arrow" size={16} /></Link>
      </div>
      {follow.ui}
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
            {bookOnSale(b) && <span className="badge badge-red">{t('خصم')}</span>}
            {b.category_name && <span className="badge badge-blue">{loc(b.category_name, b.category_name_en)}</span>}
          </div>
          <h1>{loc(b.title_ar, b.title_en)}</h1>
          {b.title_en && <div className="muted" dir="ltr" style={{ textAlign: 'right' }}>{b.title_en}</div>}
          {b.author_name && <div className="by">{t('تأليف')} {b.author_slug ? <Link to={`/authors/${b.author_slug}`}>{loc(b.author_name, b.author_name_en)}</Link> : b.author_name}</div>}
          {b.review_count > 0 && <a href="#reviews"><Stars value={b.rating} count={b.review_count} /></a>}
          <div style={{ marginTop: 16 }}><Price book={b} large /></div>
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

      {b.author_slug && <AboutAuthor slug={b.author_slug} />}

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
