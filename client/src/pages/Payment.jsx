import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { WhatsAppIcon, whatsappLink } from '../components/WhatsApp.jsx';
import { ErrorMsg, Loading, StatusBadge, Steps, Spinner } from '../components/ui.jsx';
import { money, deliveryLabel, lineKey, optionText } from '../utils';

const HOLD_HOURS = Number(import.meta.env.VITE_ORDER_EXPIRY_HOURS) || 24;

/** "Pay within 23 hours 41 minutes" countdown, matching the server's unpaid-order expiry. */
function HoldTimer({ createdAt }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const left = new Date(createdAt).getTime() + HOLD_HOURS * 3600e3 - now;
  if (left <= 0) return <span>This order is about to be released, so pay now or place it again.</span>;
  const h = Math.floor(left / 3600e3);
  const m = Math.floor((left % 3600e3) / 60e3);
  return (
    <span>
      Pay within <strong>{h > 0 ? `${h} hour${h === 1 ? '' : 's'} ` : ''}{m} minute{m === 1 ? '' : 's'}</strong>, or the order is cancelled and the items go back on sale.
    </span>
  );
}

export default function Payment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ senderName: '', reference: '' });
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api.get(`/orders/${id}`), api.get('/settings/payment')])
      .then(([o, a]) => {
        setOrder(o);
        setAccount(a);
        setForm((f) => ({ ...f, senderName: o.shipping?.name || '' }));
      })
      .catch((e) => setError(e.message));
  }, [id]);

  if (error && !order) return <div style={{ paddingTop: 32 }}><ErrorMsg error={error} /></div>;
  if (!order || !account) return <Loading />;
  // already submitted / verified: show the status page instead
  if (order.status !== 'pending_payment') return <Navigate to={`/orders/${order._id}`} replace />;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(account.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard may be blocked; the number is still visible */
    }
  };

  const iHavePaid = async () => {
    setError('');
    setBusy(true);
    try {
      await api.post(`/orders/${id}/paid`, form);
      window.dispatchEvent(new Event('notifications:changed'));
      navigate(`/orders/${id}`, { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const notSet = !account.accountNumber;

  return (
    <>
      <div className="title"><Steps current={3} /></div>
      <div className="row between" style={{ marginBottom: 24 }}>
        <h1>Complete your payment</h1>
        <StatusBadge status={order.status} />
      </div>

      <div className="cols">
        <div className="l stack" style={{ gap: 24 }}>
          <div className="hold">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0F5D4B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', marginTop: 1 }}>
              <circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" />
            </svg>
            <div>
              <div className="bold">Order {order.orderNumber} placed. We're holding your items.</div>
              <div className="small" style={{ marginTop: 2 }}>
                Transfer exactly <strong>{money(order.total)}</strong>. <HoldTimer createdAt={order.createdAt} />
              </div>
            </div>
          </div>

          {!(order.deliveryFee > 0) && (
            <div className="delivery-note" role="note">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" />
              </svg>
              <div>
                <div className="bold">Delivery fee is not included</div>
                <div className="small">Delivery rates vary with your location. Our dispatch team will contact you with the actual delivery price. The amount below covers your items only.</div>
                <a className="wa-link" href={whatsappLink(`Hello, I'd like to know the delivery price for my order ${order.orderNumber}.`)} target="_blank" rel="noreferrer">
                  <WhatsAppIcon size={18} /> Ask dispatch on WhatsApp
                </a>
              </div>
            </div>
          )}

          <section className="card stack" aria-labelledby="ad">
            <div className="row between"><h3 id="ad">Pay to this account</h3><span className="muted small">Bank transfer</span></div>
            {notSet ? (
              <p className="muted">The store hasn't added its bank details yet. Please contact us to complete your payment.</p>
            ) : (
              <dl>
                <div className="kv"><dt>Bank</dt><dd>{account.bankName}</dd></div>
                <div className="kv"><dt>Account name</dt><dd>{account.accountName}</dd></div>
                <div className="kv">
                  <dt>Account number</dt>
                  <dd className="row" style={{ justifyContent: 'flex-end', fontSize: 20, letterSpacing: '.04em' }}>
                    {account.accountNumber}
                    <button type="button" className="btn btn-outline btn-sm" style={{ letterSpacing: 0 }} onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button>
                  </dd>
                </div>
                <div className="kv"><dt>Amount to pay</dt><dd style={{ fontSize: 20 }}>{money(order.total)}</dd></div>
                <div className="kv"><dt>Transfer reference</dt><dd>{order.orderNumber}</dd></div>
              </dl>
            )}
            <p className="muted small">{account.instructions || 'Use the order number as the transfer reference so we can match your payment quickly.'}</p>
          </section>

          <section className="card stack" aria-labelledby="af">
            <h3 id="af">After you've paid</h3>
            <div className="fields">
              <div className="field"><label htmlFor="sn">Name on the sending account</label><input className="input" id="sn" value={form.senderName} onChange={(e) => setForm({ ...form, senderName: e.target.value })} /></div>
              <div className="field"><label htmlFor="tr">Transaction reference (optional)</label><input className="input" id="tr" placeholder="From your bank receipt" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></div>
            </div>
            <ErrorMsg error={error} />
            <button className="btn btn-primary btn-lg btn-block" disabled={busy} onClick={iHavePaid}>{busy && <Spinner />}{busy ? 'Submitting…' : 'I have paid'}</button>
            <p className="muted small">We'll check your payment manually. You'll get a notification as soon as it's confirmed or if we couldn't find it. Only tap this after you've sent the money.</p>
            <p className="muted small">
              Changed your mind? <Link to={`/orders/${id}`} style={{ textDecoration: 'underline' }}>Cancel this order</Link>. Unpaid orders are also cancelled automatically after a while so the items go back on sale.
            </p>
          </section>
        </div>

        <aside className="r card sum stack" style={{ gap: 6 }}>
          <h3 style={{ marginBottom: 8 }}>Order {order.orderNumber}</h3>
          {order.items.map((it) => (
            <div className="ln" key={lineKey(it)}><span>{it.name} <span className="muted">× {it.qty}</span>{optionText(it) && <span className="muted small" style={{ display: 'block' }}>{optionText(it)}</span>}</span><span>{money(it.price * it.qty)}</span></div>
          ))}
          <div className="ln" style={{ borderTop: '1px solid #E3E1DA', marginTop: 8, paddingTop: 12 }}><span className="muted">Delivery</span><span>{deliveryLabel(order.deliveryFee)}</span></div>
          <div className="ln tot"><span>Total</span><span>{money(order.total)}</span></div>
          <div className="muted small" style={{ marginTop: 12 }}>
            <strong style={{ color: '#17181C' }}>Deliver to</strong><br />
            {order.shipping.name}<br />{order.shipping.address}, {order.shipping.city}, {order.shipping.state}
          </div>
        </aside>
      </div>
    </>
  );
}
