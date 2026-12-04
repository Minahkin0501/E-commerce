import { CONTACT } from '../utils';
import { useSignOut } from './SignOut.jsx';
import WhatsAppButton from './WhatsApp.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { api } from '../api';
import { GateLink } from './Gate.jsx';

const CartIcon = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 4h2l2.2 10.4a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.8L19 8H6.2" />
    <circle cx="9" cy="19" r="1.2" />
    <circle cx="17" cy="19" r="1.2" />
  </svg>
);
const BellIcon = () => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6" />
    <path d="M10 19a2 2 0 0 0 4 0" />
  </svg>
);

/** Avatar button that opens a small panel with who is signed in and quick links. */
function AccountMenu({ profile, fbUser, isAdmin, onSignOut }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('touchstart', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('touchstart', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const name = profile?.name || fbUser?.displayName || '';
  const email = profile?.email || fbUser?.email || '';
  const initial = (name || email || 'A')[0].toUpperCase();

  return (
    <div className="acct" ref={ref}>
      <button type="button" className="avatar" aria-haspopup="true" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen(!open)}>
        {initial}
      </button>
      {open && (
        <div className="acct-pop" role="region" aria-label="Your account">
          <div className="acct-head">
            <span className="avatar" aria-hidden="true">{initial}</span>
            <div style={{ minWidth: 0 }}>
              <div className="bold" style={{ overflowWrap: 'anywhere' }}>{name || 'Your account'}</div>
              <div className="muted small" style={{ overflowWrap: 'anywhere' }}>{email}</div>
            </div>
          </div>
          <div className="acct-meta">
            <span className="tag">{isAdmin ? 'Admin' : 'Customer'}</span>
            {profile?.phone && <span className="muted small">{profile.phone}</span>}
          </div>
          <nav className="acct-links" aria-label="Account">
            <Link to="/orders">My orders</Link>
            <Link to="/notifications">Notifications</Link>
            {isAdmin && <Link to="/admin">Admin dashboard</Link>}
            <button type="button" onClick={onSignOut}>Sign out</button>
          </nav>
        </div>
      )}
    </div>
  );
}

function Header() {
  const { fbUser, profile, profileError, isAdmin } = useAuth();
  const [askSignOut, signOutDialog] = useSignOut();
  const { count } = useCart();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const landing = pathname === '/';
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [pathname]);
  const [q, setQ] = useState('');
  const [unread, setUnread] = useState(0);

  // poll for unread notifications while signed in
  useEffect(() => {
    if (!fbUser || landing) {
      setUnread(0);
      return undefined;
    }
    let alive = true;
    const load = () =>
      api
        .get('/notifications')
        .then((d) => alive && setUnread(d.unread))
        .catch(() => {});
    load();
    const t = setInterval(load, 30000);
    window.addEventListener('notifications:changed', load);
    return () => {
      alive = false;
      clearInterval(t);
      window.removeEventListener('notifications:changed', load);
    };
  }, [fbUser, landing]);

  const search = (e) => {
    e.preventDefault();
    navigate(`/shop${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  // The landing page gets a simple marketing header: no search, cart or notifications
  if (landing) {
    return (
      <>
        <div className="announce">New arrivals every week · Pay securely by bank transfer</div>
        <header className="top stick">
          <div className="wrap bar">
            <Link className="logo" to="/">Minahkin's Closet</Link>
            <nav id="land-nav" className={`nav land-nav ${menu ? 'open' : ''}`} aria-label="Main" onClick={() => setMenu(false)}>
              <a href="#about">About</a>
              <GateLink to="/shop">Shop</GateLink>
              <a href="#how">How it works</a>
              <a href="#contact">Contact</a>
              {fbUser ? (
                <Link className="only-m" to={isAdmin ? '/admin' : '/orders'}>{isAdmin ? 'Dashboard' : 'My orders'}</Link>
              ) : (
                <Link className="only-m" to="/login">Sign in</Link>
              )}
            </nav>
            <div className="icons land-icons">
              {fbUser ? (
                <Link className="btn btn-outline btn-sm hide-m" to={isAdmin ? '/admin' : '/orders'}>{isAdmin ? 'Dashboard' : 'My orders'}</Link>
              ) : (
                <Link className="btn btn-outline btn-sm hide-m" to="/login">Sign in</Link>
              )}
              <GateLink className="btn btn-primary btn-sm" to="/shop">Shop now</GateLink>
              <button type="button" className="burger" aria-label="Menu" aria-expanded={menu} aria-controls="land-nav" onClick={() => setMenu(!menu)}>
                <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
                </svg>
              </button>
            </div>
          </div>
        </header>
      </>
    );
  }

  return (
    <>
      <div className="announce">New arrivals every week · Pay securely by bank transfer</div>
      <header className="top">
        <div className="wrap bar">
          <Link className="logo" to="/">Minahkin's Closet</Link>
          <nav className="nav" aria-label="Main">
            {!fbUser && <NavLink to="/" end>Home</NavLink>}
            <NavLink to="/shop">Shop</NavLink>
            {fbUser && <NavLink to="/orders">My orders</NavLink>}
            {isAdmin && <NavLink to="/admin">Admin</NavLink>}
            {fbUser && <button type="button" className="navbtn only-m" onClick={() => askSignOut()}>Sign out</button>}
          </nav>
          <form className="search" onSubmit={search} role="search">
            <label className="sr" htmlFor="q">Search products</label>
            <input className="input" id="q" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>
          <div className="icons">
            {fbUser && (
              <Link className="ibtn" to="/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
                <BellIcon />
                {unread > 0 && <span className="dot">{unread}</span>}
              </Link>
            )}
            <Link className="ibtn" to="/cart" aria-label={`Cart, ${count} items`}>
              <CartIcon />
              {count > 0 && <span className="dot">{count}</span>}
            </Link>
            {fbUser ? (
              <>
                <AccountMenu profile={profile} fbUser={fbUser} isAdmin={isAdmin} onSignOut={askSignOut} />
                <button className="btn btn-outline btn-sm hide-m" onClick={() => askSignOut()}>Sign out</button>
              </>
            ) : (
              <Link className="btn btn-outline btn-sm" to="/login">Sign in</Link>
            )}
          </div>
        </div>
      </header>
      {signOutDialog}
      {fbUser && !profile && profileError && (
        <div className="callout err" role="alert" style={{ borderRadius: 0, textAlign: 'center' }}>
          You're signed in, but we couldn't load your account from the server: <strong>{profileError}</strong>
          {' '}(If this keeps happening, check that the server is running.)
        </div>
      )}
    </>
  );
}

function Footer() {
  return (
    <footer className="foot">
      <div className="wrap fgrid">
        <div className="fcol" style={{ flex: '1.4 1 240px' }}>
          <span className="logo">Minahkin's Closet</span>
          <span>Your style, our passion.</span>
        </div>
        <div className="fcol">
          <strong>Shop</strong>
          <Link to="/shop">All products</Link>
          <Link to="/shop?sort=newest">New arrivals</Link>
        </div>
        <div className="fcol">
          <strong>Help</strong>
          <Link to="/orders">My orders</Link>
          <Link to="/#how">How payment works</Link>
        </div>
        <div className="fcol">
          <strong>Contact</strong>
          <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
          <a href={`tel:${CONTACT.phone}`}>{CONTACT.phone}</a>
          <a href={`https://instagram.com/${CONTACT.instagram}`} target="_blank" rel="noreferrer">@{CONTACT.instagram}</a>
        </div>
      </div>
      <div className="wrap fbot">
        <span>© {new Date().getFullYear()} Minahkin's Closet</span>
        <span className="flinks"><Link to="/terms">Terms of Service</Link><Link to="/privacy">Privacy Policy</Link></span>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  return (
    <>
      <Header />
      <main key={pathname} className="wrap page-enter" style={{ minHeight: '60vh' }}>
        <Outlet />
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
