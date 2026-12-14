import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, type Page } from '../api/client';
import type { Author, AuthorSummary, Book } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { BookGrid } from '../components/books';
import { Icon } from '../components/icons';
import { Initial, LoginToReview, ReviewCard, ReviewModal, UpcomingCard, useFollow } from '../components/social';
import { Crumbs, Empty, ErrorState, Input, Pagination, Spinner, useTitle, useToast } from '../components/ui';
import { booksCount } from '../lib/format';
import { useDebounced } from '../lib/queries';
import { isEn, t, loc } from '../i18n';

function Avatar({ name, photo, small }: { name: string; photo: string | null; small?: boolean }) {
  return photo ? <img className={`avatar ${small ? 'sm' : ''}`} src={photo} alt={name} /> : <span className={`avatar ${small ? 'sm' : ''}`} aria-hidden="true">{name[0]}</span>;
}

export function AuthorPage() {
  const { slug = '' } = useParams();
  const { customer } = useAuth();
  const toast = useToast();
  const author = useQuery({ queryKey: ['author', slug], queryFn: () => api<Author>(`/authors/${slug}`) });
  const a = author.data;
  const name = a ? loc(a.name_ar, a.name_en) : '';
  useTitle(name || undefined);
  const follow = useFollow(a);
  const [writing, setWriting] = useState(false);
  const [allReviews, setAllReviews] = useState(false);
  const shelf = a?.books[0]?.shelf_color ?? 'novels';
  const others = useQuery({
    queryKey: ['author-others', slug],
    queryFn: () => api<Page<Book>>('/books', { query: { sort: 'bestsellers', pageSize: 4 } }),
    enabled: !!a && a.books.length === 0,
  });

  if (author.isLoading) return <Spinner />;
  if (author.error || !a) return <div className="container page"><ErrorState error={author.error} /></div>;
  const kindPlural = shelf === 'poetry' ? t('دواوينه') : shelf === 'novels' ? t('رواياته') : t('كتبه');
  const timeline = [...a.books].sort((x, y) => (x.published_year ?? new Date(x.created_at).getFullYear()) - (y.published_year ?? new Date(y.created_at).getFullYear()) || x.id - y.id);
  const upcomingYear = a.upcoming_note?.match(/\d{4}/)?.[0];
  const bio = loc(a.bio ?? '', a.bio_en ?? null);
  const initials = a.follower_initials ?? [];
  const reviews = allReviews ? a.reviews : a.reviews.slice(0, 2);

  return (
    <>
      <div className="container"><Crumbs items={[{ label: name }]} /></div>
      <section className="author-hero">
        <div className="container author-hero-inner">
          <div className="arch">{a.photo_url ? <img src={a.photo_url} alt={name} /> : <Initial name={name} />}</div>
          <div className="author-main">
            <h1>{name}</h1>
            {bio && <p className="bio">{bio}</p>}
            <div className="author-stats">
              <div><b className="num">{a.books.length}</b><small>{t('كتب')}</small></div>
              {a.rating != null && <div><b className="num">{a.rating.toFixed(1)}</b><small>{t('متوسط آراء القرّاء')}</small></div>}
            </div>
            <div className="author-actions">
              {follow.following
                ? <button type="button" className="btn follow-btn on" onClick={follow.open}><Icon name="check" size={18} /> {t('تتابعه')}</button>
                : <button type="button" className="btn follow-btn" onClick={follow.open}><Icon name="bell" size={18} /> {t('تابع {0}', name)}</button>}
              {(a.follower_count > 0 || follow.following) && (
                <span className="followers">
                  <span className="stack">{follow.following && <i className="me">{(customer?.name ?? 'أ')[0]}</i>}{initials.map((c, i) => <i key={i}>{c}</i>)}</span>
                  {follow.following ? t('أنت و{0} قارئًا تتابعونه', nf.format(Math.max(0, a.follower_count - (a.is_following ? 1 : 0)))) : t('{0} قارئًا يتابعونه', nf.format(a.follower_count))}
                </span>
              )}
            </div>
          </div>
          <UpcomingCard a={a} />
        </div>
      </section>

      <div className="container">
        {a.books.length > 0 ? (
          <section className="home-section">
            <div className="sec-head"><div><h2>{t('مسيرته مع وجد')}</h2><p>{t('من أول رواية حتى اليوم، والقادمة في الطريق')}</p></div></div>
            <ol className="timeline">
              {timeline.map((b) => (
                <li key={b.id} style={{ ['--dot' as string]: `var(--shelf-${b.shelf_color ?? 'novels'})` }}>
                  <Link to={`/books/${b.slug}`} className="tl-cover">{b.cover_url ? <img src={b.cover_url} alt="" /> : <span className="ph" />}</Link>
                  <i className="dot" />
                  <b className="num">{b.published_year ?? new Date(b.created_at).getFullYear()}</b>
                  <Link to={`/books/${b.slug}`} className="tl-title">{loc(b.title_ar, b.title_en)}</Link>
                </li>
              ))}
              {a.upcoming_title_ar && (
                <li className="upcoming">
                  <span className="tl-cover">{a.upcoming_cover_url ? <img src={a.upcoming_cover_url} alt="" /> : <span className="ph" />}</span>
                  <i className="dot" />
                  <b className="num">{upcomingYear ?? t('قريباً')}</b>
                  <span className="tl-title">{isEn ? `“${loc(a.upcoming_title_ar, a.upcoming_title_en ?? null)}”` : `«${a.upcoming_title_ar}»`}</span>
                </li>
              )}
            </ol>
          </section>
        ) : (
          <section className="author-empty">
            <Empty title={t('غير متوفر')}>
              <p>{t('{0} {1} غير متوفرة حاليًا.', kindPlural === t('كتبه') ? t('كتب') : kindPlural === t('دواوينه') ? t('دواوين') : t('روايات'), name)}</p>
              <div className="follow-box">
                <span>{t('سنُعلمك فور توفّر {0} أو صدور كتاب جديد له.', kindPlural)}</span>
                {follow.following
                  ? <button type="button" className="btn btn-outline" onClick={follow.open}><Icon name="check" size={16} /> {t('تتابعه')}</button>
                  : <button type="button" className="btn btn-primary" onClick={follow.open}><Icon name="bell" size={16} /> {t('تابعه')}</button>}
              </div>
            </Empty>
            {(others.data?.data.length ?? 0) > 0 && (
              <>
                <div className="sec-head"><div><h2>{t('كتب متوفرة الآن')}</h2><p>{t('من الرف نفسه، لكتّاب آخرين')}</p></div></div>
                <BookGrid books={others.data!.data} />
              </>
            )}
          </section>
        )}

        {a.books.length > 0 && (
          <section className="author-reviews">
            <div className="ar-head">
              <h2>{t('آراء القرّاء في {0}', kindPlural)}</h2>
              <span className="spacer" />
              {a.review_count ? <span className="ar-score"><span className="star">★</span> <b className="num">{a.rating?.toFixed(1)}</b> · {t('من {0} رأي', nf.format(a.review_count))}</span> : null}
              <button type="button" className="btn btn-outline" onClick={() => setWriting(true)}><Icon name="star" size={18} /> {t('اكتب رأيك')}</button>
            </div>
            <div className="reward-bar"><Icon name="star" size={18} /> {t('اكتب رأيك في أي كتاب. وإن كنت اشتريته من وجد، تحصل على خصم 5% على طلبك القادم.')} <span className="reward-pill">{t('خصم 5%')}</span></div>
            {a.reviews.length === 0
              ? <p className="muted">{t('لا توجد آراء بعد. كن أول من يكتب رأيه.')}</p>
              : (
                <div className="review-grid">
                  {reviews.map((r) => (
                    <div key={r.id}>
                      <Link to={`/books/${r.book_slug}`} className="about-book">{t('عن')} {isEn ? `“${loc(r.book_title ?? '', r.book_title_en ?? null)}”` : `«${r.book_title}»`}</Link>
                      <ReviewCard review={r} />
                    </div>
                  ))}
                </div>
              )}
            {a.reviews.length > 2 && !allReviews && (
              <button type="button" className="link-btn more" onClick={() => setAllReviews(true)}>{t('عرض كل الآراء ({0})', nf.format(a.review_count ?? a.reviews.length))} <Icon name="arrow" size={16} /></button>
            )}
          </section>
        )}
      </div>

      {writing && (customer
        ? <ReviewModal books={a.books} subtitle={a.books.length === 1 ? `${isEn ? '' : 'عن '}«${loc(a.books[0].title_ar, a.books[0].title_en)}» — ${name}` : t('عن {0} {1}', kindPlural, name)} onClose={() => setWriting(false)}
            onDone={(reward) => toast(reward ? t('شكراً! نُشر رأيك. كود خصمك 5%: {0}', reward.code) : t('شكراً! نُشر رأيك'))} />
        : <LoginToReview onClose={() => setWriting(false)} />)}
      {follow.ui}
    </>
  );
}

const nf = new Intl.NumberFormat('en-US');

export function AuthorsPage() {
  useTitle(t('الكتّاب'));
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const q = useDebounced(search, 300);
  const page = Number(params.get('page') ?? 1);
  const authors = useQuery({
    queryKey: ['authors', q, page],
    queryFn: () => api<Page<AuthorSummary>>('/authors', { query: { search: q, page, pageSize: 48 } }),
    placeholderData: keepPreviousData,
  });
  return (
    <div className="container page">
      <div className="page-title"><h1>{t('الكتّاب')}</h1></div>
      <Input placeholder={t('ابحث عن كاتب')} value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 360, marginBottom: 24 }} aria-label={t('ابحث عن كاتب')} />
      {authors.isLoading && <Spinner />}
      {authors.data?.data.length === 0 && <Empty title={t('لا يوجد كتّاب بهذا الاسم')} />}
      <div className="list-grid">
        {authors.data?.data.map((a) => (
          <Link key={a.id} to={`/authors/${a.slug}`} className="card contact-channel">
            <Avatar name={loc(a.name_ar, a.name_en)} photo={a.photo_url} small />
            <div><b>{loc(a.name_ar, a.name_en)}</b><div className="small muted">{booksCount(Number(a.book_count ?? 0))}</div></div>
          </Link>
        ))}
      </div>
      <Pagination page={authors.data} onPage={(p) => setParams({ page: String(p) })} />
    </div>
  );
}
