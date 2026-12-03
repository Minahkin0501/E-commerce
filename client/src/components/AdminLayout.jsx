import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api';
import { useSignOut } from './SignOut.jsx';

export default function AdminLayout() {
  const { profile } = useAuth();
  const [askSignOut, signOutDialog] = useSignOut();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [waiting, setWaiting] = useState(0);
  const [unread, setUnread] = useState(0);

  // keep the "payments waiting" badge and the bell fresh: on events, and every 30 seconds
  useEffect(() => {
    let alive = true;
    const load = () => {
      api.get('/admin/stats').then((s) => alive && setWaiting(s.counts?.awaiting_verification || 0)).catch(() => {});
      api.get('/notifications').then((d) => alive && setUnread(d.unread)).catch(() => {});
    };
    load();
    const t = setInterval(load, 30000);
    window.addEventListener('admin:changed', load);
    return () => {
      alive = false;
      clearInterval(t);
      window.removeEventListener('admin:changed', load);
    };
  }, []);

  // show the number of waiting payments in the browser tab, so the admin notices from another tab
  useEffect(() => {
    document.title = `${waiting > 0 ? `(${waiting}) ` : ''}Admin · Minahkin's Closet`;
    return () => {
      document.title = "Minahkin's Closet";
    };
  }, [waiting]);

  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="adm">
      {signOutDialog}
      {open && <div className="adm-scrim" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside className={`side${open ? ' open' : ''}`} id="admin-nav">
        <Link className="logo" to="/admin">
          Minahkin's Closet{' '}
          <span style={{ fontFamily: 'Inter, sans-serif', fontWeight: 500, color: '#9FD8C8', fontSize: 13 }}>Admin</span>
        </Link>
        <NavLink to="/admin" end>Dashboard</NavLink>
        <NavLink to="/admin/orders">
          Orders {waiting > 0 && <span className="cnt" aria-label={`${waiting} payments waiting`}>{waiting}</span>}
        </NavLink>
        <NavLink to="/admin/products">Products</NavLink>
        <NavLink to="/admin/settings">Payment account</NavLink>
        <div className="sep" />
        <Link to="/">View store</Link>
        <a href="#signout" onClick={(e) => { e.preventDefault(); askSignOut(); }}>Sign out</a>
      </aside>
      <div className="amain">
        <div className="ahead">
          <button type="button" className="adm-burger" aria-label="Open menu" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            {waiting > 0 && <span className="dot">{waiting}</span>}
          </button>
          <div className="row" style={{ marginLeft: 'auto' }}>
            <Link className="ibtn" to="/admin/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} style={{ background: '#fff', border: '1px solid #EBE3D8' }}>
              <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6" />
                <path d="M10 19a2 2 0 0 0 4 0" />
              </svg>
              {unread > 0 && <span className="dot">{unread}</span>}
            </Link>
            <span className="muted small hide-m">{profile?.email}</span>
            <span className="avatar">{(profile?.name || profile?.email || 'A')[0].toUpperCase()}</span>
          </div>
        </div>
        <div key={pathname} className="page-enter" style={{ display: 'contents' }}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
