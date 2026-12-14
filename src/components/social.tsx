import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ApiError, api } from '../api/client';
import type { Author, Book, CouponOffer, Review, ReviewReward } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { isEn, loc, t } from '../i18n';
import { kwd, timeAgo } from '../lib/format';
import { useSettings } from '../lib/queries';
import { Icon } from './icons';
import { Button } from './ui';

const nf = new Intl.NumberFormat('en-US');

export function Initial({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`initial ${className}`} aria-hidden="true">{(name.trim()[0] ?? '?').toUpperCase()}</span>;
}

export function StarRow({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="star-row" aria-label={t('التقييم {0} من 5', value)} style={{ fontSize: size }}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= Math.round(value) ? 'on' : ''}>★</span>)}
    </span>
  );
}

/** One reader review: initial, name, verified buyer, stars, time, text and "was this helpful?". */
export function ReviewCard({ review }: { review: Review }) {
  const [count, setCount] = useState(review.helpful_count ?? 0);
  const key = `darwajd.helpful.${review.id}`;
  const [voted, setVoted] = useState(() => localStorage.getItem(key) === '1');
  const vote = useMutation({
    mutationFn: () => api<{ helpful_count: number }>(`/reviews/${review.id}/helpful`, { method: 'POST' }),
    onSuccess: (r) => { setCount(r.helpful_count); setVoted(true); localStorage.setItem(key, '1'); },
  });
  return (
    <article className="review-card">
      <header>
        <Initial name={review.name} />
        <div className="who">
          <b>{review.name.split(' ')[0]}</b>
          {review.verified && <span className="verified"><Icon name="check" size={12} /> {t('اشترى الكتاب من وجد')}</span>}
        </div>
        <span className="when">{timeAgo(review.created_at)}</span>
      </header>
      <StarRow value={review.rating} />
      {review.body && <p>{review.body}</p>}
      <footer>
        <span>{t('هل أفادك هذا الرأي؟')}</span>
        <button type="button" className={`helpful ${voted ? 'on' : ''}`} disabled={voted || vote.isPending} onClick={() => vote.mutate()}>
          {t('نعم')} (<span className="num">{count}</span>)
        </button>
      </footer>
    </article>
  );
}

function Dialog({ onClose, children, className = '', label }: { onClose: () => void; children: React.ReactNode; className?: string; label: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={label}>
      <div className="overlay blur" onClick={onClose} />
      <div className={`box sheet ${className}`}>
        <button type="button" className="sheet-close" aria-label={t('إغلاق')} onClick={onClose}><Icon name="close" size={18} /></button>
        {children}
      </div>
    </div>
  );
}

/** "10%" or a price; for tiers, the top tier ("up to 10%"). Isolated so % stays by its number in Arabic. */
function offerLabel(o: Pick<CouponOffer, 'type' | 'value' | 'tiers'>) {
  const top = o.tiers?.length ? o.tiers[o.tiers.length - 1].value : o.value;
  const v = `\u2068${o.type === 'fixed' ? kwd(top) : `${Number(top)}%`}\u2069`;
  return o.tiers?.length ? t('حتى {0}', v) : v;
}

/** Wording for what a review earns: the admin's Reviewers coupon when one is running, else the built-in 5% for buyers. */
export function useReviewReward() {
  const offer = useSettings().data?.review_reward;
  if (offer) {
    const label = offerLabel(offer);
    return {
      bar: t('اكتب رأيك في أي كتاب واحصل على خصم {0} على طلبك القادم. يصلك الكود بالبريد.', label),
      invite: t('آراء القرّاء تساعد غيرهم يختارون. سجّل دخولك واكتب رأيك في أي كتاب، ويصلك بالبريد كود خصم {0} على طلبك القادم.', label),
      pill: t('خصم {0}', label),
      pillNext: t('خصم {0} على طلبك القادم', label),
    };
  }
  return {
    bar: t('اكتب رأيك في أي كتاب. وإن كنت اشتريته من وجد، تحصل على خصم 5% على طلبك القادم.'),
    invite: t('آراء القرّاء تساعد غيرهم يختارون. سجّل دخولك واكتب رأيك في أي كتاب، وإن كنت اشتريته من وجد تحصل على خصم 5% على طلبك القادم.'),
    pill: t('خصم 5%'),
    pillNext: t('خصم 5% على طلبك القادم'),
  };
}

/** The thank-you toast after posting a review. */
export const reviewThanks = (reward: ReviewReward | null) =>
  reward ? t('شكراً! نُشر رأيك. كود خصمك {0}: {1}', offerLabel(reward), reward.code) : t('شكراً! نُشر رأيك');

/** Guests are asked to sign in before writing a review (the reward needs an account). */
export function LoginToReview({ onClose }: { onClose: () => void }) {
  const next = useLocation().pathname;
  const reward = useReviewReward();
  return (
    <Dialog onClose={onClose} className="center-sheet" label={t('سجّل دخولك لتكتب رأيك')}>
      <span className="sheet-icon"><Icon name="star" size={22} /></span>
      <h3>{t('سجّل دخولك لتكتب رأيك')}</h3>
      <p className="muted">{reward.invite}</p>
      <span className="reward-pill"><Icon name="star" size={12} /> {reward.pillNext}</span>
      <Link to={`/login?next=${encodeURIComponent(next)}`} className="btn btn-primary btn-block">{t('تسجيل الدخول')}</Link>
      <Link to={`/register?next=${encodeURIComponent(next)}`} className="btn btn-outline btn-block">{t('إنشاء حساب جديد')}</Link>
    </Dialog>
  );
}

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** "Write your review": pick the book (if several), stars, first name and at least 10 words. */
export function ReviewModal({ books, subtitle, onClose, onDone }: { books: Book[]; subtitle: string; onClose: () => void; onDone?: (reward: ReviewReward | null) => void }) {
  const { customer } = useAuth();
  const qc = useQueryClient();
  const [bookId, setBookId] = useState<number | null>(books.length === 1 ? books[0].id : null);
  const [rating, setRating] = useState(0);
  const [name, setName] = useState(customer?.name?.split(' ')[0] ?? '');
  const [body, setBody] = useState('');
  const book = books.find((b) => b.id === bookId);
  const ok = !!book && rating > 0 && name.trim().length > 0 && wordCount(body) >= 10;
  const m = useMutation({
    mutationFn: () => api<Review & { reward: ReviewReward | null }>(`/books/${book!.slug}/reviews`, { body: { rating, body, name } }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['reviews', book!.slug] });
      qc.invalidateQueries({ queryKey: ['book', book!.slug] });
      qc.invalidateQueries({ queryKey: ['author'] });
      onDone?.(r.reward);
      onClose();
    },
  });
  const errs = m.error instanceof ApiError ? m.error.fieldErrors() : {};
  const single = books.length === 1;
  const kind = books[0]?.shelf_color === 'poetry' ? t('الديوان') : t('الكتاب');
  return (
    <Dialog onClose={onClose} className="review-sheet" label={t('اكتب رأيك')}>
      <h3>{t('اكتب رأيك')}</h3>
      <p className="sub">{subtitle}</p>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) m.mutate(); }}>
        <div className="label">{single ? kind : books[0]?.shelf_color === 'novels' ? t('عن أي رواية؟') : t('عن أي كتاب؟')}</div>
        <div className="pick-books" role="radiogroup">
          {books.slice(0, 6).map((b) => (
            <button type="button" role="radio" aria-checked={bookId === b.id} key={b.id} className={bookId === b.id ? 'on' : ''} onClick={() => setBookId(b.id)}>
              {b.cover_url ? <img src={b.cover_url} alt="" /> : <span className="ph" style={{ background: `var(--shelf-${b.shelf_color ?? 'novels'})` }} />}
              <span>{loc(b.title_ar, b.title_en)}</span>
            </button>
          ))}
        </div>
        <div className="label">{t('قيّم الكتاب')}</div>
        <div className="star-pick" role="radiogroup" aria-label={t('التقييم')}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" role="radio" aria-checked={rating === i} aria-label={t('{0} من 5', i)} className={i <= rating ? 'on' : ''} onClick={() => setRating(i)}>★</button>
          ))}
        </div>
        <label className="label" htmlFor="rv-name">{t('اسمك')}</label>
        <input id="rv-name" className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        <div className="hint">{t('يظهر بجانب رأيك الاسم الأول فقط')}</div>
        <label className="label" htmlFor="rv-body">{t('رأيك')}</label>
        <textarea id="rv-body" className="textarea" rows={4} maxLength={500} value={body} onChange={(e) => setBody(e.target.value)}
          placeholder={t('ما الذي أعجبك في الكتاب؟ اكتب عن القصة والشخصيات دون كشف الأحداث…')} />
        <div className="hint-row"><span>{t('10 كلمات على الأقل')}</span><span className="num">{body.length}/500</span></div>
        {(errs.body || (m.error && !Object.keys(errs).length)) && <div className="alert alert-error">{errs.body ? t('اكتب 10 كلمات على الأقل') : m.error!.message}</div>}
        <div className="sheet-actions">
          <Button type="submit" size="lg" disabled={!ok} loading={m.isPending}>{t('انشر رأيك')}</Button>
          <button type="button" className="link-btn" onClick={onClose}>{t('إلغاء')}</button>
        </div>
      </form>
    </Dialog>
  );
}

/** Banner card for the author's next book, used in the hero and the follow dialog. */
export function UpcomingCard({ a, compact }: { a: Author; compact?: boolean }) {
  if (!a.upcoming_title_ar) return null;
  const title = loc(a.upcoming_title_ar, a.upcoming_title_en ?? null);
  return compact ? (
    <div className="upcoming-strip">
      {a.upcoming_cover_url && <img src={a.upcoming_cover_url} alt="" />}
      <div>
        <span className="soon">{t('قريباً')}{a.upcoming_note ? ` · ${a.upcoming_note}` : ''}</span>
        <b>{isEn ? `“${title}”` : `«${title}»`} {t('روايته القادمة')}</b>
        <small>{t('تابعه لتصلك رسالة فور صدورها')}</small>
      </div>
    </div>
  ) : (
    <aside className="upcoming-card">
      <span className="soon">{t('قريباً')}{a.upcoming_note ? ` · ${a.upcoming_note}` : ''}</span>
      {a.upcoming_cover_url ? <img src={a.upcoming_cover_url} alt="" /> : <span className="ph" />}
      <b>{isEn ? `“${title}”` : `«${title}»`}</b>
      <small>{t('روايته القادمة')}</small>
      <small>{t('تابعه لتصلك أول نسخة')}</small>
    </aside>
  );
}

/** Follow an author: a dialog (email and interests for guests), then a toast with "edit". */
export function useFollow(a: Author | undefined) {
  const { customer } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(false);
  const [wantsNew, setWantsNew] = useState(true);
  const [wantsOffers, setWantsOffers] = useState(true);
  const [email, setEmail] = useState('');
  const follow = useMutation({
    mutationFn: () => api(`/authors/${a!.slug}/follow`, { body: { email: customer ? undefined : email.trim(), wants_new: wantsNew, wants_offers: wantsOffers } }),
    onSuccess: () => {
      setOpen(false);
      setToast(true);
      if (!customer) localStorage.setItem(`darwajd.follow.${a!.slug}`, '1');
      qc.invalidateQueries({ queryKey: ['author', a!.slug] });
    },
  });
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(false), 8000);
    return () => clearTimeout(id);
  }, [toast]);
  const following = !!a && (a.is_following || localStorage.getItem(`darwajd.follow.${a.slug}`) === '1' || follow.isSuccess);
  const name = a ? loc(a.name_ar, a.name_en) : '';
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());

  const ui = a && (
    <>
      {open && (
        <Dialog onClose={() => setOpen(false)} className="follow-sheet" label={t('تابع {0}', name)}>
          <header className="follow-head">
            {a.photo_url ? <img className="avatar-ring" src={a.photo_url} alt="" /> : <Initial name={name} className="avatar-ring" />}
            <div><h3>{t('تابع {0}', name)}</h3><small>{t('انضم إلى {0} قارئًا يتابعونه', nf.format(a.follower_count))}</small></div>
          </header>
          <UpcomingCard a={a} compact />
          {!customer && (
            <>
              <div className="label">{t('ماذا تريد أن يصلك؟')}</div>
              <div className="chips">
                <button type="button" aria-pressed={wantsNew} className={`chip-sm ${wantsNew ? 'active' : ''}`} onClick={() => setWantsNew(!wantsNew)}>{wantsNew && <Icon name="check" size={14} />} {t('كتبه الجديدة')}</button>
                <button type="button" aria-pressed={wantsOffers} className={`chip-sm ${wantsOffers ? 'active' : ''}`} onClick={() => setWantsOffers(!wantsOffers)}>{wantsOffers && <Icon name="check" size={14} />} {t('خصومات على كتبه')}</button>
              </div>
              <label className="label" htmlFor="follow-email">{t('بريدك الإلكتروني')}</label>
              <div className="input-icon"><input id="follow-email" className="input" type="email" dir="ltr" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /><Icon name="mail" size={18} /></div>
            </>
          )}
          {follow.error && <div className="alert alert-error">{follow.error.message}</div>}
          <Button size="lg" block disabled={!customer && (!emailOk || (!wantsNew && !wantsOffers))} loading={follow.isPending} onClick={() => follow.mutate()}>{t('تابع {0}', name)}</Button>
          <p className="foot">{t('لن نرسل إلا ما اخترته، ويمكنك إيقاف المتابعة في أي وقت.')}{!customer && <><br />{t('لديك حساب؟ اكتب بريدك المسجّل وسنربط المتابعة بحسابك.')}</>}</p>
        </Dialog>
      )}
      {toast && (
        <div className="follow-toast" role="status">
          <span className="pic">{a.photo_url ? <img src={a.photo_url} alt="" /> : <Initial name={name} />}<i><Icon name="check" size={10} /></i></span>
          <div>
            <b>{t('تمّت متابعة {0}', name)}</b>
            <small>{a.upcoming_title_ar
              ? t('ستصلك رسالة على بريدك فور صدور «{0}» أو عند وجود خصم على كتبه.', loc(a.upcoming_title_ar, a.upcoming_title_en ?? null))
              : t('ستصلك رسالة على بريدك فور صدور كتاب جديد له أو عند وجود خصم على كتبه.')}</small>
          </div>
          <button type="button" className="link-btn" onClick={() => { setToast(false); setOpen(true); }}>{t('عدّل')}</button>
          <button type="button" className="x" aria-label={t('إغلاق')} onClick={() => setToast(false)}><Icon name="close" size={16} /></button>
        </div>
      )}
    </>
  );
  return { following, open: () => setOpen(true), ui, name };
}
