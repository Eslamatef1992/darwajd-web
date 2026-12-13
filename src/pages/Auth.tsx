import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError, api } from '../api/client';
import type { Customer } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { Button, Field, Input, useTitle } from '../components/ui';
import { t } from '../i18n';

/** Only allow redirects inside the site. */
function safeNext(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/account';
}

export function Login() {
  useTitle(t('تسجيل الدخول'));
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const { customer, signIn } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const m = useMutation({
    mutationFn: () => api<{ token: string; customer: Customer }>('/auth/login', { body: { email, password } }),
    onSuccess: (r) => {
      signIn(r.token, r.customer);
      navigate(next, { replace: true });
    },
  });
  if (customer) return <Navigate to={next} replace />;
  return (
    <div className="container page auth-wrap">
      <div className="card">
        <h1>{t('أهلاً بعودتك')}</h1>
        <p className="muted" style={{ textAlign: 'center' }}>{t('سجّل الدخول لمتابعة طلباتك وكتّابك المفضلين.')}</p>
        <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
          <Field label={t('البريد الإلكتروني')} htmlFor="l-email"><Input id="l-email" type="email" ltr required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label={t('كلمة المرور')} htmlFor="l-pw" hint={<Link to="/forgot-password">{t('نسيت كلمة المرور؟')}</Link>}>
            <Input id="l-pw" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {m.error && <div className="alert alert-error">{m.error.message}</div>}
          <Button type="submit" size="lg" block loading={m.isPending}>{t('تسجيل الدخول')}</Button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 20 }}>{t('ليس لديك حساب؟')} <Link to={`/register?next=${encodeURIComponent(next)}`}>{t('أنشئ حساباً')}</Link></p>
        {count > 0 && <Link to="/checkout" className="btn btn-ghost btn-block">{t('أكمل الطلب كضيف')}</Link>}
      </div>
    </div>
  );
}

export function Register() {
  useTitle(t('إنشاء حساب'));
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const { customer, signIn } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const m = useMutation({
    mutationFn: () => api<{ token: string; customer: Customer }>('/auth/register', { body: { ...f, phone: f.phone || undefined } }),
    onSuccess: (r) => {
      signIn(r.token, r.customer);
      navigate(next, { replace: true });
    },
  });
  if (customer) return <Navigate to={next} replace />;
  const errs = m.error instanceof ApiError ? m.error.fieldErrors() : {};
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="container page auth-wrap">
      <div className="card">
        <h1>{t('أنشئ حسابك')}</h1>
        <p className="muted" style={{ textAlign: 'center' }}>{t('تابع طلباتك واحفظ عناوينك وكتبك المفضلة.')}</p>
        <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
          <Field label={t('الاسم')} error={errs.name} htmlFor="r-name"><Input id="r-name" required autoComplete="name" value={f.name} onChange={set('name')} invalid={!!errs.name} /></Field>
          <Field label={t('البريد الإلكتروني')} error={errs.email} htmlFor="r-email"><Input id="r-email" type="email" ltr required autoComplete="email" value={f.email} onChange={set('email')} invalid={!!errs.email} /></Field>
          <Field label={t('رقم الجوال (اختياري)')} error={errs.phone} htmlFor="r-phone"><Input id="r-phone" type="tel" ltr autoComplete="tel-national" placeholder="99123456" value={f.phone} onChange={set('phone')} invalid={!!errs.phone} /></Field>
          <Field label={t('كلمة المرور')} hint={t('8 أحرف على الأقل')} error={errs.password} htmlFor="r-pw"><Input id="r-pw" type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} invalid={!!errs.password} /></Field>
          {m.error && !Object.keys(errs).length && <div className="alert alert-error">{m.error.message}</div>}
          <Button type="submit" size="lg" block loading={m.isPending}>{t('إنشاء الحساب')}</Button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 20 }}>{t('لديك حساب؟')} <Link to={`/login?next=${encodeURIComponent(next)}`}>{t('سجّل الدخول')}</Link></p>
      </div>
    </div>
  );
}

export function ForgotPassword() {
  useTitle(t('نسيت كلمة المرور'));
  const [email, setEmail] = useState('');
  const m = useMutation({ mutationFn: () => api('/auth/forgot-password', { body: { email } }) });
  return (
    <div className="container page auth-wrap">
      <div className="card">
        <h1>{t('نسيت كلمة المرور؟')}</h1>
        {m.isSuccess ? (
          <div className="stack" style={{ textAlign: 'center' }}>
            <div className="alert alert-success">{t('إذا كان البريد')} <b dir="ltr">{email}</b> {t('مسجلاً لدينا فستصلك رسالة فيها رابط لتعيين كلمة مرور جديدة خلال دقائق. الرابط صالح لمدة ساعة.')}</div>
            <Link to="/login">{t('العودة لتسجيل الدخول')}</Link>
          </div>
        ) : (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
            <p className="muted" style={{ textAlign: 'center' }}>{t('أدخل بريدك الإلكتروني وسنرسل لك رابطاً لتعيين كلمة مرور جديدة.')}</p>
            <Field label={t('البريد الإلكتروني')} htmlFor="f-email"><Input id="f-email" type="email" ltr required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            {m.error && <div className="alert alert-error">{m.error.message}</div>}
            <Button type="submit" size="lg" block loading={m.isPending}>{t('أرسل الرابط')}</Button>
            <Link to="/login" style={{ textAlign: 'center' }}>{t('العودة لتسجيل الدخول')}</Link>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPassword() {
  useTitle(t('كلمة مرور جديدة'));
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const m = useMutation({ mutationFn: () => api('/auth/reset-password', { body: { token, password } }) });
  const mismatch = confirm.length > 0 && confirm !== password;
  return (
    <div className="container page auth-wrap">
      <div className="card">
        <h1>{t('كلمة مرور جديدة')}</h1>
        {m.isSuccess ? (
          <div className="stack" style={{ textAlign: 'center' }}>
            <div className="alert alert-success">{t('تم تغيير كلمة المرور. يمكنك تسجيل الدخول الآن.')}</div>
            <Link to="/login" className="btn btn-primary">{t('تسجيل الدخول')}</Link>
          </div>
        ) : !token ? (
          <div className="alert alert-error">{t('الرابط غير مكتمل.')} <Link to="/forgot-password">{t('اطلب رابطاً جديداً')}</Link></div>
        ) : (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!mismatch) m.mutate(); }}>
            <Field label={t('كلمة المرور الجديدة')} hint={t('8 أحرف على الأقل')} htmlFor="n-pw"><Input id="n-pw" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            <Field label={t('تأكيد كلمة المرور')} error={mismatch ? t('كلمتا المرور غير متطابقتين') : undefined} htmlFor="n-pw2"><Input id="n-pw2" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} invalid={mismatch} /></Field>
            {m.error && <div className="alert alert-error">{m.error.message} {(m.error as ApiError).code === 'invalid_token' && <Link to="/forgot-password">{t('اطلب رابطاً جديداً')}</Link>}</div>}
            <Button type="submit" size="lg" block loading={m.isPending} disabled={mismatch}>{t('حفظ كلمة المرور')}</Button>
          </form>
        )}
      </div>
    </div>
  );
}
