import { Fragment, createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Page } from '../api/client';
import { t } from '../i18n';
import { Icon } from './icons';

type BtnVariant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger';

/** Button defaults to type="button"; forms must set type="submit" explicitly. */
export function Button({ variant = 'primary', size, loading, block, className = '', children, type = 'button', ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'lg'; loading?: boolean; block?: boolean }) {
  return (
    <button type={type} className={`btn btn-${variant} ${size ? `btn-${size}` : ''} ${block ? 'btn-block' : ''} ${className}`} disabled={loading || rest.disabled} {...rest}>
      {loading && <span className="spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <span className="error" role="alert">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

export function Input({ invalid, ltr, className = '', ...rest }: React.ComponentProps<'input'> & { invalid?: boolean; ltr?: boolean }) {
  return <input className={`input ${invalid ? 'invalid' : ''} ${ltr ? 'ltr' : ''} ${className}`} aria-invalid={invalid || undefined} {...rest} />;
}
export function Select({ className = '', ...rest }: React.ComponentProps<'select'>) {
  return <select className={`select ${className}`} {...rest} />;
}
export function Textarea({ className = '', ...rest }: React.ComponentProps<'textarea'>) {
  return <textarea className={`textarea ${className}`} {...rest} />;
}

export function Badge({ tone, children }: { tone: 'green' | 'amber' | 'red' | 'blue' | 'gray' | 'cream'; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Spinner() {
  return <div className="center"><div className="spinner" role="status" aria-label={t('جارٍ التحميل')} /></div>;
}

/** Empty state; without `art` it shows the design's empty-shelf illustration. */
export function Empty({ art, title, children }: { art?: string; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      {art ? <div className="art" aria-hidden="true">{art}</div> : <img className="empty-shelf" src="/img/empty-shelf.png" alt="" width={360} height={220} />}
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  const status = (error as { status?: number })?.status;
  if (status === 404) return <NotFoundBlock />;
  return (
    <Empty art="⚠️" title={t('تعذر تحميل الصفحة')}>
      <p>{(error as Error)?.message ?? t('حدث خطأ غير متوقع')}</p>
      {retry && <Button variant="outline" onClick={retry}>{t('حاول مرة أخرى')}</Button>}
    </Empty>
  );
}

export function NotFoundBlock() {
  return (
    <Empty art="🔖" title={t('هذه الصفحة غير موجودة')}>
      <p>{t('ربما نُقل الكتاب أو تغير الرابط.')}</p>
      <Link to="/" className="btn btn-primary">{t('العودة للرئيسية')}</Link>
    </Empty>
  );
}

/** Breadcrumb: Home › … › current page. */
export function Crumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="crumbs" aria-label={t('المسار')}>
      <Link to="/">{t('الرئيسية')}</Link>
      {items.map((it, i) => (
        <Fragment key={i}><Icon name="chevron" size={14} />{it.to ? <Link to={it.to}>{it.label}</Link> : <b>{it.label}</b>}</Fragment>
      ))}
    </nav>
  );
}

export function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="overlay" onClick={onClose} />
      <div className="box">
        <h3>{title}</h3>
        {children}
        {footer && <div className="row" style={{ marginTop: 20, justifyContent: 'flex-end' }}>{footer}</div>}
      </div>
    </div>
  );
}

export function Pagination<T>({ page, onPage }: { page?: Page<T>; onPage: (p: number) => void }) {
  if (!page) return null;
  const pages = Math.ceil(page.total / page.pageSize);
  if (pages <= 1) return null;
  const around = [...new Set([1, page.page - 1, page.page, page.page + 1, pages])].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  return (
    <nav className="pager" aria-label={t('الصفحات')}>
      <button type="button" disabled={page.page <= 1} onClick={() => onPage(page.page - 1)} aria-label={t('السابق')}>›</button>
      {around.map((p, i) => (
        <span key={p} className="row" style={{ gap: 6 }}>
          {i > 0 && around[i - 1] !== p - 1 && <span className="muted">…</span>}
          <button type="button" className={p === page.page ? 'active' : ''} onClick={() => onPage(p)} aria-current={p === page.page ? 'page' : undefined}>{p}</button>
        </span>
      ))}
      <button type="button" disabled={page.page >= pages} onClick={() => onPage(page.page + 1)} aria-label={t('التالي')}>‹</button>
    </nav>
  );
}

/* ---------- Toasts ---------- */

type Toast = { id: number; text: ReactNode; tone?: 'error' };
const ToastCtx = createContext<(text: ReactNode, tone?: 'error') => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: ReactNode, tone?: 'error') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.tone ?? ''}`}>{t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/** Sets the browser tab title. */
export function useTitle(title?: string | null) {
  useEffect(() => {
    document.title = title ? t('{0} | دار وجد', title) : t('دار وجد | مكتبة الكتب في الكويت');
  }, [title]);
}
