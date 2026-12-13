import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, type Page } from '../api/client';
import type { AuthorSummary, Book } from '../api/types';
import { BookGrid, BookGridSkeleton } from '../components/books';
import { Empty, ErrorState, NotFoundBlock, Pagination, Select, useTitle } from '../components/ui';
import { booksCount } from '../lib/format';
import { useCategories } from '../lib/queries';

const sortOptions = [
  { id: 'newest', label: 'الأحدث' },
  { id: 'bestsellers', label: 'الأكثر مبيعاً' },
  { id: 'price_asc', label: 'السعر: من الأقل' },
  { id: 'price_desc', label: 'السعر: من الأعلى' },
  { id: 'rating', label: 'الأعلى تقييماً' },
  { id: 'title', label: 'الاسم' },
];

type Kind = 'shelf' | 'bestsellers' | 'new' | 'offers' | 'search';

const fixed: Record<Exclude<Kind, 'shelf' | 'search'>, { title: string; sub: string; sort: string; offers?: boolean }> = {
  bestsellers: { title: 'الأكثر مبيعاً', sub: 'الكتب التي يطلبها القراء أكثر من غيرها', sort: 'bestsellers' },
  new: { title: 'وصل حديثاً', sub: 'أحدث ما أضفناه إلى الرفوف', sort: 'newest' },
  offers: { title: 'العروض', sub: 'كتب بأسعار مخفضة لفترة محدودة', sort: 'newest', offers: true },
};

/** Shelf (category), bestsellers, new arrivals, offers and search results share this page. */
export function Listing({ kind }: { kind: Kind }) {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const cats = useCategories();
  const category = kind === 'shelf' ? cats.data?.find((c) => c.slug === slug) : undefined;
  const preset = kind !== 'shelf' && kind !== 'search' ? fixed[kind] : undefined;
  const q = params.get('q') ?? '';
  const page = Number(params.get('page') ?? 1);
  const sort = params.get('sort') ?? preset?.sort ?? 'newest';
  const author = params.get('authors') ?? '';
  const inStock = params.get('in_stock') === '1';

  const title = kind === 'shelf' ? category?.name_ar : kind === 'search' ? `نتائج البحث عن «${q}»` : preset!.title;
  useTitle(title);

  const authors = useQuery({
    queryKey: ['shelf-authors', slug],
    queryFn: () => api<(AuthorSummary & { book_count: number })[]>(`/categories/${slug}/authors`),
    enabled: kind === 'shelf' && !!slug,
  });
  const books = useQuery({
    queryKey: ['books', kind, slug, q, page, sort, author, inStock],
    queryFn: () => api<Page<Book>>('/books', {
      query: { category: kind === 'shelf' ? slug : undefined, search: kind === 'search' ? q : undefined, offers: preset?.offers, sort, page, pageSize: 24, authors: author || undefined, in_stock: inStock || undefined },
    }),
    enabled: kind !== 'search' || q.length > 0,
    placeholderData: keepPreviousData,
  });

  const set = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next);
  };

  if (kind === 'shelf' && cats.data && !category) return <div className="container page"><NotFoundBlock /></div>;
  const selectedAuthors = author ? author.split(',') : [];

  return (
    <>
      <div className="shelf-banner" style={{ ['--shelf' as string]: category ? `var(--shelf-${category.shelf_color})` : 'var(--blue-900)' }}>
        <div className="container">
          <nav className="crumbs" aria-label="المسار"><Link to="/">الرئيسية</Link> <span>‹</span> <span>{kind === 'search' ? 'البحث' : title}</span></nav>
          <h1>{title ?? '…'}</h1>
          <p>{kind === 'shelf' ? (books.data ? booksCount(books.data.total) : '') : preset?.sub ?? (books.data ? booksCount(books.data.total) : '')}</p>
        </div>
      </div>
      <div className="container">
        <div className="toolbar">
          {kind === 'shelf' && (authors.data ?? []).length > 1 && (
            <div className="row wrap" style={{ gap: 6 }}>
              <button type="button" className={`chip ${selectedAuthors.length === 0 ? 'active' : ''}`} onClick={() => set('authors', null)}>كل الكتّاب</button>
              {authors.data!.slice(0, 12).map((a) => {
                const on = selectedAuthors.includes(a.slug);
                return (
                  <button type="button" key={a.id} className={`chip ${on ? 'active' : ''}`} aria-pressed={on}
                    onClick={() => set('authors', (on ? selectedAuthors.filter((s) => s !== a.slug) : [...selectedAuthors, a.slug]).join(',') || null)}>
                    {a.name_ar} <span className="small muted">{a.book_count}</span>
                  </button>
                );
              })}
            </div>
          )}
          <span className="spacer" />
          <label className="check small"><input type="checkbox" checked={inStock} onChange={(e) => set('in_stock', e.target.checked ? '1' : null)} /> المتوفر فقط</label>
          <Select aria-label="ترتيب" value={sort} onChange={(e) => set('sort', e.target.value)}>
            {sortOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </Select>
        </div>

        {books.isLoading && <BookGridSkeleton />}
        {books.error && <ErrorState error={books.error} retry={() => books.refetch()} />}
        {books.data && books.data.data.length === 0 && (
          kind === 'search'
            ? <Empty art="🔍" title="لم نجد نتائج"><p>جرّب كلمات أخرى أو ابحث باسم الكاتب.</p><Link to="/bestsellers" className="btn btn-outline">تصفح الأكثر مبيعاً</Link></Empty>
            : <Empty title="لا توجد كتب هنا بعد">{(author || inStock) && <button type="button" className="btn btn-outline" onClick={() => setParams(new URLSearchParams())}>إزالة التصفية</button>}</Empty>
        )}
        {books.data && books.data.data.length > 0 && <BookGrid books={books.data.data} />}
        <Pagination page={books.data} onPage={(p) => { set('page', String(p)); window.scrollTo(0, 0); }} />
        {kind === 'search' && !q && <Empty art="🔍" title="ابحث عن كتابك">اكتب اسم الكتاب أو الكاتب في شريط البحث.</Empty>}
      </div>
    </>
  );
}
