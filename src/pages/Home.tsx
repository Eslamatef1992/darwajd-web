import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { Book, Category, Home as HomeData } from '../api/types';
import { useCart } from '../cart/CartContext';
import { Cover3D, QtyPill, shelfName } from '../components/books';
import { Icon } from '../components/icons';
import { Button, ErrorState, Spinner, useTitle } from '../components/ui';
import { kwd } from '../lib/format';
import { useCategories } from '../lib/queries';
import { bookHref, sampleCounts, sampleHome } from '../lib/sampleHome';
import { isEn, loc, t } from '../i18n';

const arabicDigits = isEn ? ['1', '2', '3', '4'] : ['١', '٢', '٣', '٤'];
const shelfVerb: Record<string, string> = { novels: t('الروايات'), poetry: t('الشعر'), self_development: t('تطوير الذات'), english: 'English Books' };
const ribbonItems = [t('نوصل إلى باب بيتك في جميع مناطق الكويت'), t('روايات · شعر ونصوص · تطوير ذات · كتب إنجليزي'), t('ننشر · نطبع · نوصل إلى بيتك')];

/** Add to cart, or for a design sample (no books yet) open the full book list. */
function useAddOrBrowse() {
  const { add } = useCart();
  const navigate = useNavigate();
  return (b: Book, qty = 1) => (b.sample ? navigate('/books') : add(b, qty));
}

function SectionHead({ title, sub, to }: { title: string; sub?: string; to?: string }) {
  return (
    <div className="sec-head">
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {to && <Link to={to} className="all">{t('عرض الكل')} <Icon name="arrow" size={16} /></Link>}
    </div>
  );
}

/** "Book of the week": big title, price, quantity and add to cart, with fanned covers under a spotlight. */
function Hero({ book, others }: { book: Book & { description: string | null }; others: Book[] }) {
  const add = useAddOrBrowse();
  const [qty, setQty] = useState(1);
  const [l, r] = others;
  const blurb = (book.description ?? '').split('\n')[0].slice(0, 220);
  return (
    <section className="hero">
      <div className="container hero-inner">
        <div>
          <span className="eyebrow"><span className="lines" aria-hidden="true" /> {t('إصدار هذا الأسبوع')}</span>
          <h1 className={book.title_ar.length > 22 ? "long" : ""}><Link to={bookHref(book)} style={{ color: 'inherit', textDecoration: 'none' }}>{loc(book.title_ar, book.title_en)}</Link></h1>
          {book.author_name && <div className="by">{t('بقلم')} {loc(book.author_name, book.author_name_en)}</div>}
          {blurb && <p className="blurb">{blurb}</p>}
          <div className="buy">
            <span className="amount num">{kwd(book.final_price)}</span>
            {book.stock_status !== 'out' ? (
              <>
                <QtyPill value={qty} max={book.max_quantity || 1} onChange={setQty} />
                <Button className="btn-cream" onClick={() => add(book, qty)}><Icon name="bag" size={18} /> {t('أضف إلى السلة')}</Button>
              </>
            ) : (
              <Link to={bookHref(book)} className="btn btn-cream">{t('أعلمني عند التوفر')}</Link>
            )}
          </div>
        </div>
        <div className="fan" aria-hidden="true">
          {l && <Cover3D className="back-l" src={l.cover_url} title={loc(l.title_ar, l.title_en)} shelf={l.shelf_color} />}
          {r && <Cover3D className="back-r" src={r.cover_url} title={loc(r.title_ar, r.title_en)} shelf={r.shelf_color} />}
          <Cover3D className="main" src={book.cover_url} title={loc(book.title_ar, book.title_en)} author={loc(book.author_name, book.author_name_en)} shelf={book.shelf_color} />
        </div>
        {(book.pages || book.format) && (
          <div className="meta">
            {book.pages && <b className="num">{book.pages} {t('صفحة')}</b>}
            {t('من إصدارات وجد')}{book.format ? ` · ${book.format}` : ''}
          </div>
        )}
      </div>
      <div className="ribbon" aria-hidden="true">
        <div className="track">
          {[...ribbonItems, ...ribbonItems, ...ribbonItems, ...ribbonItems].map((t, i) => <span key={i}>{t}</span>)}
        </div>
      </div>
    </section>
  );
}

/** Exported spine art from the design (count area cleared; the live count is drawn on top). Sizes at 0.67 of the export. */
const spineArt: Record<string, { src: string; w: number; drop: number; countTop: string; tilt?: boolean }> = {
  novels: { src: '/img/spine-novels.png', w: 210, drop: 56, countTop: '85.6%', tilt: true },
  poetry: { src: '/img/spine-poetry.png', w: 157, drop: 19, countTop: '91.6%' },
  self_development: { src: '/img/spine-self_development.png', w: 165, drop: 19, countTop: '92.4%' },
  english: { src: '/img/spine-english.png', w: 153, drop: 19, countTop: '91.1%' },
};

/** "Wajd shelves": one spine per category on a blue shelf; hovering shows "browse". */
function Shelves({ cats, sample }: { cats: Category[]; sample: boolean }) {
  const count = (c: Category) => (sample ? sampleCounts[c.shelf_color] ?? c.book_count : c.book_count);
  const heights = [420, 340, 390, 330];
  return (
    <section className="home-section paper">
      <div className="container">
        <SectionHead title={t('رفوف وجد')} sub={t('كل قسم كتاب على الرف… مرّر عليه ليظهر لك')} to="/new" />
        <div className="spines">
          {cats.map((c, i) => {
            const art = isEn ? undefined : spineArt[c.shelf_color];
            const tip = <span className="tip">{t('تصفّح')} {shelfVerb[c.shelf_color] ?? loc(c.name_ar, c.name_en)} <Icon name="arrow" size={14} /></span>;
            if (art) {
              return (
                <Link key={c.id} to={`/shelves/${c.slug}`} className={`spine-img ${art.tilt ? 'tilt' : ''}`} style={{ width: art.w, marginBottom: -art.drop }} aria-label={loc(c.name_ar, c.name_en)}>
                  {tip}
                  <img src={art.src} alt="" width={art.w} />
                  <small className="num" style={{ top: art.countTop }}>{count(c)} {count(c) === 1 ? t('كتاب') : t('كتاباً')}</small>
                </Link>
              );
            }
            return (
              <Link key={c.id} to={`/shelves/${c.slug}`} className="spine" style={{ ['--shelf' as string]: `var(--shelf-${c.shelf_color})`, height: heights[i % 4] }}>
                {tip}
                <span className="bands" aria-hidden="true" />
                <b>{loc(c.name_ar, c.name_en)}</b>
                <span className="bands" aria-hidden="true" />
                <small className="num">{count(c)} {t('كتاب')}</small>
              </Link>
            );
          })}
          <Link to="/new" className="lean lake" aria-label={t('وصل حديثاً')}><img src="/img/book-lake.png" alt="" /></Link>
          <Link to="/new" className="lean coffee" aria-label={t('وصل حديثاً')}><img src="/img/book-coffee.png" alt="" /></Link>
        </div>
        <div className="board" aria-hidden="true" />
      </div>
    </section>
  );
}

function BestCard({ book, rank }: { book: Book; rank: number }) {
  const add = useAddOrBrowse();
  const [qty, setQty] = useState(1);
  return (
    <article className="best-card">
      <div className="tx">
        {book.category_name && <span className="cat">{loc(book.category_name, book.category_name_en)}</span>}
        <h3><Link to={bookHref(book)}>{loc(book.title_ar, book.title_en)}</Link></h3>
        {book.author_name && <span className="au">{loc(book.author_name, book.author_name_en)}</span>}
        <span className="pr num">{kwd(book.final_price)}</span>
        <div className="row">
          {book.stock_status === 'out' ? (
            <Link to={bookHref(book)} className="btn btn-outline btn-sm">{t('أعلمني عند التوفر')}</Link>
          ) : (
            <>
              <QtyPill small value={qty} max={book.max_quantity || 1} onChange={setQty} />
              <Button size="sm" onClick={() => add(book, qty)}>{t('أضف إلى السلة')}</Button>
            </>
          )}
        </div>
      </div>
      <Link to={bookHref(book)} className="cv" aria-label={loc(book.title_ar, book.title_en)}><Cover3D src={book.cover_url} title={loc(book.title_ar, book.title_en)} shelf={book.shelf_color} /></Link>
      <span className="rank" aria-hidden="true">{arabicDigits[rank]}</span>
    </article>
  );
}

function QuoteBand({ book }: { book: Book & { description: string | null } }) {
  const lines = (book.description ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
  const two = lines.length > 1 && lines[0].length + lines[1].length < 60;
  const line = two ? <>{lines[0]}<br />{lines[1]}</> : lines[0] ?? '';
  return (
    <section className="quote-band">
      <div className="container">
        <div>
          <span className="eyebrow">{t('سطر من إصداراتنا')}</span>
          <blockquote>{isEn ? '“' : '«'}{line}{isEn ? '”' : '»'}</blockquote>
          <div className="src">{t('— من')} {book.shelf_color === 'poetry' ? t('ديوان') : t('كتاب')} {isEn ? '“' : '«'}{loc(book.title_ar, book.title_en)}{isEn ? '”' : '»'}{book.author_name ? t('، {0}', loc(book.author_name, book.author_name_en)) : ''}</div>
          <Link to={bookHref(book)} className="btn btn-cream">{t('تصفّح')} {book.shelf_color === 'poetry' ? t('الديوان') : t('الكتاب')}</Link>
        </div>
        <Link to={bookHref(book)} className="cv" aria-label={loc(book.title_ar, book.title_en)}><Cover3D src={book.cover_url} title={loc(book.title_ar, book.title_en)} author={loc(book.author_name, book.author_name_en)} shelf={book.shelf_color} /></Link>
      </div>
    </section>
  );
}

function OffersShelf({ books }: { books: Book[] }) {
  const add = useAddOrBrowse();
  return (
    <section className="home-section paper">
      <div className="container">
        <SectionHead title={t('عروض الرف')} sub={t('خصومات على كتب اخترناها لك — انظر البطاقة تحت كل كتاب')} to="/offers" />
        <div className="tag-shelf">
          {[...books.slice(0, 5), ...Array(Math.max(0, 5 - books.length)).fill(null)].map((b: Book | null, i) => {
            if (!b) return <div key={`empty-${i}`} aria-hidden="true"><div className="stand" /><div className="board" /></div>;
            const pct = Math.round((1 - Number(b.final_price) / Number(b.price)) * 100);
            return (
              <div key={b.id}>
                <div className="stand"><Link to={bookHref(b)} aria-label={loc(b.title_ar, b.title_en)}><Cover3D src={b.cover_url} title={loc(b.title_ar, b.title_en)} shelf={b.shelf_color} /></Link></div>
                <div className="board" aria-hidden="true" />
                <div className="price-tag">
                  <div className="pct">-{pct}%</div>
                  <div className="was num">{kwd(b.price)}</div>
                  <div className="now num">{kwd(b.final_price)}</div>
                  <div className="t">{loc(b.title_ar, b.title_en)}</div>
                  {b.stock_status !== 'out' && <button type="button" onClick={() => add(b)}><Icon name="bag" size={14} /> {t('أضف إلى السلة')}</button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Home() {
  useTitle(null);
  const home = useQuery({ queryKey: ['home'], queryFn: () => api<HomeData>('/home') });
  const cats = useCategories();
  const h = home.data;

  if (home.isLoading) return <div style={{ background: 'var(--navy)', minHeight: 600 }}><Spinner /></div>;
  if (home.error) return <div className="container page"><ErrorState error={home.error} retry={() => home.refetch()} /></div>;
  // While no book is published yet, show the design's sample content so the home page keeps its full layout.
  const sample = !h?.featured;
  const d = sample ? sampleHome : h!;

  const others = sample ? sampleHome.new_arrivals : [...d.bestsellers, ...d.new_arrivals].filter((b, i, all) => b.id !== d.featured!.id && all.findIndex((x) => x.id === b.id) === i);
  const best = (d.bestsellers.length ? d.bestsellers : d.new_arrivals).slice(0, 4);
  return (
    <>
      <Hero book={d.featured!} others={others.slice(0, 2)} />
      {cats.data && cats.data.length > 0 && <Shelves cats={cats.data} sample={sample} />}
      {best.length > 0 && (
        <section className="home-section white">
          <div className="container">
            <SectionHead title={t('الأكثر مبيعاً')} sub={t('ترتيب هذا الأسبوع في الكويت')} to="/bestsellers" />
            <div className="best-grid">{best.map((b, i) => <BestCard key={b.id} book={b} rank={i} />)}</div>
          </div>
        </section>
      )}
      {d.spotlight && <QuoteBand book={d.spotlight} />}
      {d.offers.length > 0 && <OffersShelf books={d.offers} />}
    </>
  );
}

export { shelfName };
