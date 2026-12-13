import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError, api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Icon, WhatsAppIcon } from '../components/icons';
import { Button, Field, Input, Textarea, useTitle } from '../components/ui';
import { localPhone } from '../lib/format';
import { useSettings, whatsappLink } from '../lib/queries';

const types = [
  { id: 'request', label: 'طلب كتاب', hint: 'لم تجد كتاباً تبحث عنه؟ أخبرنا وسنحاول توفيره.', subject: 'اسم الكتاب والكاتب' },
  { id: 'publish', label: 'انشر كتابك', hint: 'كاتب وتبحث عن دار نشر؟ أرسل لنا نبذة عن كتابك.', subject: 'عنوان الكتاب' },
  { id: 'other', label: 'استفسار آخر', hint: 'أسئلة عن الطلبات أو التوصيل أو أي شيء آخر.', subject: 'الموضوع' },
] as const;

export function Contact() {
  useTitle('تواصل معنا');
  const [params] = useSearchParams();
  const { customer } = useAuth();
  const settings = useSettings();
  const initial = (types.find((t) => t.id === params.get('type'))?.id ?? 'request') as (typeof types)[number]['id'];
  const [type, setType] = useState(initial);
  const [f, setF] = useState({ name: customer?.name ?? '', email: customer?.email ?? '', phone: localPhone(customer?.phone), subject: '', message: '' });
  const m = useMutation({ mutationFn: () => api('/contact', { body: { type, ...f, email: f.email || null, phone: f.phone || null } }) });
  const errs = m.error instanceof ApiError ? m.error.fieldErrors() : {};
  const t = types.find((x) => x.id === type)!;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const wa = whatsappLink(settings.data?.whatsapp_number, 'مرحباً دار وجد');
  return (
    <div className="container page">
      <div className="page-title"><h1>تواصل معنا</h1><p>نرد عادة خلال يوم عمل.</p></div>
      <div className="contact-grid">
        <div className="card card-pad">
          {m.isSuccess ? (
            <div className="result">
              <div className="icon ok">✓</div>
              <h2>وصلتنا رسالتك</h2>
              <p className="muted">شكراً {f.name.split(' ')[0]}، سنتواصل معك قريباً.</p>
              <Button variant="outline" onClick={() => { m.reset(); setF({ ...f, subject: '', message: '' }); }}>أرسل رسالة أخرى</Button>
            </div>
          ) : (
            <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
              <div className="row wrap" role="radiogroup" aria-label="نوع الرسالة">
                {types.map((x) => <button type="button" role="radio" aria-checked={type === x.id} key={x.id} className={`chip ${type === x.id ? 'active' : ''}`} onClick={() => setType(x.id)}>{x.label}</button>)}
              </div>
              <p className="muted small" style={{ margin: 0 }}>{t.hint}</p>
              <Field label="الاسم" error={errs.name} htmlFor="ct-name"><Input id="ct-name" required value={f.name} onChange={set('name')} /></Field>
              <div className="grid-2">
                <Field label="البريد الإلكتروني" error={errs.email} htmlFor="ct-email"><Input id="ct-email" type="email" ltr value={f.email} onChange={set('email')} invalid={!!errs.email} /></Field>
                <Field label="رقم الجوال" htmlFor="ct-phone"><Input id="ct-phone" type="tel" ltr value={f.phone} onChange={set('phone')} placeholder="+965" /></Field>
              </div>
              <Field label={t.subject} htmlFor="ct-subject"><Input id="ct-subject" value={f.subject} onChange={set('subject')} maxLength={200} /></Field>
              <Field label="رسالتك" error={errs.message} htmlFor="ct-msg"><Textarea id="ct-msg" required minLength={5} value={f.message} onChange={set('message')} maxLength={5000} /></Field>
              {m.error && !Object.keys(errs).length && <div className="alert alert-error">{m.error.message}</div>}
              {errs.email && !f.email && !f.phone && <div className="alert alert-error">أدخل البريد الإلكتروني أو رقم الجوال لنتمكن من الرد عليك.</div>}
              <div><Button type="submit" size="lg" loading={m.isPending}>إرسال</Button></div>
            </form>
          )}
        </div>
        <aside className="card">
          {wa && <a className="contact-channel" href={wa} target="_blank" rel="noreferrer"><span className="perk ico" style={{ background: '#e7f8ee', color: '#25d366', border: 0, padding: 0, width: 44, height: 44, display: 'grid', placeItems: 'center', borderRadius: '50%' }}><WhatsAppIcon size={22} /></span><div><b>واتساب</b><div className="small muted num">{settings.data?.whatsapp_number}</div></div></a>}
          {settings.data?.instagram_url && <a className="contact-channel" href={settings.data.instagram_url} target="_blank" rel="noreferrer"><Icon name="heart" /><div><b>إنستغرام</b><div className="small muted">تابع جديدنا</div></div></a>}
          <div className="contact-channel"><Icon name="truck" /><div><b>التوصيل</b><div className="small muted">لجميع مناطق الكويت خلال ١-٢ يوم عمل</div></div></div>
        </aside>
      </div>
    </div>
  );
}
