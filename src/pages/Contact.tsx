import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError, api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Icon, WhatsAppIcon } from '../components/icons';
import { Button, useTitle } from '../components/ui';
import { useSettings, whatsappLink } from '../lib/queries';

/** Public mailbox shown on the email card. Confirm with the client before launch. */
const CONTACT_EMAIL = 'info@darwajd.com';
const MAX = 1000;

const topics = [
  { id: 'request', label: 'طلب' },
  { id: 'publish', label: 'نشر كتاب' },
  { id: 'other', label: 'أخرى' },
] as const;

const faqs = [
  { q: 'كم يستغرق التوصيل؟', a: 'نوصل إلى جميع مناطق الكويت خلال يوم إلى يومي عمل من تأكيد الطلب.' },
  { q: 'هل يمكنني إرجاع الكتاب؟', a: 'نعم، خلال 7 أيام من الاستلام إذا كان الكتاب بحالته الأصلية. تواصل معنا عبر واتساب لترتيب الإرجاع.' },
  { q: 'ما طرق الدفع؟', a: 'كي نت، والبطاقات الائتمانية، وApple Pay، والدفع عند الاستلام.' },
  { q: 'هل يمكنني تعديل طلبي بعد الدفع؟', a: 'نعم ما دام الطلب لم يُشحن بعد. راسلنا برقم الطلب وسنعدّله لك.' },
  { q: 'هل توصلون خارج الكويت؟', a: 'حالياً نوصل داخل الكويت فقط، ونعمل على التوصيل لدول الخليج قريباً.' },
  { q: 'كيف أتابع كاتباً وتصلني إصداراته؟', a: 'افتح صفحة الكاتب واضغط «تابِع»، وسنرسل لك بريداً عند صدور كتاب جديد له.' },
];

export function Contact() {
  useTitle('تواصل معنا');
  const [params] = useSearchParams();
  const { customer } = useAuth();
  const settings = useSettings();
  const initial = (topics.find((t) => t.id === params.get('type'))?.id ?? 'request') as (typeof topics)[number]['id'];
  const [type, setType] = useState(initial);
  const [name, setName] = useState(customer?.name ?? '');
  const [reach, setReach] = useState(customer?.email ?? customer?.phone ?? '');
  const [message, setMessage] = useState('');
  const isEmail = reach.includes('@');
  const m = useMutation({
    mutationFn: () => api('/contact', { body: { type, name, message, email: isEmail ? reach : null, phone: !isEmail && reach ? reach : null } }),
  });
  const errs = m.error instanceof ApiError ? m.error.fieldErrors() : {};
  const wa = whatsappLink(settings.data?.whatsapp_number, 'مرحباً دار وجد');
  const ig = settings.data?.instagram_url;
  const igHandle = ig ? '@' + ig.replace(/\/+$/, '').split('/').pop() : '';

  return (
    <div className="container">
      <nav className="crumbs" aria-label="المسار"><a href="/">الرئيسية</a><span>/</span><span>تواصل معنا</span></nav>
      <div className="page-banner" style={{ ['--banner' as string]: 'var(--navy)' }}>
        <div className="art deco" aria-hidden="true">{[180, 230, 150, 260, 200, 170].map((h, i) => <i key={i} style={{ height: h }} />)}</div>
        <div className="text">
          <span className="eyebrow">نحن هنا</span>
          <h1>تواصل معنا</h1>
          <p>اسألنا عن طلبك، أو عن كتاب تبحث عنه، أو أرسل لنا مخطوطتك للنشر.</p>
          <span className="banner-status">متاحون الآن · السبت - الخميس ٩ صباحاً - ٩ مساءً</span>
        </div>
      </div>

      <div className="channels">
        {wa && (
          <div className="channel primary">
            <span className="badge-fast">الأسرع</span>
            <div className="hd"><span className="ic" style={{ background: '#e7f8ee', color: '#25d366' }}><WhatsAppIcon size={22} /></span><div><b>واتساب</b><div className="val num">{settings.data?.whatsapp_number}</div></div></div>
            <p>نرد عادة خلال دقائق في أوقات العمل.</p>
            <a className="btn btn-primary" href={wa} target="_blank" rel="noreferrer">ابدأ محادثة</a>
          </div>
        )}
        <div className="channel">
          <div className="hd"><span className="ic" style={{ background: 'var(--paper-100)', color: 'var(--blue-600)' }}><Icon name="send" size={20} /></span><div><b>البريد الإلكتروني</b><div className="val">{CONTACT_EMAIL}</div></div></div>
          <p>للطلبات الخاصة ومخطوطات النشر، نرد خلال يوم عمل.</p>
          <a className="btn btn-soft" href={`mailto:${CONTACT_EMAIL}`}>أرسل بريداً</a>
        </div>
        {ig && (
          <div className="channel">
            <div className="hd"><span className="ic" style={{ background: '#fdeef3', color: '#c13584' }}><Icon name="instagram" size={20} /></span><div><b>إنستغرام</b><div className="val">{igHandle}</div></div></div>
            <p>تابع جديد إصداراتنا وعروض الرف أولاً بأول.</p>
            <a className="btn btn-soft" href={ig} target="_blank" rel="noreferrer">زُر الحساب</a>
          </div>
        )}
      </div>

      <div className="open-book">
        <section>
          {m.isSuccess ? (
            <div className="result" style={{ margin: 'auto' }}>
              <div className="icon ok">✓</div>
              <h2>وصلتنا رسالتك</h2>
              <p className="muted">شكراً {name.split(' ')[0]}، سنتواصل معك قريباً.</p>
              <Button variant="outline" onClick={() => { m.reset(); setMessage(''); }}>أرسل رسالة أخرى</Button>
            </div>
          ) : (
            <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
              <h2>أرسل لنا رسالة</h2>
              <div className="row wrap" role="radiogroup" aria-label="موضوع الرسالة" style={{ gap: 8 }}>
                {topics.map((t) => <button type="button" role="radio" aria-checked={type === t.id} key={t.id} className={`chip-sm ${type === t.id ? 'active' : ''}`} onClick={() => setType(t.id)}>{t.label}</button>)}
              </div>
              <label className="field"><span className="label">اسمك</span>
                <input className="input line-input" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
                {errs.name && <span className="error">{errs.name}</span>}
              </label>
              <label className="field"><span className="label">رقم الهاتف أو البريد الإلكتروني</span>
                <input className="input line-input" dir="ltr" style={{ textAlign: 'right' }} required value={reach} onChange={(e) => setReach(e.target.value)} />
                {(errs.email || errs.phone) && <span className="error">{errs.email ?? errs.phone}</span>}
              </label>
              <label className="field"><span className="label">الوصف</span>
                <textarea className="textarea" rows={5} required minLength={5} maxLength={MAX} value={message} onChange={(e) => setMessage(e.target.value)}
                  placeholder={type === 'publish' ? 'نبذة عن كتابك وعدد صفحاته' : type === 'request' ? 'اسم الكتاب والكاتب' : 'كيف نساعدك؟'} />
                <span className="small muted num" style={{ textAlign: 'left' }}>{message.length}/{MAX}</span>
                {errs.message && <span className="error">{errs.message}</span>}
              </label>
              {m.error && !Object.keys(errs).length && <div className="alert alert-error">{m.error.message}</div>}
              <div><Button type="submit" loading={m.isPending}><Icon name="send" size={16} /> أرسل الرسالة</Button></div>
            </form>
          )}
          <span className="pg num">١</span>
        </section>
        <section id="faq">
          <h2>أسئلة شائعة</h2>
          <div className="faq">
            {faqs.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <div className="faq-cta">
            <div style={{ flex: 1 }}><b>لم تجد إجابتك؟</b><div className="small muted">راسلنا على واتساب وسنرد عليك.</div></div>
            {wa && <a className="btn btn-primary btn-sm" href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon size={16} /> واتساب</a>}
          </div>
          <span className="pg num" style={{ textAlign: 'left' }}>٢</span>
        </section>
      </div>
    </div>
  );
}
