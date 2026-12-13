import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, api } from '../../api/client';
import type { Address, AddressInput, AuthorSummary, Book } from '../../api/types';
import { AddressFields, cleanAddress, emptyAddress } from '../../components/AddressForm';
import { BookCover, BookGrid, Stars } from '../../components/books';
import { Icon } from '../../components/icons';
import { Badge, Button, Empty, Field, Input, Modal, Spinner, useTitle, useToast } from '../../components/ui';
import { addressLine, booksCount, dateOnly } from '../../lib/format';

export function Addresses() {
  useTitle('العناوين');
  const qc = useQueryClient();
  const toast = useToast();
  const list = useQuery({ queryKey: ['account', 'addresses'], queryFn: () => api<Address[]>('/account/addresses') });
  const [editing, setEditing] = useState<{ id?: number; value: AddressInput; is_default: boolean } | null>(null);
  const [deleting, setDeleting] = useState<Address | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ['account', 'addresses'] });
  const save = useMutation({
    mutationFn: () => api(editing!.id ? `/account/addresses/${editing!.id}` : '/account/addresses', { method: editing!.id ? 'PUT' : 'POST', body: { ...cleanAddress(editing!.value), is_default: editing!.is_default } }),
    onSuccess: () => { refresh(); setEditing(null); toast('تم حفظ العنوان'); },
  });
  const del = useMutation({
    mutationFn: (id: number) => api(`/account/addresses/${id}`, { method: 'DELETE' }),
    onSuccess: () => { refresh(); setDeleting(null); },
  });
  const errs = save.error instanceof ApiError ? save.error.fieldErrors() : {};
  return (
    <div>
      <div className="row" style={{ marginBottom: 16 }}><h3>عناويني</h3><span className="spacer" /><Button size="sm" onClick={() => setEditing({ value: emptyAddress, is_default: false })}><Icon name="plus" size={16} /> عنوان جديد</Button></div>
      {list.isLoading && <Spinner />}
      {list.data?.length === 0 && <Empty art="📍" title="لا توجد عناوين محفوظة">أضف عنواناً لتسريع طلباتك القادمة.</Empty>}
      <div className="list-grid">
        {list.data?.map((a) => (
          <div key={a.id} className="card address-card">
            <div className="row"><b>{a.label || 'عنوان'}</b>{!!a.is_default && <Badge tone="blue">الافتراضي</Badge>}</div>
            <div className="small">{addressLine(a)}</div>
            {a.notes && <div className="small muted">{a.notes}</div>}
            <div className="row" style={{ marginTop: 8 }}>
              <Button variant="ghost" size="sm" onClick={() => { const { id, is_default, ...value } = a; setEditing({ id, value, is_default: !!is_default }); }}><Icon name="edit" size={16} /> تعديل</Button>
              <Button variant="ghost" size="sm" onClick={() => setDeleting(a)}><Icon name="trash" size={16} /> حذف</Button>
            </div>
          </div>
        ))}
      </div>
      {editing && (
        <Modal title={editing.id ? 'تعديل العنوان' : 'عنوان جديد'} onClose={() => setEditing(null)}>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
            <Field label="اسم العنوان (اختياري)" hint="مثل: البيت، العمل" htmlFor="a-label"><Input id="a-label" value={editing.value.label ?? ''} onChange={(e) => setEditing({ ...editing, value: { ...editing.value, label: e.target.value } })} /></Field>
            <AddressFields value={editing.value} onChange={(value) => setEditing({ ...editing, value })} errors={errs} />
            <label className="check"><input type="checkbox" checked={editing.is_default} onChange={(e) => setEditing({ ...editing, is_default: e.target.checked })} /> اجعله العنوان الافتراضي</label>
            {save.error && !Object.keys(errs).length && <div className="alert alert-error">{save.error.message}</div>}
            <Button type="submit" loading={save.isPending}>حفظ العنوان</Button>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal title="حذف العنوان" onClose={() => setDeleting(null)} footer={<><Button variant="ghost" onClick={() => setDeleting(null)}>إلغاء</Button><Button variant="danger" loading={del.isPending} onClick={() => del.mutate(deleting.id)}>حذف</Button></>}>
          <p>{addressLine(deleting)}</p>
        </Modal>
      )}
    </div>
  );
}

export function Favourites() {
  useTitle('المفضلة');
  const list = useQuery({ queryKey: ['account', 'favourites'], queryFn: () => api<Book[]>('/account/favourites') });
  if (list.isLoading) return <Spinner />;
  if (!list.data?.length) return <Empty art="♡" title="لا توجد كتب في المفضلة"><p>اضغط على القلب في صفحة أي كتاب لحفظه هنا.</p><Link to="/" className="btn btn-primary">تصفح الكتب</Link></Empty>;
  return <BookGrid books={list.data} />;
}

export function FollowedAuthors() {
  useTitle('كتّاب أتابعهم');
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['account', 'follows'], queryFn: () => api<(AuthorSummary & { book_count: number })[]>('/account/follows') });
  const unfollow = useMutation({
    mutationFn: (id: number) => api(`/account/follows/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['account', 'follows'] }),
  });
  if (list.isLoading) return <Spinner />;
  if (!list.data?.length) return <Empty art="✍️" title="لا تتابع أي كاتب بعد"><p>تابع كتّابك المفضلين لتصلك رسالة عند صدور كتاب جديد.</p><Link to="/authors" className="btn btn-primary">تصفح الكتّاب</Link></Empty>;
  return (
    <div className="list-grid">
      {list.data.map((a) => (
        <div key={a.id} className="card contact-channel">
          {a.photo_url ? <img src={a.photo_url} alt="" className="avatar sm" /> : <span className="avatar sm">{a.name_ar[0]}</span>}
          <div style={{ flex: 1 }}><Link to={`/authors/${a.slug}`}><b>{a.name_ar}</b></Link><div className="small muted">{booksCount(a.book_count)}</div></div>
          <Button variant="ghost" size="sm" loading={unfollow.isPending && unfollow.variables === a.id} onClick={() => unfollow.mutate(a.id)}>إلغاء المتابعة</Button>
        </div>
      ))}
    </div>
  );
}

interface MyReview { id: number; rating: number; body: string | null; status: string; created_at: string; book_title: string; book_slug: string; cover_url: string | null }

export function MyReviews() {
  useTitle('تقييماتي');
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['account', 'reviews'], queryFn: () => api<MyReview[]>('/account/reviews') });
  const del = useMutation({
    mutationFn: (id: number) => api(`/account/reviews/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['account', 'reviews'] }),
  });
  if (list.isLoading) return <Spinner />;
  if (!list.data?.length) return <Empty art="★" title="لم تكتب أي تقييم بعد"><p>شاركنا رأيك في الكتب التي قرأتها.</p></Empty>;
  return (
    <div className="card">
      {list.data.map((r) => (
        <div key={r.id} className="order-row">
          <BookCover src={r.cover_url} title={r.book_title} />
          <div>
            <Link to={`/books/${r.book_slug}`}><b>{r.book_title}</b></Link>
            <div className="row"><Stars value={r.rating} /><span className="small muted">{dateOnly(r.created_at)}</span>{r.status === 'hidden' && <Badge tone="gray">مخفي</Badge>}</div>
            {r.body && <p className="small" style={{ margin: '4px 0 0' }}>{r.body}</p>}
          </div>
          <Button variant="ghost" size="sm" onClick={() => del.mutate(r.id)}><Icon name="trash" size={16} /></Button>
        </div>
      ))}
    </div>
  );
}
