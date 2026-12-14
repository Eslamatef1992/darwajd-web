import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { CSSProperties } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, type Page } from '../api/client';
import type { Author, AuthorSummary, Book, Category } from '../api/types';
import { useFollow } from '../components/social';
import { BookGrid, BookGridSkeleton } from '../components/books';
import { Crumbs, Empty, ErrorState, NotFoundBlock, Spinner, useTitle } from '../components/ui';
import { bookDiscount, booksCount } from '../lib/format';
import { useCategories } from '../lib/queries';
import { defaultBanner, sampleShelf } from '../lib/sampleHome';
import { Icon } from '../components/icons';
import { Dropdown } from '../components/Dropdown';
import { t, loc } from '../i18n';

const PAGE_SIZE = 8;

const sortOptions = [
  { id: 'newest', label: t('الأحدث') },
  { id: 'bestsellers', label: t('الأكثر مبيعاً') },
  { id: 'price_asc', label: t('السعر: من الأقل') },
  { id: 'price_desc', label: t('السعر: من الأعلى') },
  { id: 'rating', label: t('الأعلى تقييماً') },
  { id: 'title', label: t('الاسم') },
];

type Kind = 'shelf' | 'all' | 'bestsellers' | 'new' | 'offers' | 'search';

const fixed: Record<Exclude<Kind, 'shelf' | 'search'>, { title: string; sub: string; eyebrow: string; sort: string; flag?: 'bestseller' | 'new' | 'offer' }> = {
  all: { title: t('كل الكتب'), eyebrow: t('مكتبة وجد'), sub: t('كل ما على رفوفنا من روايات وشعر وتطوير ذات وكتب إنجليزية.'), sort: 'newest' },
  bestsellers: { title: t('الأكثر مبيعاً'), eyebrow: t('يُحدَّث أسبوعيًا'), sub: t('الكتب الأكثر طلبًا هذا الشهر. الترتيب حسب المبيعات الفعلية في وجد، وآخر تحديث يوم الأحد.'), sort: 'bestsellers', flag: 'bestseller' },
  new: { title: t('وصل حديثاً'), eyebrow: t('آخر إصدارات وجد'), sub: t('كتب صدرت خلال آخر 60 يومًا. ولكي لا يفوتك الجديد، تابع الكتّاب الذين تحبهم وسنُعلمك فور صدور أي جديد لهم.'), sort: 'newest', flag: 'new' },
  offers: { title: t('العروض'), eyebrow: t('لفترة محدودة'), sub: t('كتب مختارة بأسعار مخفّضة، اطلبها قبل أن تنفد.'), sort: 'newest', flag: 'offer' },
};

/** Banner copy and colour per shelf, as in the design. */
const shelfCopy: Record<string, { sub: string; bg: string; unit: string }> = {
  novels: { sub: t('حكايات من الكويت والخليج، عن البحر والبيوت القديمة والناس الذين لا ننساهم.'), bg: '#010f2a', unit: t('رواية') },
  poetry: { sub: t('قصائد ونصوص قصيرة تُقرأ في جلسة واحدة، عن الحب والبحر والحنين.'), bg: '#210c1a', unit: t('ديوان') },
  self_development: { sub: t('كتب عملية تساعدك على ترتيب يومك وأفكارك، بلغة قريبة منك.'), bg: '#a0400f', unit: t('كتاب') },
  english: { sub: t('روايات وكتب بالإنجليزية لكتّاب كويتيين وعرب.'), bg: '#1e1f0b', unit: t('كتاب') },
};

function Banner({ eyebrow, title, sub, bg, light, latin, art, full, chip }: { eyebrow: string; title: string; sub?: string; bg: string; light?: boolean; latin?: boolean; art?: string | null; full?: boolean; chip?: string }) {
  return (
    <div className={`page-banner ${light ? 'light' : ''} ${full ? 'full' : ''}`} style={{ ['--banner' as string]: bg } as CSSProperties}>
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

function SelectPill({ label, value, options, onChange, icon }: { label: string; value: string; options: { id: string; label: string }[]; onChange: (v: string) => void; icon?: 'user' }) {
  const current = options.find((o) => o.id === value);
  return (
    <Dropdown className="select-pill" ariaLabel={label} value={value} onChange={onChange} options={options.map((o) => ({ value: o.id, label: o.label }))}
      trigger={() => (
        <>
          {icon && <Icon name={icon} size={16} />}
          {icon && !value ? <span>{label}</span> : <span>{label}: {current?.label ?? t('الكل')}</span>}
          <Icon name="chevronDown" size={14} />
        </>
      )} />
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
  const sort = params.get('sort') ?? preset?.sort ?? (kind === 'shelf' ? 'bestsellers' : 'newest');
  const author = params.get('authors') ?? '';

  const title = kind === 'shelf' ? (category ? loc(category.name_ar, category.name_en) : undefined) : kind === 'search' ? t('نتائج البحث عن «{0}»', q) : preset!.title;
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
      query: { category: catSlug, search: kind === 'search' ? q : undefined, flag: preset?.flag, sort, page: pageParam, pageSize: PAGE_SIZE, authors: author || undefined },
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

  const real = books.data?.pages.flatMap((p) => p.data) ?? [];
  // An empty category with no filter shows the design's sample books so the page keeps its layout.
  const sample = kind === 'shelf' && !!category?.shelf_color && !!books.data && real.length === 0 && !author;
  const list = sample ? sampleShelf(category!.shelf_color!) : real;
  const total = sample ? list.length : books.data?.pages[0]?.total ?? 0;
  const copy = category ? shelfCopy[category.shelf_color] : undefined;
  const unit = copy?.unit ?? t('كتاب');
  const maxPct = kind === 'offers' ? Math.max(0, ...list.map((b) => bookDiscount(b))) : 0;
  const authorOptions = [{ id: '', label: t('الكل') }, ...(authors.data ?? []).map((a) => ({ id: a.slug, label: loc(a.name_ar, a.name_en) }))];

  return (
    <div className="container">
      <Crumbs items={[{ label: (kind === 'search' ? t('البحث') : kind === 'shelf' && category ? (category.shelf_color === 'english' ? 'English Books' : loc(category.name_ar, category.name_en)) : title) ?? '' }]} />

      {kind === 'shelf' && category && (
        <Banner eyebrow={t('رف')} title={category.shelf_color === 'english' ? 'English Books' : loc(category.name_ar, category.name_en)} latin={category.shelf_color === 'english'}
          sub={copy?.sub} bg={copy?.bg ?? 'var(--navy)'} art={category.banner_url || defaultBanner(category.shelf_color)} full={!category.banner_url} />
      )}
      {kind === 'all' && <Banner eyebrow={preset!.eyebrow} title={preset!.title} sub={preset!.sub} bg="var(--navy)" />}
      {kind === 'bestsellers' && <Banner eyebrow={preset!.eyebrow} title={preset!.title} sub={preset!.sub} bg="#0b1a3d" art="/img/banners/bestsellers.jpg" full
        chip={sort === 'bestsellers' && real[0] ? t('الأول هذا الشهر: «{0}»', loc(real[0].title_ar, real[0].title_en)) : undefined} />}
      {kind === 'new' && <Banner eyebrow={preset!.eyebrow} title={preset!.title} sub={preset!.sub} bg="#f7f1e6" light art="/img/banners/new.jpg" full />}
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
          {kind === 'shelf' && <SelectPill icon="user" label={t('الكاتب')} value={author} options={authorOptions} onChange={(v) => set('authors', v || null)} />}
          <SelectPill label={t('رتّب حسب')} value={sort} options={sortOptions} onChange={(v) => set('sort', v)} />
        </div>
      )}

      {books.isLoading && <BookGridSkeleton />}
      {books.error && <ErrorState error={books.error} retry={() => books.refetch()} />}
      {books.data && list.length === 0 && !sample && kind === 'shelf' && author && !author.includes(',') && category ? (
        <AuthorUnavailable slug={author} category={category} />
      ) : books.data && list.length === 0 && !sample && (
        kind === 'search'
          ? <Empty art="🔍" title={t('لم نجد نتائج')}><p>{t('جرّب كلمات أخرى أو ابحث باسم الكاتب.')}</p><Link to="/bestsellers" className="btn btn-outline">{t('تصفح الأكثر مبيعاً')}</Link></Empty>
          : <Empty title={t('لا توجد كتب هنا بعد')}>{(author || chipCategory) && <button type="button" className="btn btn-outline" onClick={() => setParams(new URLSearchParams())}>{t('إزالة التصفية')}</button>}</Empty>
      )}
      {list.length > 0 && <BookGrid books={list} badge={kind === 'new' ? () => t('جديد') : undefined} board={category?.shelf_color ? `var(--shelf-${category.shelf_color})` : undefined} />}
      {list.length > 0 && (
        <div className="load-more">
          <span>{t('عرضنا')} <b className="num">{list.length}</b> {t('من')} <b className="num">{total}</b> {unit === t('كتاب') ? t('كتاباً') : unit}</span>
          <span className="track"><b style={{ width: `${Math.min(100, (list.length / Math.max(total, 1)) * 100)}%` }} /></span>
          {books.hasNextPage && (
            <button type="button" className="btn btn-outline" onClick={() => books.fetchNextPage()} disabled={books.isFetchingNextPage}>
              {books.isFetchingNextPage ? <Spinner /> : t('حمّل المزيد من {0}', kind === 'shelf' && category ? (category.shelf_color === 'novels' ? t('الروايات') : category.shelf_color === 'poetry' ? t('الدواوين') : t('الكتب')) : t('الكتب'))}
            </button>
          )}
        </div>
      )}
      {kind === 'search' && !q && <Empty art="🔍" title={t('ابحث عن كتابك')}>{t('اكتب اسم الكتاب أو الكاتب في شريط البحث.')}</Empty>}
      <div style={{ height: 96 }} />
    </div>
  );
}

/** Shelf filtered by an author with nothing on it (03.ج): "غير متوفر", follow the author, and what is on the shelf now. */
function AuthorUnavailable({ slug, category }: { slug: string; category: Category }) {
  const author = useQuery({ queryKey: ['author', slug], queryFn: () => api<Author>(`/authors/${slug}`) });
  const a = author.data;
  const follow = useFollow(a);
  const shelfBooks = useQuery({
    queryKey: ['shelf-now', category.slug],
    queryFn: () => api<Page<Book>>('/books', { query: { category: category.slug, in_stock: true, sort: 'bestsellers', pageSize: 4 } }),
  });
  const now = shelfBooks.data?.data.length ? shelfBooks.data.data : sampleShelf(category.shelf_color).slice(0, 4);
  const plural = category.shelf_color === 'novels' ? t('روايات') : category.shelf_color === 'poetry' ? t('دواوين') : t('كتب');
  const his = category.shelf_color === 'novels' ? t('رواياته') : category.shelf_color === 'poetry' ? t('دواوينه') : t('كتبه');
  const name = a ? loc(a.name_ar, a.name_en) : '';
  return (
    <section className="author-empty">
      <Empty title={t('غير متوفر')}>
        {a && <p>{t('{0} {1} غير متوفرة حاليًا.', plural, name)}</p>}
        {a && (
          <div className="follow-box">
            <span>{a.upcoming_title_ar ? t('سنُعلمك فور توفّر {0} أو صدور «{1}».', his, loc(a.upcoming_title_ar, a.upcoming_title_en ?? null)) : t('سنُعلمك فور توفّر {0} أو صدور كتاب جديد له.', his)}</span>
            {follow.following
              ? <button type="button" className="btn btn-outline" onClick={follow.open}><Icon name="check" size={16} /> {t('تتابعه')}</button>
              : <button type="button" className="btn btn-primary" onClick={follow.open}><Icon name="bell" size={16} /> {t('تابعه')}</button>}
          </div>
        )}
      </Empty>
      <div className="sec-head"><div><h2>{t('{0} متوفرة الآن', plural)}</h2><p>{t('من الرف نفسه، لكتّاب آخرين')}</p></div></div>
      <BookGrid books={now} board={`var(--shelf-${category.shelf_color})`} />
      {follow.ui}
    </section>
  );
}
