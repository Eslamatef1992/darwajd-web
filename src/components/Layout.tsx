import { CategoriesMenu, CountryMenu, LanguageButton } from './HeaderMenus';
import { CONTACT_EMAIL } from '../lib/queries';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { AuthorSummary, Book } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { bookPrice, kwd, toFils } from '../lib/format';
import { useCategories, useDebounced, useSettings, whatsappLink, whatsappNumber } from '../lib/queries';
import { useQuote } from '../cart/useQuote';
import { BookCover, Cover3D, QtyStepper } from './books';
import { Icon, LogoMark, WhatsAppIcon } from './icons';
import { Button } from './ui';
import { Dropdown } from './Dropdown';
import { t, loc } from '../i18n';

export function Logo({ tone = 'cream' }: { tone?: 'cream' | 'ink' }) {
  return (
    <Link to="/" className="logo" aria-label={t('دار وجد، الصفحة الرئيسية')}>
      <LogoMark tone={tone} />
    </Link>
  );
}

function SearchBox({ open, onDone }: { open: boolean; onDone: () => void }) {
  const [q, setQ] = useState('');
  const [scope, setScope] = useState<'all' | 'books' | 'authors'>('all');
  const [focus, setFocus] = useState(false);
  const debounced = useDebounced(q.trim(), 250);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const suggest = useQuery({
    queryKey: ['suggest', debounced, scope],
    queryFn: () => api<{ books: Book[]; authors: AuthorSummary[] }>('/search/suggest', { query: { q: debounced, scope } }),
    enabled: debounced.length >= 2,
  });
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  const go = (path: string) => {
    setFocus(false);
    setQ('');
    onDone();
    navigate(path);
  };
  const s = suggest.data;
  const show = focus && debounced.length >= 2 && s && (s.books.length > 0 || s.authors.length > 0);
  return (
    <form
      className={`hdr-search ${open ? 'open' : ''}`}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) go(scope === 'authors' ? `/authors?q=${encodeURIComponent(q.trim())}` : `/search?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <Icon name="search" size={20} />
      <input
        ref={inputRef}
        type="search"
        placeholder={t('ماذا تريد أن تقرأ اليوم؟')}
        aria-label={t('بحث')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => setTimeout(() => setFocus(false), 150)}
      />
      <Dropdown className="scope" align="end" ariaLabel={t('نطاق البحث')} value={scope} onChange={(v) => setScope(v as typeof scope)}
        options={[{ value: 'all', label: t('الكل') }, { value: 'books', label: t('الكتب') }, { value: 'authors', label: t('الكتّاب') }]} />
      {show && (
        <div className="suggest">
          {s.books.length > 0 && <h4>{t('كتب')}</h4>}
          {s.books.map((b) => (
            <a key={b.id} href={`/books/${b.slug}`} onMouseDown={(e) => { e.preventDefault(); go(`/books/${b.slug}`); }}>
              <Cover3D src={b.cover_url} title={loc(b.title_ar, b.title_en)} shelf={b.shelf_color} className="mini-cover" />
              <span>
                <b style={{ fontWeight: 500 }}>{loc(b.title_ar, b.title_en)}</b>
                <div className="small muted">{loc(b.author_name, b.author_name_en)} · <span className="num">{bookPrice(b)}</span></div>
              </span>
            </a>
          ))}
          {s.authors.length > 0 && <h4>{t('كتّاب')}</h4>}
          {s.authors.map((a) => (
            <a key={a.id} href={`/authors/${a.slug}`} onMouseDown={(e) => { e.preventDefault(); go(`/authors/${a.slug}`); }}>
              <span className="avatar sm">{a.photo_url ? <img src={a.photo_url} alt="" className="avatar sm" /> : a.name_ar[0]}</span>
              {loc(a.name_ar, a.name_en)}
            </a>
          ))}
          <a href={`/search?q=${encodeURIComponent(q)}`} onMouseDown={(e) => { e.preventDefault(); go(`/search?q=${encodeURIComponent(q.trim())}`); }}>
            <Icon name="search" size={18} /> {t('كل النتائج عن «')}{q.trim()}»
          </a>
        </div>
      )}
    </form>
  );
}

function Header({ dark }: { dark: boolean }) {
  const { count, openDrawer } = useCart();
  const { customer } = useAuth();
  const cats = useCategories();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setMenu(false);
    setSearch(false);
  }, [location.pathname]);
  const inShelves = location.pathname.startsWith('/shelves/');
  return (
    <header className={`site-header ${dark ? 'dark' : ''}`}>
      <div className="container hdr-main">
        <button type="button" className="circle-btn menu-toggle" aria-label={t('القائمة')} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          <Icon name={menu ? 'close' : 'menu'} />
        </button>
        <Logo tone={dark ? 'cream' : 'ink'} />
        <SearchBox open={search} onDone={() => setSearch(false)} />
        <div className="hdr-actions">
          <button type="button" className="circle-btn search-toggle" aria-label={t('بحث')} onClick={() => setSearch((s) => !s)}><Icon name="search" size={20} /></button>
          <Link to={customer ? '/account' : '/login'} className="pill-btn"><Icon name="user" size={18} /> {customer ? customer.name?.split(' ')[0] || t('حسابي') : t('تسجيل الدخول')}</Link>
          <Link to={customer ? '/account/favourites' : '/login?next=/account/favourites'} className="circle-btn fav" aria-label={t('المفضلة')}><Icon name="heart" size={20} /></Link>
          <button type="button" className="circle-btn" aria-label={t('السلة، {0} كتب', count)} onClick={openDrawer}>
            <Icon name="bag" size={20} />
            {count > 0 && <span className="count num">{count}</span>}
          </button>
        </div>
      </div>
      <div className="hdr-nav">
        <div className="container">
          <nav aria-label={t('الأقسام')}>
            <NavLink to="/" end>{t('الرئيسية')}</NavLink>
            <CategoriesMenu active={inShelves} />
            <NavLink to="/bestsellers">{t('الأكثر مبيعاً')}</NavLink>
            <NavLink to="/new">{t('وصل حديثاً')}</NavLink>
            <NavLink to="/offers">{t('العروض')}</NavLink>
            <NavLink to="/contact">{t('تواصل معنا')}</NavLink>
          </nav>
          <div className="end">
            <LanguageButton />
            <span className="sep-v" />
            <CountryMenu />
          </div>
        </div>
      </div>
      <nav className={`mobile-nav ${menu ? 'open' : ''}`} aria-label={t('القائمة')}>
        <Link to="/">{t('الرئيسية')}</Link>
        {(cats.data ?? []).map((c) => <Link key={c.id} to={`/shelves/${c.slug}`}>{loc(c.name_ar, c.name_en)}</Link>)}
        <Link to="/bestsellers">{t('الأكثر مبيعاً')}</Link>
        <Link to="/new">{t('وصل حديثاً')}</Link>
        <Link to="/offers">{t('العروض')}</Link>
        <Link to="/authors">{t('الكتّاب')}</Link>
        <Link to={customer ? '/account' : '/login'}>{customer ? t('حسابي') : t('تسجيل الدخول')}</Link>
        <Link to={customer ? '/account/favourites' : '/login?next=/account/favourites'}>{t('المفضلة')}</Link>
        <Link to="/contact">{t('تواصل معنا')}</Link>
      </nav>
    </header>
  );
}

export function FreeShippingProgress({ subtotal, threshold }: { subtotal: string; threshold: string }) {
  const th = toFils(threshold);
  if (th <= 0) return null;
  const left = th - toFils(subtotal);
  const pct = Math.min(100, Math.round((toFils(subtotal) / th) * 100));
  return (
    <div className="ship-progress">
      {left > 0 ? <>{t('أضف كتباً بقيمة')} <b className="num">{kwd(left / 1000)}</b> {t('واحصل على توصيل مجاني')}</> : <b style={{ color: 'var(--green-dark)' }}>{t('🎉 طلبك مؤهل للتوصيل المجاني')}</b>}
      <i><b style={{ width: `${pct}%` }} /></i>
    </div>
  );
}

function CartDrawer() {
  const { lines, drawerOpen, closeDrawer, setQty, remove } = useCart();
  const quote = useQuote(drawerOpen);
  const navigate = useNavigate();
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeDrawer();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [drawerOpen, closeDrawer]);
  if (!drawerOpen) return null;
  const q = quote.data;
  const go = (to: string) => {
    closeDrawer();
    navigate(to);
  };
  return (
    <>
      <div className="overlay" onClick={closeDrawer} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={t('سلة التسوق')}>
        <div className="drawer-head">
          <h3>{t('سلتك')}</h3>
          <button type="button" className="icon-btn" onClick={closeDrawer} aria-label={t('إغلاق')}><Icon name="close" /></button>
        </div>
        <div className="drawer-body">
          {lines.length === 0 ? (
            <div className="empty">
              <img className="empty-shelf" src="/img/empty-shelf.png" alt="" width={300} />
              <h3>{t('سلة المشتريات فارغة')}</h3>
              <p>{t('الرفوف مليئة بكتب تنتظرك. ابدأ بالأكثر مبيعًا أو تصفّح الأقسام.')}</p>
              <div className="empty-actions"><Button onClick={() => go('/books')}>{t('تصفّح الرفوف')}</Button><Button variant="outline" onClick={() => go('/bestsellers')}>{t('الأكثر مبيعاً')}</Button></div>
            </div>
          ) : (
            lines.map((l) => {
              const ql = q?.lines.find((x) => x.book_id === l.book_id);
              const short = q?.unavailable.find((u) => u.book_id === l.book_id);
              return (
                <div className="cart-item" key={l.book_id}>
                  <BookCover src={l.cover_url} title={l.title} shelf={l.shelf_color} />
                  <div>
                    <Link to={`/books/${l.slug}`} className="t" onClick={closeDrawer}>{loc(l.title, l.title_en)}</Link>
                    {l.author_name && <div className="small muted">{loc(l.author_name, l.author_name_en)}</div>}
                    <div style={{ marginTop: 8 }}><QtyStepper value={l.quantity} max={Math.min(20, ql?.stock ?? l.max_quantity ?? 20) || 1} onChange={(n) => setQty(l.book_id, n)} /></div>
                    {short && <div className="small" style={{ color: 'var(--red-dark)', marginTop: 4 }}>{short.available > 0 ? t('المتوفر {0} فقط', short.available) : t('نفدت الكمية')}</div>}
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <div className="num" style={{ fontWeight: 600 }}>{kwd(ql?.line_total ?? (toFils(l.price) * l.quantity) / 1000)}</div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(l.book_id)} aria-label={t('حذف {0}', l.title)}><Icon name="trash" size={16} /></button>
                  </div>
                </div>
              );
            })
          )}
        </div>
        {lines.length > 0 && (
          <div className="drawer-foot">
            {q && <FreeShippingProgress subtotal={fromDiscounted(q.subtotal, q.discount)} threshold={q.free_shipping_threshold} />}
            <div className="row"><span>{t('المجموع')}</span><span className="spacer" /><b className="num">{kwd(q?.subtotal ?? 0)}</b></div>
            <Button size="lg" block onClick={() => go('/checkout')} disabled={!!q?.unavailable.length}>{t('إتمام الطلب')}</Button>
            <Button variant="outline" block onClick={() => go('/cart')}>{t('عرض السلة')}</Button>
          </div>
        )}
      </aside>
    </>
  );
}

const fromDiscounted = (subtotal: string, discount: string) => ((toFils(subtotal) - toFils(discount)) / 1000).toFixed(3);

function Footer() {
  const settings = useSettings();
  const cats = useCategories();
  const { customer } = useAuth();
  const s = settings.data;
  const wa = whatsappLink(whatsappNumber(s));
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="logo" aria-label={t('دار وجد')}><LogoMark large /></Link>
            <p className="about">{t('دار وجد للنشر والتوزيع — نختار الكتب وننشرها ونطبعها، ونوصلها إلى باب بيتك في الكويت.')}</p>
          </div>
          <div>
            <h4>{t('الأقسام')}</h4>
            <ul>{(cats.data ?? []).map((c) => <li key={c.id}><Link to={`/shelves/${c.slug}`}>{loc(c.name_ar, c.name_en)}</Link></li>)}</ul>
          </div>
          <div>
            <h4>{t('المساعدة')}</h4>
            <ul>
              <li><Link to={customer ? '/account/orders' : '/login?next=/account/orders'}>{t('أين طلبي؟')}</Link></li>
              <li><Link to="/pages/shipping">{t('التوصيل')}</Link></li>
              <li><Link to="/contact#faq">{t('الأسئلة الأكثر شيوعاً')}</Link></li>
            </ul>
          </div>
          <div>
            <h4>{t('تواصل معنا')}</h4>
            <ul>
              <li><a href={wa ?? '#'} target="_blank" rel="noreferrer" className="num" dir="ltr">{whatsappNumber(s).replace(/^\+?965(\d{4})(\d{4})$/, "+965 $1 $2")}</a></li>
              <li><a href={`mailto:${CONTACT_EMAIL}`} dir="ltr">{CONTACT_EMAIL}</a></li>
              <li>{t('الكويت')}</li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {t('دار وجد للنشر والتوزيع. جميع الحقوق محفوظة.')}</span>
          <span className="powered" dir="ltr">Powered by <a href="https://teknulugy.com" target="_blank" rel="noopener">teknulugy</a></span>
          <span><Link to="/pages/terms">{t('الشروط والأحكام')}</Link> · <Link to="/pages/privacy">{t('سياسة الخصوصية')}</Link></span>
        </div>
      </div>
    </footer>
  );
}

export function Layout() {
  const settings = useSettings();
  const location = useLocation();
  const wa = whatsappLink(whatsappNumber(settings.data), t('مرحباً دار وجد'));
  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);
  return (
    <>
      <a href="#main" className="sr-only">{t('تخطَّ إلى المحتوى')}</a>
      <div className="announce"><Icon name="truck" size={18} /> {t('نوصل إلى باب بيتك في جميع مناطق الكويت')}</div>
      <Header dark />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      {wa && <a className="wa-float" href={wa} target="_blank" rel="noreferrer" aria-label={t('تواصل عبر واتساب')}><WhatsAppIcon size={26} /></a>}
    </>
  );
}

/** Checkout keeps the page quiet: logo, a "secure payment" pill and the way back to the cart. */
export function CheckoutLayout() {
  useSettings();
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <>
      <header className="checkout-head">
        <div className="container">
          <Logo tone="ink" />
          <span className="secure-pill"><Icon name="lock" size={16} /> {t('دفع آمن ومشفّر')}</span>
          <Link to="/cart" className="back">{t('العودة إلى السلة')} <Icon name="arrow" size={16} /></Link>
        </div>
      </header>
      <main id="main" className="checkout-main"><Outlet /></main>
    </>
  );
}
