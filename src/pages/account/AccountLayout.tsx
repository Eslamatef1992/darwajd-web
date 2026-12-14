import { useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Icon } from '../../components/icons';
import { Button, Modal, Spinner } from '../../components/ui';
import { t } from '../../i18n';

const links = [
  { to: '/account', label: t('الملف الشخصي'), icon: 'user', end: true },
  { to: '/account/orders', label: t('طلباتي'), icon: 'box' },
  { to: '/account/addresses', label: t('العناوين'), icon: 'pin' },
  { to: '/account/favourites', label: t('المفضلة'), icon: 'heart' },
  { to: '/account/authors', label: t('كتّاب أتابعهم'), icon: 'book' },
  { to: '/account/reviews', label: t('تقييماتي'), icon: 'star' },
  { to: '/account/password', label: t('كلمة المرور'), icon: 'lock' },
] as const;

export function AccountLayout() {
  const { customer, loading, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  if (loading) return <Spinner />;
  if (!customer) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return (
    <div className="container page">
      <div className="page-title"><h1>{t('أهلاً')} {customer.name?.split(' ')[0] ?? ''}</h1><p>{customer.email}</p></div>
      <div className="account">
        <nav className="card account-nav" aria-label={t('حسابي')}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={'end' in l}><Icon name={l.icon} size={20} /> {l.label}</NavLink>
          ))}
          <hr className="sep" style={{ border: 0, borderTop: '1px solid var(--paper-100)', margin: '6px 0' }} />
          <a href="#logout" onClick={(e) => { e.preventDefault(); setConfirm(true); }}><Icon name="logout" size={20} /> {t('تسجيل الخروج')}</a>
        </nav>
        <div><Outlet /></div>
      </div>
      {confirm && (
        <Modal title={t('تسجيل الخروج')} onClose={() => setConfirm(false)} footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>{t('إلغاء')}</Button><Button variant="danger" onClick={() => { signOut(); navigate('/'); }}>{t('تسجيل الخروج')}</Button></>}>
          <p>{t('هل تريد تسجيل الخروج من حسابك؟ ستبقى سلتك محفوظة على هذا الجهاز.')}</p>
        </Modal>
      )}
    </div>
  );
}
