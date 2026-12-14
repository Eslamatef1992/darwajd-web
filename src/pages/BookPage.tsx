import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type Page } from '../api/client';
import type { Author, BookDetail, Review } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { BookShelf, Cover3D, Price, QtyPill, StockStatusLabel } from '../components/books';
import { Dropdown } from '../components/Dropdown';
import { PayIconsRow } from './Checkout';
import { useSettings } from '../lib/queries';
import { Icon } from '../components/icons';
import { Button, ErrorState, Input, Pagination, Spinner, useTitle, useToast } from '../components/ui';
import { Initial, LoginToReview, ReviewCard, ReviewModal, StarRow, reviewThanks, useFollow, useReviewReward } from '../components/social';
import { isEn, t, loc } from '../i18n';
import { bookOnSale, fromFils, kwd, toFils } from '../lib/format';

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

const reviewSorts = [
  { value: 'newest', label: 'الأحدث' },
  { value: 'highest', label: 'الأعلى تقييماً' },
  { value: 'lowest', label: 'الأقل تقييماً' },
  { value: 'helpful', label: 'الأكثر إفادة' },
];

/** "آراء القرّاء": three reviews first (with a sort menu), then all of them page by page. Rating summary on the side. */
function Reviews({ book }: { book: BookDetail }) {
  const reward = useReviewReward();
  const [page, setPage] = useState(1);
  const [all, setAll] = useState(false);
  const [sort, setSort] = useState('newest');
  const [writing, setWriting] = useState(false);
  const { customer } = useAuth();
  const toast = useToast();
  const reviews = useQuery({
    queryKey: ['reviews', book.slug, page, all, sort],
    queryFn: () => api<Page<Review> & { breakdown: Record<string, number> }>(`/books/${book.slug}/reviews`, { query: { page, pageSize: all ? 8 : 3, sort } }),
  });
  const r = reviews.data;
  const title = loc(book.title_ar, book.title_en);
  const quoted = isEn ? `“${title}”` : `«${title}»`;
  const author = book.author_name ? loc(book.author_name, book.author_name_en ?? null) : '';
  return (
    <section className="book-reviews" id="reviews">
      <div className="br-grid">
        <div>
          <div className="br-head">
            <h2>{t('آراء القرّاء')}</h2>
            {book.review_count > 1 && (
              <Dropdown className="sort-pill" ariaLabel={t('ترتيب الآراء')} value={sort} onChange={(v) => { setSort(v); setPage(1); }}
                options={reviewSorts.map((o) => ({ value: o.value, label: t(o.label) }))}
                trigger={(c) => <>{t('رتّب:')} {c?.label} <Icon name="chevronDown" size={16} /></>} align="end" />
            )}
          </div>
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
          </div>
          {all ? <Pagination page={r} onPage={setPage} />
            : r && r.total > r.data.length && (
              <button type="button" className="link-btn all-reviews" onClick={() => { setAll(true); setPage(1); }}>
                {t('عرض كل الآراء ({0})', nf.format(r.total))} <Icon name="arrow" size={16} />
              </button>
            )}
        </div>
        <aside className="rating-card">
          <div className="score"><b className="num">{book.rating ? book.rating.toFixed(1) : '—'}</b><div><StarRow value={book.rating ?? 0} size={18} /><small>{t('من {0} رأي', nf.format(book.review_count))}</small></div></div>
          {[5, 4, 3, 2, 1].map((s) => {
            const n = r?.breakdown[s] ?? 0;
            const pct = r?.total ? Math.round((n / r.total) * 100) : 0;
            return <div className="bar" key={s}><span className="num">{s} <Icon name="star" size={12} /></span><i><b style={{ width: `${pct}%` }} /></i><span className="num pct">{pct}%</span></div>;
          })}
          <Button block onClick={() => setWriting(true)}>{t('اكتب رأيك')}</Button>
          <p className="rc-note">{t('تظهر علامة «اشترى الكتاب» فقط لمن اشتراه من وجد')}</p>
          <p className="rc-reward"><span className="reward-pill">{reward.pill}</span> {reward.bar}</p>
        </aside>
      </div>
      {writing && (customer
        ? <ReviewModal books={[book]} subtitle={`${isEn ? '' : 'عن '}${quoted}${author ? ` — ${author}` : ''}`} onClose={() => setWriting(false)}
            onDone={(rw) => toast(reviewThanks(rw))} />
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

/** Full-screen reader for the book's sample pages (from "اقرأ أول صفحة" or the page thumbnails). */
function PageReader({ pages, start, title, onClose }: { pages: string[]; start: number; title: string; onClose: () => void }) {
  const [i, setI] = useState(start);
  const n = pages.length;
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      // In Arabic the next page is to the left.
      if (e.key === 'ArrowLeft') setI((x) => (isEn ? Math.max(0, x - 1) : Math.min(n - 1, x + 1)));
      if (e.key === 'ArrowRight') setI((x) => (isEn ? Math.min(n - 1, x + 1) : Math.max(0, x - 1)));
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [n, onClose]);
  return (
    <div className="page-reader" role="dialog" aria-modal="true" aria-label={t('اقرأ من {0}', title)}>
      <div className="pr-top">
        <span>{title} <small className="num">{t('صفحة {0} من {1}', i + 1, n)}</small></span>
        <button type="button" className="pr-close" aria-label={t('إغلاق')} onClick={onClose}><Icon name="close" size={20} /></button>
      </div>
      <div className="pr-stage" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <button type="button" className="pr-nav prev" aria-label={t('الصفحة السابقة')} disabled={i === 0} onClick={() => setI(i - 1)}><Icon name="chevron" size={22} className="flip" /></button>
        <img src={pages[i]} alt={t('صفحة {0} من {1}', i + 1, title)} />
        <button type="button" className="pr-nav next" aria-label={t('الصفحة التالية')} disabled={i >= n - 1} onClick={() => setI(i + 1)}><Icon name="chevron" size={22} /></button>
      </div>
      {n > 1 && <div className="pr-dots">{pages.map((_, k) => <button type="button" key={k} aria-label={t('صفحة {0}', k + 1)} aria-current={k === i} onClick={() => setI(k)} />)}</div>}
    </div>
  );
}

/** Dark panel: the cover (or a sample page) under a spotlight, page count / edition, and thumbnails. */
function MediaPanel({ book, pages, onRead }: { book: BookDetail; pages: string[]; onRead: (i: number) => void }) {
  const [view, setView] = useState(-1); // -1 = cover, else sample page index
  const title = loc(book.title_ar, book.title_en);
  const edition = [book.edition ? t('الطبعة {0}', book.edition) : '', book.published_year ? String(book.published_year) : ''].filter(Boolean).join(' · ');
  return (
    <div className="bk-media">
      {(book.pages || edition) && (
        <div className="bk-meta">
          {book.pages ? <b className="num">{t('{0} صفحة', book.pages)}</b> : null}
          {edition && <span>{edition}</span>}
        </div>
      )}
      <div className="bk-stage">
        {view < 0
          ? <Cover3D src={book.cover_url} title={title} author={loc(book.author_name, book.author_name_en)} shelf={book.shelf_color} />
          : <button type="button" className="bk-page" onClick={() => onRead(view)} aria-label={t('اقرأ الصفحة بحجم كامل')}><img src={pages[view]} alt={t('صفحة {0} من {1}', view + 1, title)} /></button>}
      </div>
      {pages.length > 0 && (
        <div className="bk-thumbs" role="tablist" aria-label={t('صور الكتاب')}>
          {pages.map((src, i) => (
            <button type="button" key={src} role="tab" aria-selected={view === i} className={view === i ? 'on' : ''} onClick={() => setView(i)} aria-label={t('صفحة {0}', i + 1)}>
              <img src={src} alt="" /><span className="tb-ico"><Icon name="file" size={18} /></span>
            </button>
          ))}
          <button type="button" role="tab" aria-selected={view < 0} className={view < 0 ? 'on' : ''} onClick={() => setView(-1)} aria-label={t('الغلاف')}>
            {book.cover_url ? <img src={book.cover_url} alt="" /> : <Icon name="book" size={18} />}
          </button>
        </div>
      )}
    </div>
  );
}

/** "قد تعجبك أيضاً": a shelf of related books with arrows. */
function Related({ book }: { book: BookDetail }) {
  const row = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = row.current?.querySelector('.scroller') as HTMLElement | null;
    // Arrows point the way the shelf moves; in Arabic "next" scrolls toward the left.
    if (el) el.scrollBy({ left: dir * el.clientWidth * (isEn ? 1 : -1) * 0.75, behavior: 'smooth' });
  };
  return (
    <section className="section bk-related" ref={row}>
      <div className="sec-head">
        <div><h2>{t('قد تعجبك أيضاً')}</h2><p>{t('اخترناها لك من رفوف وجد')}</p></div>
        <div className="row" style={{ gap: 12 }}>
          <Link to={book.category_slug ? `/shelves/${book.category_slug}` : '/books'} className="all">{t('عرض الكل')} <Icon name="arrow" size={16} /></Link>
          {book.related.length > 4 && <>
            <button type="button" className="round-arrow" aria-label={t('السابق')} onClick={() => scroll(-1)}><Icon name="chevron" size={18} className="flip" /></button>
            <button type="button" className="round-arrow" aria-label={t('التالي')} onClick={() => scroll(1)}><Icon name="chevron" size={18} /></button>
          </>}
        </div>
      </div>
      <BookShelf books={book.related} />
    </section>
  );
}

export function BookPage() {
  const { slug = '' } = useParams();
  const book = useQuery({ queryKey: ['book', slug], queryFn: () => api<BookDetail>(`/books/${slug}`) });
  const { add } = useCart();
  const { customer } = useAuth();
  const settings = useSettings().data;
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);
  const [reading, setReading] = useState<number | null>(null);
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
  const title = loc(b.title_ar, b.title_en);
  const authorName = b.author_name ? loc(b.author_name, b.author_name_en) : '';
  const pages = [b.sample_page_1_url, b.sample_page_2_url].filter((x): x is string => !!x);
  const paragraphs = (b.description ?? '').split(/\n\s*\n|\n/).map((x) => x.trim()).filter(Boolean);
  const quote = loc(b.quote_ar ?? '', b.quote_en ?? null);
  const q = (x: string) => (isEn ? `“${x}”` : `«${x}»`);
  // Free delivery line: what is left after this book (at the chosen quantity) to reach the threshold.
  const freeAt = toFils(settings?.free_shipping_threshold);
  const left = freeAt - toFils(b.final_price) * qty;
  const edition = [b.edition, b.published_year ? String(b.published_year) : ''].filter(Boolean).join(' · ');
  const specs = [
    [t('الناشر'), b.publisher],
    [t('الطبعة'), edition],
    [t('عدد الصفحات'), b.pages ? String(b.pages) : ''],
    [t('نوع الغلاف'), b.format],
    [t('المقاس'), b.dimensions],
    [t('اللغة'), b.language],
    ['ISBN', b.isbn],
  ].filter(([, v]) => !!v) as [string, string][];

  return (
    <>
      <div className="container page bk-page-top">
        <nav className="crumbs" aria-label={t('المسار')}>
          <Link to="/">{t('الرئيسية')}</Link> <Icon name="chevron" size={14} />
          {b.category_slug && <><Link to={`/shelves/${b.category_slug}`}>{loc(b.category_name, b.category_name_en)}</Link> <Icon name="chevron" size={14} /></>}
          <b>{title}</b>
        </nav>
        <div className="bk-hero">
          <div className="bk-info">
            <div className="bk-tags">
              {b.category_slug && <Link to={`/shelves/${b.category_slug}`} className="bk-cat">{loc(b.category_name, b.category_name_en)}</Link>}
              {b.is_bestseller && <span className="bk-pill">{t('الأكثر مبيعاً')}</span>}
              {!b.is_bestseller && b.is_new_arrival && <span className="bk-pill">{t('وصل حديثاً')}</span>}
              {bookOnSale(b) && <span className="bk-pill red">{t('خصم')}</span>}
            </div>
            <h1>{title}</h1>
            {b.author_name && <div className="by">{t('بقلم')} {b.author_slug ? <Link to={`/authors/${b.author_slug}`}>{authorName}</Link> : authorName}</div>}
            {b.review_count > 0 && <a href="#reviews" className="bk-rating"><StarRow value={b.rating ?? 0} size={16} /> <span className="num">{t('{0} · {1} رأي', (b.rating ?? 0).toFixed(1), nf.format(b.review_count))}</span></a>}
            {paragraphs[0] && <p className="bk-lead">{paragraphs[0]}</p>}
            <hr />
            <div className="bk-price"><Price book={b} large /></div>
            {b.stock_status !== 'in' && <StockStatusLabel status={b.stock_status} />}
            {b.stock_status === 'out' ? (
              <NotifyMe slug={b.slug} />
            ) : (
              <div className="bk-buy">
                <QtyPill value={qty} max={b.max_quantity || 1} onChange={setQty} />
                <Button size="lg" onClick={() => add(b, qty)} className="bk-add"><Icon name="bag" size={20} /> {t('أضف إلى السلة')}</Button>
                <button type="button" className="bk-heart" aria-pressed={b.is_favourite} aria-label={b.is_favourite ? t('إزالة من المفضلة') : t('أضف إلى المفضلة')}
                  onClick={() => (customer ? fav.mutate(!b.is_favourite) : navigate(`/login?next=/books/${b.slug}`))}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill={b.is_favourite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7"><path d="M12 20s-7-4.4-9.2-8.6C1.4 8.6 3 5 6.5 5c2 0 3.4 1.2 5.5 3.3C14.1 6.2 15.5 5 17.5 5 21 5 22.6 8.6 21.2 11.4 19 15.6 12 20 12 20z" /></svg>
                </button>
              </div>
            )}
            <ul className="bk-perks">
              <li><span className="ico"><Icon name="truck" size={20} /></span><div><b>{t('يصلك خلال يومين')}</b><small>{t('لجميع مناطق الكويت، حتى باب بيتك')}</small></div></li>
              {freeAt > 0 && (
                <li><span className="ico"><Icon name="file" size={20} /></span><div>
                  <b>{t('توصيل مجاني فوق {0}', kwd(fromFils(freeAt)))}</b>
                  <small>{left > 0 ? t('تبقّى {0} ليصلك الطلب مجاناً', kwd(fromFils(left))) : t('هذا الطلب يصلك مجاناً')}</small>
                </div></li>
              )}
              <li><span className="ico"><Icon name="lock" size={20} /></span><div><b>{t('طرق الدفع')}</b><PayIconsRow /></div></li>
            </ul>
          </div>
          <MediaPanel book={b} pages={pages} onRead={setReading} />
        </div>
      </div>

      {(paragraphs.length > 0 || specs.length > 0) && (
        <div className="container">
          <section className="bk-about">
            <div className="txt">
              <h2>{t('عن الكتاب')}</h2>
              {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
              {b.tags && b.tags.length > 0 && <div className="bk-chips">{b.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
            </div>
            {specs.length > 0 && (
              <aside className="edition-card">
                <small>{t('بطاقة الطبعة')}</small>
                <dl>{specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className={k === 'ISBN' ? 'num' : undefined}>{v}</dd></div>)}</dl>
              </aside>
            )}
          </section>
        </div>
      )}

      {(quote || pages.length > 0) && (
        <section className="quote-band bk-quote">
          <div className="container">
            <div>
              <span className="eyebrow">{t('سطر من الكتاب')}</span>
              {quote && <blockquote>{q(quote)}</blockquote>}
              <div className="src">{t('— من')} {q(title)}{authorName ? t('، {0}', authorName) : ''}</div>
              {pages.length > 0
                ? <button type="button" className="btn btn-cream" onClick={() => setReading(0)}><Icon name="file" size={18} /> {t('اقرأ أول صفحة')}</button>
                : <a href="#top" className="btn btn-cream" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Icon name="bag" size={18} /> {t('أضف إلى السلة')}</a>}
            </div>
            <div className="cv">
              {b.quote_image_url
                ? <img className="bk-quote-img" src={b.quote_image_url} alt="" />
                : <Cover3D src={b.cover_url} title={title} author={authorName} shelf={b.shelf_color} />}
            </div>
          </div>
        </section>
      )}

      <div className="container page bk-page-bottom">
        {b.author_slug && <AboutAuthor slug={b.author_slug} />}
        <Reviews book={b} />
        {b.related.length > 0 && <Related book={b} />}
      </div>
      {reading !== null && pages.length > 0 && <PageReader pages={pages} start={reading} title={title} onClose={() => setReading(null)} />}
    </>
  );
}
