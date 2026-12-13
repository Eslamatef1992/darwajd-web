import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { AuthorSummary, Book } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { kwd, toFils } from '../lib/format';
import { useCategories, useDebounced, useSettings, whatsappLink } from '../lib/queries';
import { useQuote } from '../cart/useQuote';
import { BookCover, QtyStepper } from './books';
import { Icon, LogoMark, WhatsAppIcon } from './icons';
import { Button } from './ui';

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="دار وجد، الصفحة الرئيسية">
      <LogoMark />
      <b>دار وجد</b>
    </Link>
  );
}

function SearchBox({ open, onDone }: { open: boolean; onDone: () => void }) {
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const debounced = useDebounced(q.trim(), 250);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const suggest = useQuery({
    queryKey: ['suggest', debounced],
    queryFn: () => api<{ books: Book[]; authors: AuthorSummary[] }>('/search/suggest', { query: { q: debounced } }),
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
      className={`header-search ${open ? 'open' : ''}`}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <span className="search-icon"><Icon name="search" size={20} /></span>
      <input
        ref={inputRef}
        className="input"
        type="search"
        placeholder="ابحث عن كتاب، كاتب أو رقم ISBN"
        aria-label="بحث"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => setTimeout(() => setFocus(false), 150)}
      />
      {show && (
        <div className="suggest">
          {s.books.length > 0 && <h4>كتب</h4>}
          {s.books.map((b) => (
            <a key={b.id} href={`/books/${b.slug}`} onMouseDown={(e) => { e.preventDefault(); go(`/books/${b.slug}`); }}>
              <BookCover src={b.cover_url} title={b.title_ar} shelf={b.shelf_color} className="mini-cover" />
              <span>
                <b style={{ fontWeight: 500 }}>{b.title_ar}</b>
                <div className="small muted">{b.author_name} · <span className="num">{kwd(b.final_price)}</span></div>
              </span>
            </a>
          ))}
          {s.authors.length > 0 && <h4>كتّاب</h4>}
          {s.authors.map((a) => (
            <a key={a.id} href={`/authors/${a.slug}`} onMouseDown={(e) => { e.preventDefault(); go(`/authors/${a.slug}`); }}>
              <span className="avatar sm">{a.photo_url ? <img src={a.photo_url} alt="" className="avatar sm" /> : a.name_ar[0]}</span>
              {a.name_ar}
            </a>
          ))}
          <a href={`/search?q=${encodeURIComponent(q)}`} onMouseDown={(e) => { e.preventDefault(); go(`/search?q=${encodeURIComponent(q.trim())}`); }}>
            <Icon name="search" size={18} /> كل النتائج عن «{q.trim()}»
          </a>
        </div>
      )}
    </form>
  );
}

function Header() {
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
  const links = [
    ...(cats.data ?? []).map((c) => ({ to: `/shelves/${c.slug}`, label: c.name_ar })),
    { to: '/bestsellers', label: 'الأكثر مبيعاً' },
    { to: '/new', label: 'وصل حديثاً' },
    { to: '/offers', label: 'العروض' },
  ];
  return (
    <header className="header">
      <div className="container header-inner">
        <button type="button" className="icon-btn menu-toggle" aria-label="القائمة" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          <Icon name={menu ? 'close' : 'menu'} />
        </button>
        <Logo />
        <nav className="nav" aria-label="الأقسام">
          {links.slice(0, 6).map((l) => <NavLink key={l.to} to={l.to}>{l.label}</NavLink>)}
        </nav>
        <SearchBox open={search} onDone={() => setSearch(false)} />
        <div className="header-actions">
          <button type="button" className="icon-btn menu-toggle" aria-label="بحث" onClick={() => setSearch((s) => !s)}><Icon name="search" /></button>
          <Link to={customer ? '/account/favourites' : '/login?next=/account/favourites'} className="icon-btn hide-mobile" aria-label="المفضلة"><Icon name="heart" /></Link>
          <Link to={customer ? '/account' : '/login'} className="icon-btn" aria-label={customer ? 'حسابي' : 'تسجيل الدخول'}><Icon name="user" /></Link>
          <button type="button" className="icon-btn" aria-label={`السلة، ${count} كتب`} onClick={openDrawer}>
            <Icon name="cart" />
            {count > 0 && <span className="count num">{count}</span>}
          </button>
        </div>
      </div>
      <nav className={`mobile-nav ${menu ? 'open' : ''}`} aria-label="القائمة">
        <Link to="/">الرئيسية</Link>
        {links.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
        <Link to="/authors">الكتّاب</Link>
        <Link to={customer ? '/account' : '/login'}>{customer ? 'حسابي' : 'تسجيل الدخول'}</Link>
        <Link to="/contact">تواصل معنا</Link>
      </nav>
    </header>
  );
}

export function FreeShippingProgress({ subtotal, threshold }: { subtotal: string; threshold: string }) {
  const t = toFils(threshold);
  if (t <= 0) return null;
  const left = t - toFils(subtotal);
  const pct = Math.min(100, Math.round((toFils(subtotal) / t) * 100));
  return (
    <div className="ship-progress">
      {left > 0 ? <>أضف كتباً بقيمة <b className="num">{kwd(left / 1000)}</b> واحصل على توصيل مجاني</> : <b style={{ color: 'var(--green-dark)' }}>🎉 طلبك مؤهل للتوصيل المجاني</b>}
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
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="سلة التسوق">
        <div className="drawer-head">
          <h3>سلتك</h3>
          <button type="button" className="icon-btn" onClick={closeDrawer} aria-label="إغلاق"><Icon name="close" /></button>
        </div>
        <div className="drawer-body">
          {lines.length === 0 ? (
            <div className="empty">
              <div className="art">🛒</div>
              <h3>سلتك فارغة</h3>
              <p>ابدأ بإضافة كتابك القادم.</p>
              <Button onClick={() => go('/')}>تصفح الكتب</Button>
            </div>
          ) : (
            lines.map((l) => {
              const ql = q?.lines.find((x) => x.book_id === l.book_id);
              const short = q?.unavailable.find((u) => u.book_id === l.book_id);
              return (
                <div className="cart-item" key={l.book_id}>
                  <BookCover src={l.cover_url} title={l.title} shelf={l.shelf_color} />
                  <div>
                    <Link to={`/books/${l.slug}`} className="t" onClick={closeDrawer}>{l.title}</Link>
                    {l.author_name && <div className="small muted">{l.author_name}</div>}
                    <div style={{ marginTop: 8 }}><QtyStepper value={l.quantity} max={Math.min(20, ql?.stock ?? l.max_quantity ?? 20) || 1} onChange={(n) => setQty(l.book_id, n)} /></div>
                    {short && <div className="small" style={{ color: 'var(--red-dark)', marginTop: 4 }}>{short.available > 0 ? `المتوفر ${short.available} فقط` : 'نفدت الكمية'}</div>}
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <div className="num" style={{ fontWeight: 600 }}>{kwd(ql?.line_total ?? (toFils(l.price) * l.quantity) / 1000)}</div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(l.book_id)} aria-label={`حذف ${l.title}`}><Icon name="trash" size={16} /></button>
                  </div>
                </div>
              );
            })
          )}
        </div>
        {lines.length > 0 && (
          <div className="drawer-foot">
            {q && <FreeShippingProgress subtotal={fromDiscounted(q.subtotal, q.discount)} threshold={q.free_shipping_threshold} />}
            <div className="row"><span>المجموع</span><span className="spacer" /><b className="num">{kwd(q?.subtotal ?? 0)}</b></div>
            <Button size="lg" block onClick={() => go('/checkout')} disabled={!!q?.unavailable.length}>إتمام الطلب</Button>
            <Button variant="outline" block onClick={() => go('/cart')}>عرض السلة</Button>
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
  const wa = whatsappLink(settings.data?.whatsapp_number);
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p style={{ maxWidth: 340 }}>مكتبة للكتب المطبوعة في الكويت. نختار لك الروايات والشعر وكتب تطوير الذات والكتب الإنجليزية ونوصلها إلى باب بيتك.</p>
            <div className="pay-logos" aria-label="طرق الدفع"><span>KNET</span><span>VISA</span><span>Mastercard</span><span>Apple Pay</span><span>Google Pay</span></div>
          </div>
          <div>
            <h4>الأقسام</h4>
            <ul>
              {(cats.data ?? []).map((c) => <li key={c.id}><Link to={`/shelves/${c.slug}`}>{c.name_ar}</Link></li>)}
              <li><Link to="/bestsellers">الأكثر مبيعاً</Link></li>
              <li><Link to="/offers">العروض</Link></li>
            </ul>
          </div>
          <div>
            <h4>المساعدة</h4>
            <ul>
              <li><Link to="/contact">تواصل معنا</Link></li>
              <li><Link to="/contact?type=publish">انشر كتابك معنا</Link></li>
              <li><Link to="/pages/returns">الاستبدال والاسترجاع</Link></li>
              <li><Link to="/pages/shipping">التوصيل</Link></li>
            </ul>
          </div>
          <div>
            <h4>دار وجد</h4>
            <ul>
              <li><Link to="/pages/about">من نحن</Link></li>
              <li><Link to="/authors">الكتّاب</Link></li>
              <li><Link to="/pages/terms">الشروط والأحكام</Link></li>
              <li><Link to="/pages/privacy">سياسة الخصوصية</Link></li>
              {settings.data?.instagram_url && <li><a href={settings.data.instagram_url} target="_blank" rel="noreferrer">إنستغرام</a></li>}
              {wa && <li><a href={wa} target="_blank" rel="noreferrer">واتساب</a></li>}
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} دار وجد. جميع الحقوق محفوظة.</span>
          <span>الأسعار بالدينار الكويتي · التوصيل داخل الكويت</span>
        </div>
      </div>
    </footer>
  );
}

export function Layout() {
  const settings = useSettings();
  const location = useLocation();
  const wa = whatsappLink(settings.data?.whatsapp_number, 'مرحباً دار وجد');
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  const s = settings.data;
  return (
    <>
      <a href="#main" className="sr-only">تخطَّ إلى المحتوى</a>
      {s && Number(s.free_shipping_threshold) > 0 && (
        <div className="announce">توصيل مجاني لجميع مناطق الكويت للطلبات فوق <span className="num">{kwd(s.free_shipping_threshold)}</span></div>
      )}
      <Header />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      {wa && <a className="wa-float" href={wa} target="_blank" rel="noreferrer" aria-label="تواصل عبر واتساب"><WhatsAppIcon /></a>}
    </>
  );
}
