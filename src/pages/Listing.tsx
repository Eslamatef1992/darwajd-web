import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { CSSProperties } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, type Page } from '../api/client';
import type { AuthorSummary, Book, Category } from '../api/types';
import { BookGrid, BookGridSkeleton } from '../components/books';
import { Empty, ErrorState, NotFoundBlock, Spinner, useTitle } from '../components/ui';
import { booksCount } from '../lib/format';
import { useCategories } from '../lib/queries';
import { t, loc } from '../i18n';

const PAGE_SIZE = 12;

const sortOptions = [
  { id: 'newest', label: t('الأحدث') },
  { id: 'bestsellers', label: t('الأكثر مبيعاً') },
  { id: 'price_asc', label: t('السعر: من الأقل') },
  { id: 'price_desc', label: t('السعر: من الأعلى') },
  { id: 'rating', label: t('الأعلى تقييماً') },
  { id: 'title', label: t('الاسم') },
];

type Kind = 'shelf' | 'all' | 'bestsellers' | 'new' | 'offers' | 'search';

const fixed: Record<Exclude<Kind, 'shelf' | 'search'>, { title: string; sub: string; eyebrow: string; sort: string; offers?: boolean }> = {
  all: { title: t('كل الكتب'), eyebrow: t('مكتبة وجد'), sub: t('كل ما على رفوفنا من روايات وشعر وتطوير ذات وكتب إنجليزية.'), sort: 'newest' },
  bestsellers: { title: t('الأكثر مبيعاً'), eyebrow: t('اختيارات القراء'), sub: t('الكتب التي يطلبها القراء في الكويت أكثر من غيرها هذا الشهر.'), sort: 'bestsellers' },
  new: { title: t('وصل حديثاً'), eyebrow: t('آخر إصدارات وجد'), sub: t('أحدث ما وصل إلى رفوفنا من روايات وشعر وكتب، أول بأول.'), sort: 'newest' },
  offers: { title: t('العروض'), eyebrow: t('لفترة محدودة'), sub: t('كتب مختارة بأسعار مخفّضة، اطلبها قبل أن تنفد.'), sort: 'newest', offers: true },
};

/** Banner copy and colour per shelf, as in the design. */
const shelfCopy: Record<string, { sub: string; bg: string; unit: string }> = {
  novels: { sub: t('حكايات من الكويت والخليج، عن البحر والبيوت القديمة والناس الذين لا ننساهم.'), bg: '#1b2c4d', unit: t('رواية') },
  poetry: { sub: t('قصائد ونصوص قصيرة تُقرأ في جلسة واحدة، عن الحب والبحر والحنين.'), bg: '#4a2a45', unit: t('ديوان') },
  self_development: { sub: t('كتب عملية تساعدك على ترتيب يومك وأفكارك، بلغة قريبة منك.'), bg: '#8a4a1f', unit: t('كتاب') },
  english: { sub: t('روايات وكتب بالإنجليزية لكتّاب كويتيين وعرب.'), bg: '#3c4126', unit: t('كتاب') },
};

function Banner({ eyebrow, title, sub, bg, light, latin, art, chip }: { eyebrow: string; title: string; sub?: string; bg: string; light?: boolean; latin?: boolean; art?: string | null; chip?: string }) {
  return (
    <div className={`page-banner ${light ? 'light' : ''}`} style={{ ['--banner' as string]: bg } as CSSProperties}>
      {art ? <div className="art" style={{ backgroundImage: `url(${art})` }} /> : (
        <div className="art deco" aria-hidden="true">{[180, 230, 150, 260, 200, 170].map((h, i) => <i key={i} style={{ height: h }} />)}</div>
      )}
      <div className="text">
        <span className="eyebrow">{eyebrow}</span>
        <h1 className={latin ? 'latin' : ''}>{title}</h1>
        {sub && <p>{sub}</p>}
        {chip && <span className="banner-chip">{chip}</span>}
      </div>
    </div>
  );
}

function SelectPill({ label, value, options, onChange }: { label: string; value: string; options: { id: string; label: string }[]; onChange: (v: string) => void }) {
  const current = options.find((o) => o.id === value);
  return (
    <label className="select-pill">
      <span className="muted">{label}:</span> <b style={{ fontWeight: 500 }}>{current?.label ?? t('الكل')}</b>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** Shelf (category), bestsellers, new arrivals, offers and search results share this page. */
export function Listing({ kind }: { kind: Kind }) {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const cats = useCategories();
  const preset = kind !== 'shelf' && kind !== 'search' ? fixed[kind] : undefined;
  const chipCategory = params.get('category') ?? '';
  const category: Category | undefined = kind === 'shelf' ? cats.data?.find((c) => c.slug === slug) : undefined;
  const catSlug = kind === 'shelf' ? slug : chipCategory || undefined;
  const q = params.get('q') ?? '';
  const sort = params.get('sort') ?? preset?.sort ?? 'newest';
  const author = params.get('authors') ?? '';

  const title = kind === 'shelf' ? category?.name_ar : kind === 'search' ? t('نتائج البحث عن «{0}»', q) : preset!.title;
  useTitle(title);

  const authors = useQuery({
    queryKey: ['shelf-authors', slug],
    queryFn: () => api<(AuthorSummary & { book_count: number })[]>(`/categories/${slug}/authors`),
    enabled: kind === 'shelf' && !!slug,
  });
  const books = useInfiniteQuery({
    queryKey: ['books', kind, catSlug, q, sort, author],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api<Page<Book>>('/books', {
      query: { category: catSlug, search: kind === 'search' ? q : undefined, offers: preset?.offers, sort, page: pageParam, pageSize: PAGE_SIZE, authors: author || undefined },
    }),
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    enabled: kind !== 'search' || q.length > 0,
    placeholderData: keepPreviousData,
  });

  const set = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  if (kind === 'shelf' && cats.data && !category) return <div className="container page"><NotFoundBlock /></div>;

  const list = books.data?.pages.flatMap((p) => p.data) ?? [];
  const total = books.data?.pages[0]?.total ?? 0;
  const copy = category ? shelfCopy[category.shelf_color] : undefined;
  const unit = copy?.unit ?? t('كتاب');
  const maxPct = kind === 'offers' ? Math.max(0, ...list.map((b) => Math.round((1 - Number(b.final_price) / Number(b.price)) * 100))) : 0;
  const authorOptions = [{ id: '', label: t('الكل') }, ...(authors.data ?? []).map((a) => ({ id: a.slug, label: a.name_ar }))];

  return (
    <div className="container">
      <nav className="crumbs" aria-label={t('المسار')}>
        <Link to="/">{t('الرئيسية')}</Link><span>/</span>
        {kind === 'shelf' && <><span>{t('الأقسام')}</span><span>/</span></>}
        <span>{kind === 'search' ? t('البحث') : title}</span>
      </nav>

      {kind === 'shelf' && category && (
        <Banner eyebrow={t('رف')} title={category.shelf_color === 'english' ? 'English Books' : category.name_ar} latin={category.shelf_color === 'english'}
          sub={copy?.sub} bg={copy?.bg ?? 'var(--navy)'} art={category.banner_url} />
      )}
      {kind === 'all' && <Banner eyebrow={preset!.eyebrow} title={preset!.title} sub={preset!.sub} bg="var(--navy)" />}
      {kind === 'bestsellers' && <Banner eyebrow={preset!.eyebrow} title={preset!.title} sub={preset!.sub} bg="var(--navy)" />}
      {kind === 'new' && <Banner eyebrow={preset!.eyebrow} title={preset!.title} sub={preset!.sub} bg="#f6edd8" light />}
      {kind === 'offers' && <Banner eyebrow={preset!.eyebrow} title={preset!.title} sub={preset!.sub} bg="#7a1f1f" chip={maxPct > 0 ? t('خصومات حتى {0}%', maxPct) : undefined} />}
      {kind === 'search' && <div className="page-title" style={{ marginTop: 8 }}><h1>{q ? title : t('البحث')}</h1></div>}

      {(kind === 'new' || kind === 'offers' || kind === 'all') && (cats.data ?? []).length > 0 && (
        <div className="row wrap" style={{ gap: 8, marginTop: 32 }}>
          <button type="button" className={`chip-sm ${!chipCategory ? 'active' : ''}`} onClick={() => set('category', null)}>{t('الكل')}</button>
          {cats.data!.map((c) => (
            <button type="button" key={c.id} className={`chip-sm ${chipCategory === c.slug ? 'active' : ''}`} onClick={() => set('category', c.slug)}>{loc(c.name_ar, c.name_en)}</button>
          ))}
        </div>
      )}

      {(kind !== 'search' || q) && (
        <div className="list-toolbar" style={kind === 'new' || kind === 'offers' || kind === 'all' ? { marginTop: 20 } : undefined}>
          <span className="count">{books.data ? (kind === 'shelf' ? `${total} ${unit}` : booksCount(total)) : ''}</span>
          {kind === 'shelf' && authorOptions.length > 2 && <SelectPill label={t('الكاتب')} value={author} options={authorOptions} onChange={(v) => set('authors', v || null)} />}
          <SelectPill label={t('رتّب حسب')} value={sort} options={sortOptions} onChange={(v) => set('sort', v)} />
        </div>
      )}

      {books.isLoading && <BookGridSkeleton />}
      {books.error && <ErrorState error={books.error} retry={() => books.refetch()} />}
      {books.data && list.length === 0 && (
        kind === 'search'
          ? <Empty art="🔍" title={t('لم نجد نتائج')}><p>{t('جرّب كلمات أخرى أو ابحث باسم الكاتب.')}</p><Link to="/bestsellers" className="btn btn-outline">{t('تصفح الأكثر مبيعاً')}</Link></Empty>
          : <Empty title={t('لا توجد كتب هنا بعد')}>{(author || chipCategory) && <button type="button" className="btn btn-outline" onClick={() => setParams(new URLSearchParams())}>{t('إزالة التصفية')}</button>}</Empty>
      )}
      {list.length > 0 && <BookGrid books={list} badge={kind === 'new' ? () => t('جديد') : undefined} />}
      {list.length > 0 && (
        <div className="load-more">
          <span>{t('عرضنا')} <b className="num">{list.length}</b> {t('من')} <b className="num">{total}</b> {unit === t('كتاب') ? t('كتاباً') : unit}</span>
          <span className="track"><b style={{ width: `${Math.min(100, (list.length / Math.max(total, 1)) * 100)}%` }} /></span>
          {books.hasNextPage && (
            <button type="button" className="btn btn-outline" onClick={() => books.fetchNextPage()} disabled={books.isFetchingNextPage}>
              {books.isFetchingNextPage ? <Spinner /> : `حمّل المزيد من ${kind === 'shelf' && category ? (category.shelf_color === 'novels' ? t('الروايات') : category.shelf_color === 'poetry' ? t('الدواوين') : t('الكتب')) : t('الكتب')}`}
            </button>
          )}
        </div>
      )}
      {kind === 'search' && !q && <Empty art="🔍" title={t('ابحث عن كتابك')}>{t('اكتب اسم الكتاب أو الكاتب في شريط البحث.')}</Empty>}
      <div style={{ height: 96 }} />
    </div>
  );
}
