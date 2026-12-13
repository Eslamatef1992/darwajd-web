import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError, api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Icon, WhatsAppIcon } from '../components/icons';
import { Button, useTitle } from '../components/ui';
import { CONTACT_EMAIL, useSettings, whatsappLink, whatsappNumber } from '../lib/queries';
import { t } from '../i18n';

const MAX = 1000;

const topics = [
  { id: 'request', label: t('طلب') },
  { id: 'publish', label: t('نشر كتاب') },
  { id: 'other', label: t('أخرى') },
] as const;

const faqs = [
  { q: t('كم يستغرق التوصيل؟'), a: t('نوصل إلى جميع مناطق الكويت خلال يوم إلى يومي عمل من تأكيد الطلب.') },
  { q: t('هل يمكنني إرجاع الكتاب؟'), a: t('نعم، خلال 7 أيام من الاستلام إذا كان الكتاب بحالته الأصلية. تواصل معنا عبر واتساب لترتيب الإرجاع.') },
  { q: t('ما طرق الدفع؟'), a: t('كي نت، والبطاقات الائتمانية، وApple Pay، والدفع عند الاستلام.') },
  { q: t('هل يمكنني تعديل طلبي بعد الدفع؟'), a: t('نعم ما دام الطلب لم يُشحن بعد. راسلنا برقم الطلب وسنعدّله لك.') },
  { q: t('هل توصلون خارج الكويت؟'), a: t('حالياً نوصل داخل الكويت فقط، ونعمل على التوصيل لدول الخليج قريباً.') },
  { q: t('كيف أتابع كاتباً وتصلني إصداراته؟'), a: t('افتح صفحة الكاتب واضغط «تابِع»، وسنرسل لك بريداً عند صدور كتاب جديد له.') },
];

export function Contact() {
  useTitle(t('تواصل معنا'));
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
  const wa = whatsappLink(whatsappNumber(settings.data), t('مرحباً دار وجد'));
  const ig = settings.data?.instagram_url;
  const igHandle = ig ? '@' + ig.replace(/\/+$/, '').split('/').pop() : '';

  return (
    <div className="container">
      <nav className="crumbs" aria-label={t('المسار')}><a href="/">{t('الرئيسية')}</a><span>/</span><span>{t('تواصل معنا')}</span></nav>
      <div className="page-banner" style={{ ['--banner' as string]: 'var(--navy)' }}>
        <div className="art deco" aria-hidden="true">{[180, 230, 150, 260, 200, 170].map((h, i) => <i key={i} style={{ height: h }} />)}</div>
        <div className="text">
          <span className="eyebrow">{t('نحن هنا')}</span>
          <h1>{t('تواصل معنا')}</h1>
          <p>{t('اسألنا عن طلبك، أو عن كتاب تبحث عنه، أو أرسل لنا مخطوطتك للنشر.')}</p>
          <span className="banner-status">{t('متاحون الآن · السبت - الخميس ٩ صباحاً - ٩ مساءً')}</span>
        </div>
      </div>

      <div className="channels">
        {wa && (
          <div className="channel primary">
            <span className="badge-fast">{t('الأسرع')}</span>
            <div className="hd"><span className="ic" style={{ background: '#e7f8ee', color: '#25d366' }}><WhatsAppIcon size={22} /></span><div><b>{t('واتساب')}</b><div className="val num">{whatsappNumber(settings.data)}</div></div></div>
            <p>{t('نرد عادة خلال دقائق في أوقات العمل.')}</p>
            <a className="btn btn-primary" href={wa} target="_blank" rel="noreferrer">{t('ابدأ محادثة')}</a>
          </div>
        )}
        <div className="channel">
          <div className="hd"><span className="ic" style={{ background: 'var(--paper-100)', color: 'var(--blue-600)' }}><Icon name="send" size={20} /></span><div><b>{t('البريد الإلكتروني')}</b><div className="val">{CONTACT_EMAIL}</div></div></div>
          <p>{t('للطلبات الخاصة ومخطوطات النشر، نرد خلال يوم عمل.')}</p>
          <a className="btn btn-soft" href={`mailto:${CONTACT_EMAIL}`}>{t('أرسل بريداً')}</a>
        </div>
        {ig && (
          <div className="channel">
            <div className="hd"><span className="ic" style={{ background: '#fdeef3', color: '#c13584' }}><Icon name="instagram" size={20} /></span><div><b>{t('إنستغرام')}</b><div className="val">{igHandle}</div></div></div>
            <p>{t('تابع جديد إصداراتنا وعروض الرف أولاً بأول.')}</p>
            <a className="btn btn-soft" href={ig} target="_blank" rel="noreferrer">{t('زُر الحساب')}</a>
          </div>
        )}
      </div>

      <div className="open-book">
        <section>
          {m.isSuccess ? (
            <div className="result" style={{ margin: 'auto' }}>
              <div className="icon ok">✓</div>
              <h2>{t('وصلتنا رسالتك')}</h2>
              <p className="muted">{t('شكراً')} {name.split(' ')[0]}{t('، سنتواصل معك قريباً.')}</p>
              <Button variant="outline" onClick={() => { m.reset(); setMessage(''); }}>{t('أرسل رسالة أخرى')}</Button>
            </div>
          ) : (
            <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
              <h2>{t('أرسل لنا رسالة')}</h2>
              <div className="row wrap" role="radiogroup" aria-label={t('موضوع الرسالة')} style={{ gap: 8 }}>
                {topics.map((t) => <button type="button" role="radio" aria-checked={type === t.id} key={t.id} className={`chip-sm ${type === t.id ? 'active' : ''}`} onClick={() => setType(t.id)}>{t.label}</button>)}
              </div>
              <label className="field"><span className="label">{t('اسمك')}</span>
                <input className="input line-input" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
                {errs.name && <span className="error">{errs.name}</span>}
              </label>
              <label className="field"><span className="label">{t('رقم الهاتف أو البريد الإلكتروني')}</span>
                <input className="input line-input" dir="ltr" style={{ textAlign: 'right' }} required value={reach} onChange={(e) => setReach(e.target.value)} />
                {(errs.email || errs.phone) && <span className="error">{errs.email ?? errs.phone}</span>}
              </label>
              <label className="field"><span className="label">{t('الوصف')}</span>
                <textarea className="textarea" rows={5} required minLength={5} maxLength={MAX} value={message} onChange={(e) => setMessage(e.target.value)}
                  placeholder={type === 'publish' ? t('نبذة عن كتابك وعدد صفحاته') : type === 'request' ? t('اسم الكتاب والكاتب') : t('كيف نساعدك؟')} />
                <span className="small muted num" style={{ textAlign: 'left' }}>{message.length}/{MAX}</span>
                {errs.message && <span className="error">{errs.message}</span>}
              </label>
              {m.error && !Object.keys(errs).length && <div className="alert alert-error">{m.error.message}</div>}
              <div><Button type="submit" loading={m.isPending}><Icon name="send" size={16} /> {t('أرسل الرسالة')}</Button></div>
            </form>
          )}
          <span className="pg num">{t('١')}</span>
        </section>
        <section id="faq">
          <h2>{t('أسئلة شائعة')}</h2>
          <div className="faq">
            {faqs.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <div className="faq-cta">
            <div style={{ flex: 1 }}><b>{t('لم تجد إجابتك؟')}</b><div className="small muted">{t('راسلنا على واتساب وسنرد عليك.')}</div></div>
            {wa && <a className="btn btn-primary btn-sm" href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon size={16} /> {t('واتساب')}</a>}
          </div>
          <span className="pg num" style={{ textAlign: 'left' }}>{t('٢')}</span>
        </section>
      </div>
    </div>
  );
}
