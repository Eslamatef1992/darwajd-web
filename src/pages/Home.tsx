import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Home as HomeData } from '../api/types';
import { BookCover, BookGridSkeleton, BookShelf } from '../components/books';
import { Icon } from '../components/icons';
import { Empty, ErrorState, useTitle } from '../components/ui';
import { kwd } from '../lib/format';
import { useCategories, useSettings } from '../lib/queries';

function Section({ title, sub, to, children }: { title: string; sub?: string; to?: string; children: React.ReactNode }) {
  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        {to && <Link to={to} className="btn btn-ghost">عرض الكل ‹</Link>}
      </div>
      {children}
    </section>
  );
}

export function Home() {
  useTitle(null);
  const home = useQuery({ queryKey: ['home'], queryFn: () => api<HomeData>('/home') });
  const cats = useCategories();
  const settings = useSettings();
  const h = home.data;
  const heroBooks = (h?.bestsellers.length ? h.bestsellers : h?.new_arrivals ?? []).slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <h1>لكل قارئ كتاب ينتظره</h1>
            <p>روايات وشعر وتطوير ذات وكتب إنجليزية مطبوعة، نختارها بعناية ونوصلها إلى جميع مناطق الكويت.</p>
            <div className="row wrap" style={{ justifyContent: 'inherit' }}>
              <Link to="/bestsellers" className="btn btn-accent btn-lg">تصفح الأكثر مبيعاً</Link>
              <Link to="/new" className="btn btn-lg" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.4)' }}>وصل حديثاً</Link>
            </div>
          </div>
          <div className="hero-books" aria-hidden="true">
            {heroBooks.map((b) => <BookCover key={b.id} src={b.cover_url} title={b.title_ar} shelf={b.shelf_color} />)}
          </div>
        </div>
      </section>

      <div className="container">
        <section className="section">
          <div className="aisles">
            {(cats.data ?? []).map((c) => (
              <Link key={c.id} to={`/shelves/${c.slug}`} className="aisle" style={{ ['--shelf' as string]: `var(--shelf-${c.shelf_color})` }}>
                <b>{c.name_ar}</b>
                <span>{c.book_count} كتاب ‹</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section perks">
          <div className="perk"><span className="ico"><Icon name="truck" /></span><div><b>توصيل لكل مناطق الكويت</b><div className="small muted">{settings.data && Number(settings.data.free_shipping_threshold) > 0 ? <>مجاناً فوق <span className="num">{kwd(settings.data.free_shipping_threshold)}</span></> : 'خلال ١-٢ يوم عمل'}</div></div></div>
          <div className="perk"><span className="ico"><Icon name="lock" /></span><div><b>دفع آمن</b><div className="small muted">كي نت، بطاقات، Apple Pay و Google Pay</div></div></div>
          <div className="perk"><span className="ico"><Icon name="book" /></span><div><b>كتب مطبوعة أصلية</b><div className="small muted">مختارة من دور نشر موثوقة</div></div></div>
        </section>

        {home.isLoading && <section className="section"><BookGridSkeleton n={6} /></section>}
        {home.error && <ErrorState error={home.error} retry={() => home.refetch()} />}
        {h && h.new_arrivals.length === 0 && <Empty title="الرفوف قيد التجهيز">نضيف الكتب قريباً، عد لزيارتنا.</Empty>}

        {h && h.bestsellers.length > 0 && <Section title="الأكثر مبيعاً" sub="ما يقرؤه الناس في الكويت هذه الأيام" to="/bestsellers"><BookShelf books={h.bestsellers} /></Section>}
        {h && h.new_arrivals.length > 0 && <Section title="وصل حديثاً" to="/new"><BookShelf books={h.new_arrivals} /></Section>}
        {h && h.offers.length > 0 && <Section title="عروض" sub="أسعار خاصة لفترة محدودة" to="/offers"><BookShelf books={h.offers} /></Section>}

        <section className="section quote-block">
          <blockquote>«الكتاب هو الصديق الذي لا يخون»</blockquote>
          <p className="muted">اقرأ أكثر مع دار وجد</p>
        </section>

        {h?.shelves.map((s) => (
          <Section key={s.id} title={s.name_ar} to={`/shelves/${s.slug}`}><BookShelf books={s.books} /></Section>
        ))}
      </div>
    </>
  );
}
