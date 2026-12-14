import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, api } from '../../api/client';
import type { Customer } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { Button, Field, Input, useTitle, useToast } from '../../components/ui';
import { localPhone } from '../../lib/format';
import { t } from '../../i18n';

export function Profile() {
  useTitle(t('الملف الشخصي'));
  const { customer, setCustomer } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(customer?.name ?? '');
  const [phone, setPhone] = useState(localPhone(customer?.phone));
  const m = useMutation({
    mutationFn: () => api<{ customer: Customer }>('/auth/me', { method: 'PUT', body: { name, phone: phone || null } }),
    onSuccess: (r) => { setCustomer(r.customer); toast(t('تم حفظ بياناتك')); },
  });
  const errs = m.error instanceof ApiError ? m.error.fieldErrors() : {};
  return (
    <form className="card card-pad stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }} style={{ maxWidth: 560 }}>
      <h3>{t('الملف الشخصي')}</h3>
      <Field label={t('الاسم')} error={errs.name} htmlFor="p-name"><Input id="p-name" required value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label={t('البريد الإلكتروني')} hint={t('لتغيير البريد تواصل معنا')} htmlFor="p-email"><Input id="p-email" ltr value={customer?.email ?? ''} disabled /></Field>
      <Field label={t('رقم الهاتف')} error={errs.phone} htmlFor="p-phone"><Input id="p-phone" ltr type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="99123456" invalid={!!errs.phone} /></Field>
      {m.error && !Object.keys(errs).length && <div className="alert alert-error">{m.error.message}</div>}
      <div><Button type="submit" loading={m.isPending}>{t('حفظ التغييرات')}</Button></div>
    </form>
  );
}

export function ChangePassword() {
  useTitle(t('كلمة المرور'));
  const toast = useToast();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const m = useMutation({
    mutationFn: () => api('/auth/change-password', { body: { currentPassword: f.currentPassword, newPassword: f.newPassword } }),
    onSuccess: () => { toast(t('تم تغيير كلمة المرور')); setF({ currentPassword: '', newPassword: '', confirm: '' }); },
  });
  const mismatch = f.confirm.length > 0 && f.confirm !== f.newPassword;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="card card-pad stack" onSubmit={(e) => { e.preventDefault(); if (!mismatch) m.mutate(); }} style={{ maxWidth: 560 }}>
      <h3>{t('تغيير كلمة المرور')}</h3>
      <Field label={t('كلمة المرور الحالية')} htmlFor="cp-1"><Input id="cp-1" type="password" required autoComplete="current-password" value={f.currentPassword} onChange={set('currentPassword')} /></Field>
      <Field label={t('كلمة المرور الجديدة')} hint={t('8 أحرف على الأقل')} htmlFor="cp-2"><Input id="cp-2" type="password" required minLength={8} autoComplete="new-password" value={f.newPassword} onChange={set('newPassword')} /></Field>
      <Field label={t('تأكيد كلمة المرور الجديدة')} error={mismatch ? t('كلمتا المرور غير متطابقتين') : undefined} htmlFor="cp-3"><Input id="cp-3" type="password" required value={f.confirm} onChange={set('confirm')} invalid={mismatch} /></Field>
      {m.error && <div className="alert alert-error">{m.error.message === 'Current password is incorrect' ? t('كلمة المرور الحالية غير صحيحة') : m.error.message}</div>}
      <div><Button type="submit" loading={m.isPending} disabled={mismatch}>{t('تغيير كلمة المرور')}</Button></div>
    </form>
  );
}
