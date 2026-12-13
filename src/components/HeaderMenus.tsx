import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Home } from '../api/types';
import { isEn, loc, setLang, t } from '../i18n';
import { useCategories } from '../lib/queries';
import { bookHref, sampleHome } from '../lib/sampleHome';
import { countries, country, setCountry, type CountryCode } from '../lib/region';
import { Icon } from './icons';

export function Flag({ code }: { code: CountryCode }) {
  const common = { className: 'flag', viewBox: '0 0 30 18', 'aria-hidden': true } as const;
  switch (code) {
    case 'KW':
      return (
        <svg {...common}>
          <rect width="30" height="6" fill="#007a3d" /><rect y="6" width="30" height="6" fill="#fff" /><rect y="12" width="30" height="6" fill="#ce1126" />
          <path d="M0 0l8 6v6L0 18z" fill="#000" />
        </svg>
      );
    case 'SA':
      return (
        <svg {...common}>
          <rect width="30" height="18" fill="#006c35" />
          <rect x="8" y="6" width="14" height="2" rx="1" fill="#fff" /><rect x="9" y="11" width="12" height="1.4" fill="#fff" />
        </svg>
      );
    case 'AE':
      return (
        <svg {...common}>
          <rect width="30" height="6" fill="#00732f" /><rect y="6" width="30" height="6" fill="#fff" /><rect y="12" width="30" height="6" fill="#000" />
          <rect width="8" height="18" fill="#ff0000" />
        </svg>
      );
    case 'QA':
      return (
        <svg {...common}>
          <rect width="30" height="18" fill="#8a1538" />
          <path d="M0 0h9l3 1-3 1 3 1-3 1 3 1-3 1 3 1-3 1 3 1-3 1 3 1-3 1 3 1-3 1 3 1-3 1 3 1-3 1H0z" fill="#fff" />
        </svg>
      );
    case 'BH':
      return (
        <svg {...common}>
          <rect width="30" height="18" fill="#ce1126" />
          <path d="M0 0h8l4 1.8-4 1.8 4 1.8-4 1.8 4 1.8-4 1.8 4 1.8-4 1.8 4 1.8-4 1.8H0z" fill="#fff" />
        </svg>
      );
    case 'OM':
      return (
        <svg {...common}>
          <rect width="30" height="6" fill="#fff" /><rect y="6" width="30" height="6" fill="#db161b" /><rect y="12" width="30" height="6" fill="#008000" />
          <rect width="9" height="18" fill="#db161b" />
        </svg>
      );
  }
}

/** Closes a popover on outside click or Escape. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

export function CountryMenu() {
  const { open, setOpen, ref } = usePopover();
  return (
    <div className="pop" ref={ref}>
      <button type="button" className="pill-btn country-btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Flag code={country.code} /> {isEn ? country.nameEn : country.name} <Icon name="chevronDown" size={14} />
      </button>
      {open && (
        <div className="pop-menu country-menu" role="listbox" aria-label={t('التوصيل إلى')}>
          <div className="pop-title">{t('التوصيل إلى')}</div>
          {countries.map((c) => (
            <button type="button" role="option" aria-selected={c.code === country.code} key={c.code} className={c.code === country.code ? 'on' : ''}
              onClick={() => (c.code === country.code ? setOpen(false) : setCountry(c.code))}>
              <Flag code={c.code} />
              <b>{isEn ? c.nameEn : c.name}</b>
              <span className="unit">{isEn ? c.unitEn : c.unit}</span>
              {c.code === country.code && <Icon name="check" size={16} />}
            </button>
          ))}
          <div className="pop-foot">{t('تُعرض الأسعار بعملة الدولة المختارة.')}</div>
        </div>
      )}
    </div>
  );
}

export function LanguageButton() {
  return (
    <button type="button" className="pill-btn" lang={isEn ? 'ar' : 'en'} onClick={() => setLang(isEn ? 'ar' : 'en')}>
      <Icon name="globe" size={16} /> {isEn ? t('العربية') : 'English'}
    </button>
  );
}

const catSub: Record<string, string> = {
  novels: t('حكايات من الكويت والخليج'),
  poetry: t('دواوين ونصوص قصيرة'),
  self_development: t('عادات وأفكار لحياة أهدى'),
  english: 'Novels and more in English',
};

/** "Categories" mega-menu: shelves with spine icons and the book of the week. */
export function CategoriesMenu({ active }: { active: boolean }) {
  const { open, setOpen, ref } = usePopover();
  const cats = useCategories();
  const home = useQuery({ queryKey: ['home'], queryFn: () => api<Home>('/home'), enabled: open, staleTime: 60_000 });
  // Book of the week = the book on the first hero banner (Admin > Banners), else the design sample.
  const f = home.data?.hero_banners?.find((b) => b.book)?.book ?? (home.data ? sampleHome.featured ?? null : null);
  return (
    <div className={`dd mega ${active ? 'active' : ''}`} ref={ref} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{t('الأقسام')} <Icon name="chevronDown" size={14} /></button>
      {open && (
        <div className="pop-menu mega-menu" onClick={() => setOpen(false)}>
          <div className="mega-list" onMouseLeave={(e) => e.currentTarget.classList.remove('hovering')} onMouseOver={(e) => e.currentTarget.classList.add('hovering')}>
            {(cats.data ?? []).map((c, i) => (
              <Link key={c.id} data-first={i === 0 || undefined} to={`/shelves/${c.slug}`} className="mega-item" style={{ ['--shelf' as string]: `var(--shelf-${c.shelf_color})` }}>
                <span className="mini-spine" aria-hidden="true" />
                <span className="tx">
                  <b className={c.shelf_color === 'english' ? 'latin' : ''}>{c.shelf_color === 'english' && !isEn ? 'English Books' : loc(c.name_ar, c.name_en)}</b>
                  <small>{catSub[c.shelf_color] ?? ''}</small>
                </span>
                <Icon name="arrow" size={16} />
              </Link>
            ))}
            <Link to="/books" className="mega-all">{t('عرض كل الكتب')} <Icon name="arrow" size={16} /></Link>
          </div>
          {f && (
            <Link to={bookHref(f)} className="mega-feature">
              <img src={f.cover_url || '/img/feature-cover.png'} alt="" />
              <small>{t('إصدار هذا الأسبوع')}</small>
              <b>{loc(f.title_ar, f.title_en)}</b>
              <span className="go">{t('عرض الكتاب')} <Icon name="arrow" size={14} /></span>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
