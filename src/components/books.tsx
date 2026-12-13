import { Link } from 'react-router-dom';
import type { Book, StockStatus } from '../api/types';
import { useCart } from '../cart/CartContext';
import { kwd } from '../lib/format';
import { Badge, Button } from './ui';

export function BookCover({ src, title, shelf, className = '' }: { src?: string | null; title: string; shelf?: string | null; className?: string }) {
  return (
    <div className={`book-cover ${className}`} style={{ ['--shelf' as string]: `var(--shelf-${shelf ?? 'novels'})` }}>
      {src ? <img src={src} alt={`غلاف ${title}`} loading="lazy" /> : <div className="placeholder" aria-hidden="true">{title}</div>}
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
      <span className="stars" aria-label={`التقييم ${value ?? 0} من 5`}>
        {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= v ? '' : 'off'}>★</span>)}
      </span>
      {count !== undefined && <span className="small muted">({count})</span>}
    </span>
  );
}

export const stockText: Record<StockStatus, string> = { in: 'متوفر', low: 'كمية محدودة', out: 'نفدت الكمية' };

export function StockStatusLabel({ status }: { status: StockStatus }) {
  return <span className={`stock ${status}`}>{stockText[status]}</span>;
}

export function QtyStepper({ value, max, onChange, min = 1 }: { value: number; max: number; min?: number; onChange: (n: number) => void }) {
  return (
    <div className="qty" role="group" aria-label="الكمية">
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="زيادة">+</button>
      <span className="num" aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="إنقاص">−</button>
    </div>
  );
}

export function BookCard({ book }: { book: Book }) {
  const { add } = useCart();
  return (
    <article className="book-card">
      <div className="tags">
        {book.on_sale && <Badge tone="red">خصم</Badge>}
        {book.stock_status === 'out' && <Badge tone="gray">نفدت</Badge>}
      </div>
      <Link to={`/books/${book.slug}`} className="cover-link" aria-label={book.title_ar}>
        <BookCover src={book.cover_url} title={book.title_ar} shelf={book.shelf_color} />
      </Link>
      <Link to={`/books/${book.slug}`} className="title">{book.title_ar}</Link>
      {book.author_name && (book.author_slug ? <Link to={`/authors/${book.author_slug}`} className="author">{book.author_name}</Link> : <span className="author">{book.author_name}</span>)}
      {book.review_count > 0 && <Stars value={book.rating} count={book.review_count} />}
      <Price price={book.price} finalPrice={book.final_price} onSale={book.on_sale} />
      <div className="add">
        {book.stock_status === 'out'
          ? <Link to={`/books/${book.slug}`} className="btn btn-outline btn-sm btn-block">أعلمني عند توفره</Link>
          : <Button size="sm" block onClick={() => add(book)}>أضف إلى السلة</Button>}
      </div>
    </article>
  );
}

export function BookGrid({ books }: { books: Book[] }) {
  return <div className="book-grid">{books.map((b) => <BookCard key={b.id} book={b} />)}</div>;
}

export function BookGridSkeleton({ n = 10 }: { n?: number }) {
  return (
    <div className="book-grid" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="book-card">
          <div className="skeleton" style={{ aspectRatio: '2/3' }} />
          <div className="skeleton" style={{ height: 20, width: '80%' }} />
          <div className="skeleton" style={{ height: 14, width: '50%' }} />
        </div>
      ))}
    </div>
  );
}

/** Horizontal shelf of books with a wooden board underneath. */
export function BookShelf({ books }: { books: Book[] }) {
  return (
    <>
      <div className="scroller">{books.map((b) => <BookCard key={b.id} book={b} />)}</div>
      <div className="shelf-board" aria-hidden="true" />
    </>
  );
}
