import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError, api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Icon, WhatsAppIcon } from '../components/icons';
import { Button, Crumbs, useTitle } from '../components/ui';
import { CONTACT_EMAIL, useSettings, whatsappLink, whatsappNumber } from '../lib/queries';
import { countries, type CountryCode } from '../lib/region';
import { Flag } from '../components/HeaderMenus';
import { isEn, t } from '../i18n';

const MAX = 1000;
const DEFAULT_INSTAGRAM = 'https://instagram.com/wajd.kw';

const topics = [
  { id: 'request', label: t('طلب') },
  { id: 'publish', label: t('نشر كتاب') },
  { id: 'other', label: t('أخرى') },
] as const;
type Topic = (typeof topics)[number]['id'];

const genres = [
  { id: 'novel', label: t('رواية') },
  { id: 'poetry', label: t('شعر ونصوص') },
  { id: 'self_development', label: t('تطوير ذات') },
  { id: 'english', label: t('بالإنجليزية') },
] as const;

const dialCodes: Record<string, string> = { KW: '+965', SA: '+966', AE: '+971', QA: '+974', BH: '+973', OM: '+968' };

const faqs = [
  { q: t('كم يستغرق التوصيل؟'), a: t('يصلك خلال يومين لجميع مناطق الكويت.') },
  { q: t('هل يمكنني إرجاع الكتاب؟'), a: t('نعم، خلال 7 أيام من الاستلام إذا كان الكتاب بحالته الأصلية. تواصل معنا عبر واتساب لترتيب الإرجاع.') },
  { q: t('ما طرق الدفع؟'), a: t('كي نت، والبطاقات الائتمانية، وApple Pay، والدفع عند الاستلام.') },
  { q: t('هل يمكنني تعديل طلبي بعد الدفع؟'), a: t('نعم ما دام الطلب لم يُشحن بعد. راسلنا برقم الطلب وسنعدّله لك.') },
  { q: t('هل توصلون خارج الكويت؟'), a: t('حالياً نوصل داخل الكويت فقط، ونعمل على التوصيل لدول الخليج قريباً.') },
  { q: t('كيف أتابع كاتبًا وتصلني إصداراته؟'), a: t('افتح صفحة الكاتب واضغط «تابِع»، وسنرسل لك بريداً عند صدور كتاب جديد له.') },
];

function Chips<T extends string>({ value, options, onChange, label }: { value: T | null; options: readonly { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="chips" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button type="button" role="radio" aria-checked={value === o.id} key={o.id} className={`chip-sm ${value === o.id ? 'active' : ''}`} onClick={() => onChange(o.id)}>
          {value === o.id && <Icon name="check" size={14} />} {o.label}
        </button>
      ))}
    </div>
  );
}

export function Contact() {
  useTitle(t('تواصل معنا'));
  const [params] = useSearchParams();
  const { customer } = useAuth();
  const settings = useSettings();
  const [type, setType] = useState<Topic>((topics.find((x) => x.id === params.get('type'))?.id ?? 'request') as Topic);
  const [name, setName] = useState(customer?.name ?? '');
  const [dial, setDial] = useState<CountryCode>('KW');
  const [phone, setPhone] = useState(customer?.phone?.replace(/^\+?965/, '') ?? '');
  const [email, setEmail] = useState(customer?.email ?? '');
  const [message, setMessage] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [genre, setGenre] = useState<(typeof genres)[number]['id'] | null>('novel');
  const [publishedBefore, setPublishedBefore] = useState<'no' | 'yes' | null>('no');
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const publish = type === 'publish';

  const upload = useMutation({
    mutationFn: (f: File) => { const fd = new FormData(); fd.append('file', f); return api<{ url: string; name: string }>('/contact/attachment', { body: fd }); },
    onSuccess: setFile,
  });
  const m = useMutation({
    mutationFn: () => api('/contact', {
      body: {
        type, name, message, email: email.trim() || null, phone: phone.trim() ? `${dialCodes[dial]}${phone.replace(/\D/g, '')}` : null,
        ...(publish ? { book_title: bookTitle || null, book_genre: genre, published_before: publishedBefore === null ? null : publishedBefore === 'yes', attachment_url: file?.url ?? null } : {}),
      },
    }),
  });
  const errs = m.error instanceof ApiError ? m.error.fieldErrors() : {};
  const wa = whatsappLink(whatsappNumber(settings.data), t('مرحباً دار وجد'));
  const ig = settings.data?.instagram_url || DEFAULT_INSTAGRAM;
  const igHandle = '@' + ig.replace(/\/+$/, '').split('/').pop();

  return (
    <div className="container">
      <Crumbs items={[{ label: t('تواصل معنا') }]} />
      <div className="page-banner full" style={{ ['--banner' as string]: '#0a1530' }}>
        <div className="art" style={{ backgroundImage: 'url(/img/banners/contact.jpg)' }} />
        <div className="text">
          <span className="eyebrow">{t('نحن هنا')}</span>
          <h1>{t('تواصل معنا')}</h1>
          <p>{t('لديك سؤال عن طلبك أو عن كتاب، أو تريد النشر معنا؟ اختر الطريقة التي تناسبك، وسنرد عليك خلال ساعتين.')}</p>
          <span className="banner-status">{t('متاحون الآن · السبت - الخميس، ٩ صباحًا - ٩ مساءً')}</span>
        </div>
      </div>

      <div className="channels">
        <div className="channel primary">
          <span className="badge-fast">{t('الأسرع')}</span>
          <div className="hd"><span className="ic" style={{ background: '#e7f3ec', color: '#1f7a4d' }}><WhatsAppIcon size={22} /></span><div><b>{t('واتساب')}</b><div className="val num">{whatsappNumber(settings.data).replace(/^\+?965(\d{4})(\d{4})$/, '+965 $1 $2')}</div></div></div>
          <p>{t('الطريقة الأسرع · نرد خلال ساعتين')}</p>
          {wa && <a className="btn btn-primary" href={wa} target="_blank" rel="noreferrer">{t('ابدأ محادثة')} <Icon name="arrow" size={16} /></a>}
        </div>
        <div className="channel">
          <div className="hd"><span className="ic" style={{ background: '#fdf1dc', color: '#b7791f' }}><Icon name="mail" size={20} /></span><div><b>{t('البريد الإلكتروني')}</b><div className="val">{CONTACT_EMAIL}</div></div></div>
          <p>{t('نرد خلال يوم عمل')}</p>
          <a className="btn btn-soft" href={`mailto:${CONTACT_EMAIL}`}>{t('أرسل بريدًا')} <Icon name="arrow" size={16} /></a>
        </div>
        <div className="channel">
          <div className="hd"><span className="ic" style={{ background: '#fde8ea', color: '#c2334d' }}><Icon name="instagram" size={20} /></span><div><b>{t('إنستغرام')}</b><div className="val">{igHandle}</div></div></div>
          <p>{t('الإصدارات الجديدة والعروض أول بأول')}</p>
          <a className="btn btn-soft" href={ig} target="_blank" rel="noreferrer">{t('زُر الحساب')} <Icon name="arrow" size={16} /></a>
        </div>
      </div>

      <div className="open-book contact-book">
        <section>
          {m.isSuccess ? (
            <div className="result" style={{ margin: 'auto' }}>
              <div className="icon ok">✓</div>
              <h2>{t('وصلتنا رسالتك')}</h2>
              <p className="muted">{t('شكراً')} {name.split(' ')[0]}{t('، سنتواصل معك قريباً.')}</p>
              <Button variant="outline" onClick={() => { m.reset(); setMessage(''); setFile(null); }}>{t('أرسل رسالة أخرى')}</Button>
            </div>
          ) : (
            <form className="contact-form" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
              <h2>{t('تواصل معنا')}</h2>
              <div className="field"><span className="label">{t('موضوع رسالتك')}</span><Chips label={t('موضوع رسالتك')} value={type} options={topics} onChange={setType} /></div>
              <div className="grid-2">
                <label className="field"><span className="label">{t('اسمك')}</span>
                  <input className="input line-input" required minLength={2} placeholder={t('مثلاً دينا')} value={name} onChange={(e) => setName(e.target.value)} />
                  {errs.name && <span className="error">{errs.name}</span>}
                </label>
                <div className="field"><span className="label">{t('رقم الهاتف')}</span>
                  <div className="phone-line">
                    <input className="input line-input" dir="ltr" inputMode="tel" placeholder={t('مثلاً 0000 9000')} aria-label={t('رقم الهاتف')} value={phone} onChange={(e) => setPhone(e.target.value)} />
                    <label className="dial">
                      <Flag code={dial} />
                      <span className="num" dir="ltr">{dialCodes[dial]}</span><Icon name="chevronDown" size={12} />
                      <select aria-label={t('رمز الدولة')} value={dial} onChange={(e) => setDial(e.target.value as CountryCode)}>
                        {countries.map((c) => <option key={c.code} value={c.code}>{isEn ? c.nameEn : c.name} {dialCodes[c.code]}</option>)}
                      </select>
                    </label>
                  </div>
                  {errs.phone && <span className="error">{errs.phone}</span>}
                </div>
              </div>
              <label className="field"><span className="label">{t('البريد الإلكتروني')}</span>
                <input className="input line-input" type="email" dir="ltr" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                {errs.email && <span className="error">{errs.email === 'Email or phone is required' ? t('اكتب رقم الهاتف أو البريد الإلكتروني') : errs.email}</span>}
              </label>
              {publish && (
                <>
                  <label className="field"><span className="label">{t('عنوان الكتاب')}</span>
                    <input className="input line-input" placeholder={t('عنوان مبدئي')} value={bookTitle} onChange={(e) => setBookTitle(e.target.value)} />
                  </label>
                  <div className="field"><span className="label">{t('نوع الكتاب')}</span><Chips label={t('نوع الكتاب')} value={genre} options={genres} onChange={setGenre} /></div>
                </>
              )}
              <label className="field"><span className="label">{publish ? t('نبذة عن الكتاب') : t('رسالتك')}</span>
                <textarea className="textarea" rows={4} required minLength={5} maxLength={MAX} value={message} onChange={(e) => setMessage(e.target.value)}
                  placeholder={publish ? t('عن ماذا يتحدث كتابك؟ ولماذا تريد نشره مع وجد؟') : type === 'request' ? t('اسم الكتاب والكاتب، أو رقم طلبك') : t('كيف نساعدك؟')} />
                <span className="hint-row"><span>{publish ? t('تكفي نبذة قصيرة من 3 إلى 5 أسطر') : ''}</span><span className="num">{message.length}/{MAX}</span></span>
                {errs.message && <span className="error">{errs.message}</span>}
              </label>
              {publish && (
                <>
                  <div>
                    <input ref={fileInput} type="file" hidden accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.target.value = ''; }} />
                    {file ? (
                      <span className="attach done"><Icon name="file" size={16} /> {file.name} <button type="button" aria-label={t('إزالة')} onClick={() => setFile(null)}><Icon name="close" size={14} /></button></span>
                    ) : (
                      <button type="button" className="attach" onClick={() => fileInput.current?.click()} disabled={upload.isPending}>
                        <Icon name="file" size={16} /> {upload.isPending ? t('جارٍ الرفع…') : t('أرفق العمل كاملًا (Word فقط)')}
                      </button>
                    )}
                    {upload.error && <div className="error">{upload.error.message}</div>}
                  </div>
                  <div className="field"><span className="label">{t('هل نشرت كتابًا من قبل؟')}</span>
                    <Chips label={t('هل نشرت كتابًا من قبل؟')} value={publishedBefore} options={[{ id: 'no', label: t('لا، هذا كتابي الأول') }, { id: 'yes', label: t('نعم، نشرت من قبل') }] as const} onChange={setPublishedBefore} />
                  </div>
                </>
              )}
              {m.error && !Object.keys(errs).length && <div className="alert alert-error">{m.error.message}</div>}
              <Button type="submit" block size="lg" loading={m.isPending}>{t('أرسل')} <Icon name="mail" size={18} /></Button>
              <p className="small muted">{t('سنرد عليك على الرقم أو البريد الذي كتبته.')}</p>
            </form>
          )}
          <span className="pg num">{isEn ? '13' : '١٣'}</span>
        </section>
        <section id="faq">
          <h2>{t('أسئلة شائعة')}</h2>
          <div className="faq">
            {faqs.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>{f.q}<Icon name="chevronDown" size={16} /></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <div className="faq-cta">
            <div style={{ flex: 1 }}><b>{t('لم تجد إجابتك؟')}</b><div className="small muted">{t('راسلنا على واتساب وسنرد عليك خلال ساعتين.')}</div></div>
            {wa && <a className="btn btn-outline btn-sm" href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon size={16} /> {t('واتساب')}</a>}
          </div>
          <span className="pg num">{isEn ? '12' : '١٢'}</span>
        </section>
      </div>
    </div>
  );
}
