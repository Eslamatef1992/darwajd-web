import { useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Icon } from '../../components/icons';
import { Button, Modal, Spinner } from '../../components/ui';

const links = [
  { to: '/account', label: 'الملف الشخصي', icon: 'user', end: true },
  { to: '/account/orders', label: 'طلباتي', icon: 'box' },
  { to: '/account/addresses', label: 'العناوين', icon: 'pin' },
  { to: '/account/favourites', label: 'المفضلة', icon: 'heart' },
  { to: '/account/authors', label: 'كتّاب أتابعهم', icon: 'book' },
  { to: '/account/reviews', label: 'تقييماتي', icon: 'star' },
  { to: '/account/password', label: 'كلمة المرور', icon: 'lock' },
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
      <div className="page-title"><h1>أهلاً {customer.name?.split(' ')[0] ?? ''}</h1><p>{customer.email}</p></div>
      <div className="account">
        <nav className="card account-nav" aria-label="حسابي">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={'end' in l}><Icon name={l.icon} size={20} /> {l.label}</NavLink>
          ))}
          <hr className="sep" style={{ border: 0, borderTop: '1px solid var(--paper-100)', margin: '6px 0' }} />
          <a href="#logout" onClick={(e) => { e.preventDefault(); setConfirm(true); }}><Icon name="logout" size={20} /> تسجيل الخروج</a>
        </nav>
        <div><Outlet /></div>
      </div>
      {confirm && (
        <Modal title="تسجيل الخروج" onClose={() => setConfirm(false)} footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>إلغاء</Button><Button variant="danger" onClick={() => { signOut(); navigate('/'); }}>تسجيل الخروج</Button></>}>
          <p>هل تريد تسجيل الخروج من حسابك؟ ستبقى سلتك محفوظة على هذا الجهاز.</p>
        </Modal>
      )}
    </div>
  );
}
