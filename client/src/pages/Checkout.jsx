import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { sendVerification } from '../verifyEmail';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { ErrorMsg, Steps, Spinner } from '../components/ui.jsx';
import { DELIVERY_FEE, money, deliveryLabel, lineKey, optionText } from '../utils';

export default function Checkout() {
  const { profile, fbUser } = useAuth();
  const cart = useCart();
  const navigate = useNavigate();
  const [f, setF] = useState({
    name: profile?.name || '',
    phone: profile?.phone || '',
    email: profile?.email || '',
    address: '',
    city: '',
    state: '',
    note: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [verified, setVerified] = useState(!!fbUser?.emailVerified);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (cart.items.length === 0) {
    return (
      <div className="title">
        <h1>Your cart is empty</h1>
        <p className="muted" style={{ margin: '8px 0 16px' }}>Add something to your cart before checking out.</p>
        <Link className="btn btn-primary" to="/shop">Go shopping</Link>
      </div>
    );
  }

  const resend = async () => {
    setNotice('');
    try {
      await sendVerification(fbUser);
      setNotice('Verification email sent. Check your inbox (and spam folder).');
    } catch {
      setNotice('Could not send the email right now. Please wait a minute and try again.');
    }
  };

  const recheck = async () => {
    setNotice('');
    await fbUser.reload();
    await fbUser.getIdToken(true); // refresh so the server sees the verified email
    if (fbUser.emailVerified) setVerified(true);
    else setNotice("We can't see the verification yet. Click the link in the email first.");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const order = await api.post('/orders', {
        items: cart.items.map((i) => ({ productId: i.productId, qty: i.qty, size: i.size, color: i.color })),
        shipping: f,
      });
      cart.clear();
      window.dispatchEvent(new Event('notifications:changed'));
      navigate(`/pay/${order._id}`, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="title"><Steps current={2} /></div>
      <h1 style={{ marginBottom: 24 }}>Delivery details</h1>
      {fbUser && !verified && (
        <div className="callout warn" style={{ marginBottom: 24 }}>
          <strong>Please verify your email to place an order.</strong> We sent a link to {fbUser.email}.
          <div className="row" style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={resend}>Resend email</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={recheck}>I've verified it</button>
          </div>
          {notice && <p className="small" style={{ marginTop: 8 }}>{notice}</p>}
        </div>
      )}
      <form className="cols" onSubmit={submit}>
        <div className="l stack" style={{ gap: 24 }}>
          <section className="card stack" aria-labelledby="c1">
            <h3 id="c1">Contact</h3>
            <div className="fields">
              <div className="field"><label htmlFor="n">Full name</label><input className="input" id="n" required value={f.name} onChange={set('name')} autoComplete="name" /></div>
              <div className="field"><label htmlFor="p">Phone</label><input className="input" id="p" type="tel" required value={f.phone} onChange={set('phone')} autoComplete="tel" /></div>
            </div>
            <div className="field"><label htmlFor="e">Email</label><input className="input" id="e" type="email" value={f.email} onChange={set('email')} autoComplete="email" /></div>
          </section>
          <section className="card stack" aria-labelledby="c2">
            <h3 id="c2">Shipping address</h3>
            <div className="field"><label htmlFor="a1">Address</label><input className="input" id="a1" required value={f.address} onChange={set('address')} autoComplete="street-address" /></div>
            <div className="fields">
              <div className="field"><label htmlFor="ci">City</label><input className="input" id="ci" required value={f.city} onChange={set('city')} /></div>
              <div className="field"><label htmlFor="st">State / region</label><input className="input" id="st" required value={f.state} onChange={set('state')} /></div>
            </div>
            <div className="field"><label htmlFor="no">Delivery note (optional)</label><textarea className="textarea" id="no" placeholder="Anything we should know?" value={f.note} onChange={set('note')} /></div>
          </section>
          <section className="card stack" aria-labelledby="c3">
            <h3 id="c3">Payment method</h3>
            <label className="check" style={{ padding: '14px 16px', border: '1.5px solid #0E6B58', borderRadius: 12, background: '#E2F1EC', alignItems: 'flex-start' }}>
              <input type="radio" name="pm" defaultChecked style={{ marginTop: 4 }} />
              <span>
                <span className="bold">Bank transfer</span>
                <br />
                <span className="muted small">After placing the order you'll see our account details. Pay, then tap "I have paid". We verify manually.</span>
              </span>
            </label>
          </section>
        </div>

        <aside className="r card sum stack" style={{ gap: 6 }}>
          <h3 style={{ marginBottom: 8 }}>Order summary</h3>
          {cart.items.map((it) => (
            <div className="ln" key={lineKey(it)}>
              <span>{it.name} <span className="muted">× {it.qty}</span>{optionText(it) && <span className="muted small" style={{ display: 'block' }}>{optionText(it)}</span>}</span>
              <span>{money(it.price * it.qty)}</span>
            </div>
          ))}
          <div className="ln" style={{ borderTop: '1px solid #E3E1DA', marginTop: 8, paddingTop: 12 }}><span className="muted">Subtotal</span><span>{money(cart.subtotal)}</span></div>
          <div className="ln"><span className="muted">Delivery</span><span>{deliveryLabel(DELIVERY_FEE)}</span></div>
          <div className="ln tot"><span>Total</span><span>{money(cart.subtotal + DELIVERY_FEE)}</span></div>
          <ErrorMsg error={error} />
          <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 14 }} disabled={busy}>
            {busy && <Spinner />}{busy ? 'Placing order…' : 'Place order & continue to payment'}
          </button>
          <Link className="btn btn-outline btn-block" to="/cart">Back to cart</Link>
        </aside>
      </form>
    </>
  );
}
