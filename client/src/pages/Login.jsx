import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { friendlyAuthError, useAuth } from '../context/AuthContext.jsx';
import { api } from '../api';
import { sendVerification } from '../verifyEmail';
import { ErrorMsg, Spinner } from '../components/ui.jsx';

function strength(pw) {
  let n = 0;
  if (pw.length >= 8) n++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) n++;
  if (/\d/.test(pw)) n++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) n++;
  return n;
}
const AGREE = 'Please tick the box to agree to the Terms of Service and Privacy Policy.';
const COLORS = ['#E3DCCF', '#D9534F', '#F2B544', '#7CB89F', '#0F5D4B'];
const WORDS = ['Use at least 8 characters.', 'Weak. Add more characters.', 'Fair. Add a number or a capital.', 'Good. Nearly there.', 'Strong password.'];

export default function Login() {
  const { fbUser, loading, login, register, google, resetPassword } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;

  const [mode, setMode] = useState('in'); // in | up | forgot | verify
  const [reset, setReset] = useState(false);
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  if (!loading && fbUser && mode !== 'verify') return <Navigate to={from || '/shop'} replace />;

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const go = (m) => { setMode(m); setErr(''); setInfo(''); };

  // after signing in, admins land on the dashboard (unless they were sent here from a specific page)
  const done = async () => {
    try {
      const me = await api.get('/auth/me');
      navigate(from || (me.role === 'admin' ? '/admin' : '/shop'), { replace: true });
    } catch {
      navigate(from || '/shop', { replace: true });
    }
  };

  const run = async (fn, after) => {
    setErr('');
    setInfo('');
    setBusy(true);
    try {
      await fn();
      await after();
    } catch (e) {
      setErr(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (mode === 'in') return run(() => login(f.email.trim(), f.password), done);
    if (!f.name.trim()) return setErr('Please enter your name.');
    if (!agreed) return setErr(AGREE);
    if (f.password.length < 8) return setErr('Password must be at least 8 characters.');
    return run(() => register(f.name.trim(), f.email.trim(), f.password), async () => { setReset(false); setMode('verify'); });
  };

  const sendReset = async (e) => {
    e.preventDefault();
    if (!f.email.trim()) return setErr('Enter your email address.');
    setErr('');
    try {
      await resetPassword(f.email.trim());
      setReset(true);
      setMode('verify');
    } catch (x) {
      setErr(friendlyAuthError(x));
    }
  };

  const resend = async () => {
    try {
      await sendVerification(fbUser);
      setInfo('Verification email sent. Check your inbox.');
    } catch {
      setErr('Could not send the email right now. Please wait a minute and try again.');
    }
  };

  const verified = async () => {
    setErr('');
    try {
      await fbUser.reload();
      await fbUser.getIdToken(true);
      if (fbUser.emailVerified) await done();
      else setErr("We can't see the verification yet. Click the link in the email first.");
    } catch {
      setErr('Something went wrong. Please try again.');
    }
  };

  const up = mode === 'up';
  const score = strength(f.password);

  return (
    <div className="auth page-enter">
      <section className="auth-art">
        <div className="a1" /><div className="a2" /><div className="a3" /><div className="ring" />
        <Link className="logo in" to="/" style={{ color: '#fff' }}>Minahkin's Closet</Link>
        <div className="in" style={{ maxWidth: 470 }}>
          <h1 className="display" style={{ fontSize: 62, marginBottom: 20 }}>
            {mode === 'verify' ? 'One last step.' : up ? 'Join the closet.' : 'Welcome back.'}
          </h1>
          <p style={{ fontSize: 18, lineHeight: 1.55, color: '#D6EBE3', maxWidth: 400, marginBottom: 28 }}>
            {up ? 'Create an account to order in a few taps and follow every payment.' : 'Sign in to see your orders and your payment updates.'}
          </p>
          <ul>
            <li><i>✓</i>Follow every order, from payment to delivery</li>
            <li><i>✓</i>Get a notification the moment we confirm your payment</li>
            <li><i>✓</i>Checkout faster with saved details</li>
          </ul>
        </div>
      </section>

      <section className="auth-form">
        <div style={{ width: '100%', maxWidth: 440 }}>
          {(mode === 'in' || up) && (
            <form onSubmit={submit} className="stack" style={{ gap: 16 }} noValidate>
              <Link className="logo auth-brand" to="/">Minahkin's Closet</Link>
              <div className="seg" role="tablist" aria-label="Account">
                <button type="button" role="tab" aria-selected={!up} className={!up ? 'on' : ''} onClick={() => go('in')}>Sign in</button>
                <button type="button" role="tab" aria-selected={up} className={up ? 'on' : ''} onClick={() => go('up')}>Create account</button>
              </div>
              <div>
                <h2 style={{ fontSize: 36 }}>{up ? 'Create your account' : 'Sign in'}</h2>
                <p className="muted" style={{ marginTop: 4 }}>{up ? 'It takes less than a minute.' : 'Good to see you again.'}</p>
              </div>
              <button type="button" className="btn btn-outline btn-lg btn-block" disabled={busy} onClick={() => (up && !agreed ? setErr(AGREE) : run(google, done))}>
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z" />
                  <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.2 1.100-3.800 1.100-2.900 0-5.400-2-6.300-4.600H2.100v2.800A11 11 0 0 0 12 23z" />
                  <path fill="#FBBC05" d="M5.700 14.100a6.600 6.600 0 0 1 0-4.200V7.100H2.100a11 11 0 0 0 0 9.800l3.600-2.800z" />
                  <path fill="#EA4335" d="M12 5.400c1.600 0 3.100.6 4.200 1.700l3.100-3.100A11 11 0 0 0 2.100 7.100l3.600 2.800C6.600 7.300 9.100 5.400 12 5.400z" />
                </svg>
                {busy ? <Spinner /> : null}Continue with Google
              </button>
              <div className="row muted small" style={{ flexWrap: 'nowrap' }}>
                <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />or with email<span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
              </div>
              {up && <div className="field"><label htmlFor="rn">Full name</label><input className="input" id="rn" autoComplete="name" placeholder="Ada Obi" value={f.name} onChange={set('name')} /></div>}
              <div className="field"><label htmlFor="em">Email</label><input className="input" id="em" type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={set('email')} /></div>
              <div className="field">
                <div className="row between" style={{ flexWrap: 'nowrap' }}>
                  <label htmlFor="pw">Password</label>
                  {!up && <button type="button" className="lnk" style={{ fontSize: 13 }} onClick={() => go('forgot')}>Forgot password?</button>}
                </div>
                <div className="pwbox">
                  <input className="input" id="pw" type={show ? 'text' : 'password'} autoComplete={up ? 'new-password' : 'current-password'} placeholder={up ? 'At least 8 characters' : 'Your password'} value={f.password} onChange={set('password')} />
                  <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
                </div>
                {up && (
                  <>
                    <div className="meter" aria-hidden="true">
                      {[1, 2, 3, 4].map((i) => <span key={i} style={{ background: f.password && i <= score ? COLORS[score] : undefined }} />)}
                    </div>
                    <div className="muted small" role="status">{f.password ? WORDS[score] : WORDS[0]}</div>
                  </>
                )}
              </div>
              {up ? (
                <label className="agree">
                  <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setErr(''); }} />
                  <span>I agree to the <a href="/terms" target="_blank" rel="noreferrer">Terms of Service</a> and <a href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>.</span>
                </label>
              ) : (
                <p className="agree muted"><span>By continuing, you agree to our <a href="/terms" target="_blank" rel="noreferrer">Terms of Service</a> and <a href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>.</span></p>
              )}
              <ErrorMsg error={err} />
              <button className="btn btn-primary btn-lg btn-block" style={{ minHeight: 56 }} disabled={busy}>
                {busy && <Spinner />}{busy ? 'Please wait…' : up ? 'Create account' : 'Sign in'}
              </button>
              <p className="muted" style={{ textAlign: 'center', fontSize: 14 }}>
                {up ? 'Already have an account?' : 'New here?'}{' '}
                <button type="button" className="lnk" onClick={() => go(up ? 'in' : 'up')}>{up ? 'Sign in' : 'Create an account'}</button>
              </p>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={sendReset} className="stack" style={{ gap: 16 }} noValidate>
              <button type="button" className="lnk" style={{ alignSelf: 'flex-start' }} onClick={() => go('in')}>← Back to sign in</button>
              <h2 style={{ fontSize: 36 }}>Reset your password</h2>
              <p className="muted">Enter your email and we'll send you a link to choose a new one.</p>
              <div className="field"><label htmlFor="fe">Email</label><input className="input" id="fe" type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={set('email')} /></div>
              <ErrorMsg error={err} />
              <button className="btn btn-primary btn-lg btn-block" style={{ minHeight: 56 }}>Send reset link</button>
            </form>
          )}

          {mode === 'verify' && (
            <div className="stack" style={{ gap: 16, textAlign: 'center', alignItems: 'center' }}>
              <div style={{ width: 96, height: 96, borderRadius: '50%', background: 'var(--accent-soft)', display: 'grid', placeItems: 'center' }}>
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#0F5D4B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="3" /><path d="M4 8l8 6 8-6" />
                </svg>
              </div>
              <h2 style={{ fontSize: 36 }}>{reset ? 'Check your inbox' : 'Verify your email'}</h2>
              <p className="muted" style={{ lineHeight: 1.55 }}>
                {reset
                  ? 'We sent a password reset link to your email.'
                  : 'We sent a link to your email. Click it to confirm your account, then come back here. You need this before you can place an order.'}
              </p>
              <ErrorMsg error={err} />
              {info && <div className="callout" role="status">{info}</div>}
              {reset ? (
                <button className="btn btn-primary btn-lg btn-block" style={{ minHeight: 56 }} onClick={() => go('in')}>Back to sign in</button>
              ) : (
                <>
                  <button className="btn btn-primary btn-lg btn-block" style={{ minHeight: 56 }} onClick={verified}>I've verified, start shopping</button>
                  <button className="btn btn-outline btn-lg btn-block" onClick={resend}>Resend email</button>
                  <p className="muted small">Can't find it? Check your spam folder.</p>
                </>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
