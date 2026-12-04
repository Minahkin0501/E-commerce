import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { ErrorMsg, Loading, ProductImage, StatusBadge, Spinner } from '../components/ui.jsx';
import { STATUS, fmtDate, fmtDateTime, money, deliveryLabel, lineKey, optionText } from '../utils';

const LEGEND = {
  pending_payment: 'Waiting for you to pay and tap "I have paid".',
  awaiting_verification: "We're checking that the money arrived.",
  paid: "Payment confirmed. We're preparing your order.",
  failed: "We couldn't confirm the payment. Contact us or order again.",
  cancelled: 'The order was cancelled and the items were released.',
};

function Banner({ order }) {
  switch (order.status) {
    case 'pending_payment':
      return (
        <div className="callout warn">
          <strong>Waiting for your payment.</strong> Transfer {money(order.total)} and then tap "I have paid".{' '}
          <Link className="bold" style={{ textDecoration: 'underline' }} to={`/pay/${order._id}`}>Go to payment</Link>
        </div>
      );
    case 'awaiting_verification':
      return (
        <div className="callout info">
          <strong>We're verifying your payment.</strong> You said you've paid. An admin is checking the bank account now. You'll get a notification when it's confirmed.
        </div>
      );
    case 'paid':
      return <div className="callout"><strong>Payment confirmed.</strong> Thank you! We're preparing your order for delivery.</div>;
    case 'cancelled':
      return (
        <div className="callout">
          <strong>This order was cancelled.</strong>{' '}
          {order.cancelReason === 'expired' ? "It wasn't paid in time, so the items were released." : 'You cancelled it, so the items were released.'}{' '}
          <Link className="bold" style={{ textDecoration: 'underline' }} to="/shop">Continue shopping</Link>
        </div>
      );
    default:
      return (
        <div className="callout err">
          <strong>We couldn't verify your payment.</strong> {order.payment?.adminNote || "We couldn't find a matching transfer."} Please contact us or place the order again.
        </div>
      );
  }
}

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    api.get(`/orders/${id}`).then(setOrder).catch((e) => setError(e.message));
  }, [id]);

  const cancel = async () => {
    setBusy(true);
    setActionError('');
    try {
      setOrder(await api.post(`/orders/${id}/cancel`));
      window.dispatchEvent(new Event('notifications:changed'));
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  if (error) return <div style={{ paddingTop: 32 }}><ErrorMsg error={error} /></div>;
  if (!order) return <Loading />;

  const cancelled = order.status === 'cancelled';
  const submitted = order.status !== 'pending_payment' && !cancelled;
  const decided = order.status === 'paid' || order.status === 'failed';

  return (
    <>
      <div className="crumbs"><Link to="/orders">My orders</Link> / {order.orderNumber}</div>
      <div className="title row between">
        <div>
          <h1>Order {order.orderNumber}</h1>
          <p className="muted">Placed {fmtDate(order.createdAt)} · {order.items.reduce((n, i) => n + i.qty, 0)} items · {money(order.total)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="cols">
        <div className="l stack" style={{ gap: 24 }}>
          <Banner order={order} />

          {order.status === 'pending_payment' && (
            <div className="row">
              {confirming ? (
                <>
                  <span className="bold">Cancel this order?</span>
                  <button className="btn btn-danger btn-sm" disabled={busy} onClick={cancel}>{busy && <Spinner />}{busy ? 'Cancelling…' : 'Yes, cancel it'}</button>
                  <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => setConfirming(false)}>Keep my order</button>
                </>
              ) : (
                <button className="btn btn-outline btn-sm" onClick={() => setConfirming(true)}>Cancel order</button>
              )}
              <ErrorMsg error={actionError} />
            </div>
          )}

          <section className="card stack" aria-labelledby="pr">
            <h3 id="pr">Progress</h3>
            {cancelled ? (
              <ol className="tl">
                <li><span className="pt" /><div><div className="bold">Order placed</div><div className="muted small">{fmtDateTime(order.createdAt)}</div></div></li>
                <li><span className="pt off" /><div><div className="bold">Order cancelled</div><div className="muted small">{fmtDateTime(order.cancelledAt)} · {order.cancelReason === 'expired' ? 'not paid in time' : 'cancelled by you'}</div></div></li>
              </ol>
            ) : (
            <ol className="tl">
              <li><span className="pt" /><div><div className="bold">Order placed</div><div className="muted small">{fmtDateTime(order.createdAt)}</div></div></li>
              <li>
                <span className={`pt ${submitted ? '' : 'now'}`} />
                <div>
                  <div className="bold">{submitted ? 'Payment submitted by you' : 'Waiting for your payment'}</div>
                  <div className="muted small">{submitted ? `${fmtDateTime(order.payment?.submittedAt)} · "I have paid"` : 'Transfer the money, then tap "I have paid"'}</div>
                </div>
              </li>
              <li>
                <span className={`pt ${decided ? '' : submitted ? 'now' : 'off'}`} />
                <div>
                  <div className="bold" style={!submitted ? { color: '#5B5F69' } : undefined}>Admin verifies payment</div>
                  <div className="muted small">{decided ? fmtDateTime(order.payment?.verifiedAt) : submitted ? 'In progress' : 'Starts after you pay'}</div>
                </div>
              </li>
              <li>
                <span className={`pt ${decided ? '' : 'off'}`} />
                <div>
                  <div className="bold" style={!decided ? { color: '#5B5F69' } : undefined}>
                    {order.status === 'paid' ? 'Payment confirmed' : order.status === 'failed' ? 'Payment failed' : 'Payment confirmed or failed'}
                  </div>
                  <div className="muted small">{decided ? '' : "You'll be notified either way"}</div>
                </div>
              </li>
            </ol>
            )}
          </section>

          <section className="card" style={{ padding: '8px 24px' }} aria-label="Items">
            {order.items.map((it) => (
              <div className="item" key={lineKey(it)}>
                <ProductImage name={it.name} image={it.image} className="thumb" style={{ aspectRatio: '1/1', width: 64, height: 64, fontSize: 11 }} />
                <div className="grow"><div className="bold">{it.name}</div>{optionText(it) && <div className="small">{optionText(it)}</div>}<div className="muted small">Qty {it.qty} · {money(it.price)} each</div></div>
                <div className="bold">{money(it.price * it.qty)}</div>
              </div>
            ))}
          </section>
        </div>

        <aside className="r stack" style={{ gap: 24 }}>
          <section className="card sum stack" style={{ gap: 6 }}>
            <h3 style={{ marginBottom: 8 }}>Payment</h3>
            <div className="ln"><span className="muted">Subtotal</span><span>{money(order.subtotal)}</span></div>
            <div className="ln"><span className="muted">Delivery</span><span>{deliveryLabel(order.deliveryFee)}</span></div>
            <div className="ln tot"><span>Total</span><span>{money(order.total)}</span></div>
            <div className="muted small" style={{ marginTop: 8 }}>Bank transfer · Reference {order.orderNumber}</div>
          </section>
          <section className="card stack" style={{ gap: 6 }}>
            <h3>Deliver to</h3>
            <p className="muted">{order.shipping.name}<br />{order.shipping.address}<br />{order.shipping.city}, {order.shipping.state}<br />{order.shipping.phone}</p>
          </section>
          <section className="card stack" style={{ gap: 10 }}>
            <h3>What each status means</h3>
            {Object.keys(STATUS).map((k) => (
              <div key={k}><StatusBadge status={k} /><p className="muted small" style={{ marginTop: 4 }}>{LEGEND[k]}</p></div>
            ))}
          </section>
        </aside>
      </div>
    </>
  );
}
