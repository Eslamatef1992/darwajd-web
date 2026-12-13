import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Icon } from './icons';
import type { Book, StockStatus } from '../api/types';
import { useCart } from '../cart/CartContext';
import { kwd } from '../lib/format';
import { Button, useToast } from './ui';
import { t, loc } from '../i18n';

export function BookCover({ src, title, shelf, className = '' }: { src?: string | null; title: string; shelf?: string | null; className?: string }) {
  return (
    <div className={`book-cover ${className}`} style={{ ['--shelf' as string]: `var(--shelf-${shelf ?? 'novels'})` }}>
      {src ? <img src={src} alt={t('غلاف {0}', title)} loading="lazy" /> : <div className="placeholder" aria-hidden="true">{title}</div>}
    </div>
  );
}

export function Price({ price, finalPrice, onSale, large }: { price: string; finalPrice: string; onSale?: boolean; large?: boolean }) {
  return (
    <span className={`price ${large ? 'lg' : ''}`}>
      <span className="now num">{kwd(finalPrice)}</span>
      {onSale && <span className="was num">{kwd(price)}</span>}
    </span>
  );
}

export function Stars({ value, count }: { value: number | null; count?: number }) {
  const v = Math.round(value ?? 0);
  return (
    <span className="row" style={{ gap: 6 }}>
      <span className="stars" aria-label={t('التقييم {0} من 5', value ?? 0)}>
        {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= v ? '' : 'off'}>★</span>)}
      </span>
      {count !== undefined && <span className="small muted">({count})</span>}
    </span>
  );
}

export const stockText: Record<StockStatus, string> = { in: t('متوفر'), low: t('كمية محدودة'), out: t('نفدت الكمية') };

export function StockStatusLabel({ status }: { status: StockStatus }) {
  return <span className={`stock ${status}`}>{stockText[status]}</span>;
}

export function QtyStepper({ value, max, onChange, min = 1 }: { value: number; max: number; min?: number; onChange: (n: number) => void }) {
  return (
    <div className="qty" role="group" aria-label={t('الكمية')}>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={t('زيادة')}>+</button>
      <span className="num" aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={t('إنقاص')}>−</button>
    </div>
  );
}

export const shelfName: Record<string, string> = { novels: t('روايات'), poetry: t('شعر ونصوص'), self_development: t('تطوير ذات'), english: 'English Books' };
const shelfVar = (c?: string | null) => ({ ['--shelf' as string]: `var(--shelf-${c ?? 'novels'})` });

/** Cover with a page edge and a cast shadow, as books stand on the shelves in the design. */
export function Cover3D({ src, title, shelf, author, className = '' }: { src?: string | null; title: string; shelf?: string | null; author?: string | null; className?: string }) {
  return (
    <div className={`cover-3d ${className}`} style={shelfVar(shelf)}>
      {src ? <img src={src} alt={t('غلاف {0}', title)} loading="lazy" /> : <div className="placeholder" aria-hidden="true">{title}{author && <small>{author}</small>}</div>}
    </div>
  );
}

export function SalePrice({ book }: { book: Book }) {
  const pct = book.on_sale ? Math.round((1 - Number(book.final_price) / Number(book.price)) * 100) : 0;
  return (
    <div className={`sale-price ${book.on_sale ? 'on' : ''}`}>
      <span className="now num">{kwd(book.final_price)}</span>
      {book.on_sale && <><span className="was num">{kwd(book.price)}</span><span className="off num">-{pct}%</span></>}
    </div>
  );
}

export function HeartButton({ bookId, active }: { bookId: number; active?: boolean }) {
  const { customer } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const favs = useQuery({ queryKey: ['account', 'favourites'], queryFn: () => api<Book[]>('/account/favourites'), enabled: !!customer, staleTime: 60_000 });
  const on = active ?? favs.data?.some((b) => b.id === bookId) ?? false;
  const m = useMutation({
    mutationFn: () => api(`/account/favourites/${bookId}`, { method: on ? 'DELETE' : 'PUT' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account', 'favourites'] });
      qc.invalidateQueries({ queryKey: ['book'] });
      toast(on ? t('أزيل من المفضلة') : t('أضيف إلى المفضلة'));
    },
  });
  return (
    <button type="button" className={`heart-btn ${on ? 'on' : ''}`} aria-pressed={on} aria-label={on ? t('إزالة من المفضلة') : t('أضف إلى المفضلة')}
      onClick={() => (customer ? m.mutate() : navigate(`/login?next=${encodeURIComponent(location.pathname)}`))}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"><path d="M12 20s-7-4.4-9.2-8.6C1.4 8.6 3 5 6.5 5c2 0 3.4 1.2 5.5 3.3C14.1 6.2 15.5 5 17.5 5 21 5 22.6 8.6 21.2 11.4 19 15.6 12 20 12 20z" /></svg>
    </button>
  );
}

export function QtyPill({ value, max, onChange, small }: { value: number; max: number; onChange: (n: number) => void; small?: boolean }) {
  return (
    <div className={`qty-pill ${small ? 'sm' : ''}`} role="group" aria-label={t('الكمية')}>
      <button type="button" className="plus" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={t('زيادة')}>+</button>
      <span className="num" aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={t('إنقاص')}>−</button>
    </div>
  );
}

/** A book standing on the blue shelf, with its details under the board. */
export function BookCard({ book, badge }: { book: Book; badge?: string }) {
  const { add } = useCart();
  const navigate = useNavigate();
  const href = book.sample ? '/books' : `/books/${book.slug}`;
  const out = book.stock_status === 'out';
  const tag = book.sample_badge === 'best' ? t('الأكثر مبيعاً') : book.sample_badge === 'new' ? t('جديد') : badge;
  return (
    <article className={`shelf-card ${out ? 'out' : ''}`} style={shelfVar(book.shelf_color)}>
      <div className="stand">
        <Link to={href} aria-label={loc(book.title_ar, book.title_en)}><Cover3D src={book.cover_url} title={loc(book.title_ar, book.title_en)} author={loc(book.author_name, book.author_name_en)} shelf={book.shelf_color} /></Link>
      </div>
      <div className="board" aria-hidden="true" />
      <div className="info">
        <div className="tags">
          {out ? <span className="badge soldout">{t('نفدت الكمية')}</span>
            : tag && <span className={`badge ${book.sample_badge === 'best' ? 'best' : 'new'}`}>{tag}</span>}
        </div>
        {book.category_name && <span className={`cat ${book.shelf_color === 'english' ? 'latin' : ''}`}>{book.shelf_color === 'english' ? 'English Books' : loc(book.category_name, book.category_name_en)}</span>}
        <Link to={href} className="title">{loc(book.title_ar, book.title_en)}</Link>
        {book.author_name && (book.author_slug && !book.sample ? <Link to={`/authors/${book.author_slug}`} className="author">{loc(book.author_name, book.author_name_en)}</Link> : <span className="author">{loc(book.author_name, book.author_name_en)}</span>)}
        <SalePrice book={book} />
        <div className="actions">
          {out
            ? <Link to={href} className="btn btn-outline btn-sm"><Icon name="bell" size={16} /> {t('نبهني عند التوفّر')}</Link>
            : <Button size="sm" onClick={() => (book.sample ? navigate('/books') : add(book))}><Icon name="bag" size={16} /> {t('أضف إلى السلة')}</Button>}
          {book.sample ? <Link to="/books" className="heart-btn" aria-label={t('المفضلة')}><Icon name="heart" size={18} /></Link> : <HeartButton bookId={book.id} />}
        </div>
      </div>
    </article>
  );
}

export function BookGrid({ books, badge, board }: { books: Book[]; badge?: (b: Book) => string | undefined; board?: string }) {
  return <div className={`shelf-grid ${board ? 'tinted' : ''}`} style={board ? { ['--board' as string]: board } : undefined}>{books.map((b) => <BookCard key={b.id} book={b} badge={badge?.(b)} />)}</div>;
}

export function BookGridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <div className="shelf-grid" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="shelf-card">
          <div className="stand"><div className="skeleton" style={{ width: '100%', maxWidth: 172, aspectRatio: '2/3' }} /></div>
          <div className="board" />
          <div className="info"><div className="skeleton" style={{ height: 18, width: '70%' }} /><div className="skeleton" style={{ height: 14, width: '40%', marginTop: 6 }} /></div>
        </div>
      ))}
    </div>
  );
}

/** One scrolling row of books on a shelf (related books, author rows). */
export function BookShelf({ books }: { books: Book[] }) {
  return <div className="scroller">{books.map((b) => <BookCard key={b.id} book={b} />)}</div>;
}
