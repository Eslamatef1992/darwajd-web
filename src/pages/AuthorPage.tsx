import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, type Page } from '../api/client';
import type { Author, AuthorSummary } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { BookGrid, Stars } from '../components/books';
import { Button, Empty, ErrorState, Field, Input, Modal, Pagination, Spinner, useTitle, useToast } from '../components/ui';
import { booksCount } from '../lib/format';
import { useDebounced } from '../lib/queries';
import { t, loc } from '../i18n';

function Avatar({ name, photo, small }: { name: string; photo: string | null; small?: boolean }) {
  return photo ? <img className={`avatar ${small ? 'sm' : ''}`} src={photo} alt={name} /> : <span className={`avatar ${small ? 'sm' : ''}`} aria-hidden="true">{name[0]}</span>;
}

export function AuthorPage() {
  const { slug = '' } = useParams();
  const { customer } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const author = useQuery({ queryKey: ['author', slug], queryFn: () => api<Author>(`/authors/${slug}`) });
  const [asking, setAsking] = useState(false);
  const [email, setEmail] = useState('');
  useTitle(author.data?.name_ar);
  const follow = useMutation({
    mutationFn: (e?: string) => api(`/authors/${slug}/follow`, { body: { email: e } }),
    onSuccess: () => {
      setAsking(false);
      qc.invalidateQueries({ queryKey: ['author', slug] });
      toast(t('ستصلك رسالة عند صدور كتاب جديد لهذا الكاتب'));
    },
  });
  const unfollow = useMutation({
    mutationFn: () => api(`/account/follows/${author.data!.id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['author', slug] }),
  });

  if (author.isLoading) return <Spinner />;
  if (author.error) return <div className="container page"><ErrorState error={author.error} /></div>;
  const a = author.data!;
  return (
    <div className="container">
      <div className="author-head">
        <Avatar name={loc(a.name_ar, a.name_en)} photo={a.photo_url} />
        <div style={{ flex: 1 }}>
          <h1>{loc(a.name_ar, a.name_en)}</h1>
          {a.name_en && <div className="muted">{a.name_en}</div>}
          <div className="small muted" style={{ margin: '6px 0 12px' }}>{booksCount(a.books.length)} · {a.follower_count} {t('متابع')}</div>
          {a.bio && <p style={{ maxWidth: 720, whiteSpace: 'pre-line' }}>{a.bio}</p>}
          {a.is_following
            ? <Button variant="outline" loading={unfollow.isPending} onClick={() => unfollow.mutate()}>{t('✓ تتابع هذا الكاتب')}</Button>
            : <Button loading={follow.isPending} onClick={() => (customer ? follow.mutate(undefined) : setAsking(true))}>{t('تابع الكاتب')}</Button>}
        </div>
      </div>
      <h2 style={{ marginBottom: 20 }}>{t('كتب')} {loc(a.name_ar, a.name_en)}</h2>
      {a.books.length ? <BookGrid books={a.books} /> : <Empty title={t('لا توجد كتب متاحة حالياً')} />}
      {a.reviews.length > 0 && (
        <section className="section">
          <h2 style={{ marginBottom: 12 }}>{t('ماذا يقول القراء')}</h2>
          {a.reviews.map((r) => (
            <div className="review" key={r.id}>
              <div className="row wrap"><b>{r.name}</b><Stars value={r.rating} /><span className="small muted">{t('عن')} <Link to={`/books/${r.book_slug}`}>{r.book_title}</Link></span></div>
              {r.body && <p style={{ marginTop: 6 }}>{r.body}</p>}
            </div>
          ))}
        </section>
      )}
      {asking && (
        <Modal title={t('تابع {0}', a.name_ar)} onClose={() => setAsking(false)}>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); follow.mutate(email); }}>
            <p className="muted">{t('نرسل لك بريداً عند صدور كتاب جديد. أو')} <Link to={`/login?next=/authors/${slug}`}>{t('سجّل الدخول')}</Link> {t('لمتابعة كتّابك من حسابك.')}</p>
            <Field label={t('البريد الإلكتروني')}><Input type="email" ltr required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            {follow.error && <div className="alert alert-error">{(follow.error as Error).message}</div>}
            <Button type="submit" loading={follow.isPending}>{t('متابعة')}</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}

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
