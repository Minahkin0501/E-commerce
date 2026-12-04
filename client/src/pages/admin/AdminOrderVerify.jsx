import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api';
import { ErrorMsg, Loading, ProductImage, StatusBadge, Spinner } from '../../components/ui.jsx';
import { fmtDateTime, money, deliveryLabel, lineKey, optionText } from '../../utils';

export default function AdminOrderVerify() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'paid' | 'failed' | null

  useEffect(() => {
    api.get(`/orders/${id}`).then(setOrder).catch((e) => setError(e.message));
  }, [id]);

  if (error && !order) return <ErrorMsg error={error} />;
  if (!order) return <Loading />;

  const canDecide = order.status === 'awaiting_verification';

  const decide = async (result) => {
    setBusy(true);
    setError('');
    try {
      await api.patch(`/admin/orders/${id}/verify`, { result, note });
      window.dispatchEvent(new Event('admin:changed'));
      navigate('/admin/orders');
    } catch (e) {
      setError(e.message);
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="ahead">
        <div>
          <div className="muted small"><Link to="/admin/orders" style={{ textDecoration: 'underline' }}>Orders</Link> / {order.orderNumber}</div>
          <h1 style={{ fontSize: 28 }}>Order {order.orderNumber}</h1>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="cols">
        <div className="l stack" style={{ gap: 24 }}>
          <section className="card stack" aria-labelledby="pv">
            <h3 id="pv">Payment submitted by customer</h3>
            {order.payment?.submittedAt ? (
              <dl>
                <div className="kv"><dt>Amount expected</dt><dd style={{ fontSize: 20 }}>{money(order.total)}</dd></div>
                <div className="kv"><dt>Sender name given</dt><dd>{order.payment.senderName || '—'}</dd></div>
                <div className="kv"><dt>Transaction reference</dt><dd>{order.payment.reference || '—'}</dd></div>
                <div className="kv"><dt>Transfer reference</dt><dd>{order.orderNumber}</dd></div>
                <div className="kv"><dt>Customer tapped "I have paid"</dt><dd>{fmtDateTime(order.payment.submittedAt)}</dd></div>
                {order.payment.verifiedAt && <div className="kv"><dt>Decision made</dt><dd>{fmtDateTime(order.payment.verifiedAt)}</dd></div>}
              </dl>
            ) : (
              <p className="muted">The customer hasn't said they've paid yet.</p>
            )}
            {canDecide && (
              <div className="callout info small">
                Check your bank statement for a transfer of <strong>{money(order.total)}</strong> matching the details above, then choose a result below.
              </div>
            )}
          </section>

          {canDecide ? (
            <section className="card stack" aria-labelledby="dc">
              <h3 id="dc">Your decision</h3>
              <div className="field">
                <label htmlFor="nt">Note to customer (optional, shown if payment failed)</label>
                <textarea className="textarea" id="nt" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. We couldn't find a transfer matching this amount." />
              </div>
              {confirm ? (
                <div className={`callout ${confirm === 'failed' ? 'err' : ''}`}>
                  <p className="bold">Mark {order.orderNumber} as {confirm === 'paid' ? 'PAID' : 'FAILED'}? The customer will be notified.</p>
                  <div className="row" style={{ marginTop: 12 }}>
                    <button className={`btn ${confirm === 'paid' ? 'btn-primary' : 'btn-danger'}`} disabled={busy} onClick={() => decide(confirm)}>{busy && <Spinner />}{busy ? 'Saving…' : 'Yes, confirm'}</button>
                    <button className="btn btn-outline" disabled={busy} onClick={() => setConfirm(null)}>Go back</button>
                  </div>
                </div>
              ) : (
                <div className="row">
                  <button className="btn btn-primary btn-lg" style={{ flex: '1 1 220px' }} onClick={() => setConfirm('paid')}>Mark as Paid</button>
                  <button className="btn btn-danger btn-lg" style={{ flex: '1 1 220px' }} onClick={() => setConfirm('failed')}>Mark as Failed</button>
                </div>
              )}
              <ErrorMsg error={error} />
              <p className="muted small">The customer is notified automatically either way. A decision can't be changed afterwards.</p>
            </section>
          ) : (
            order.status === 'cancelled' ? (
              <div className="callout">
                This order was <strong>cancelled</strong> ({order.cancelReason === 'expired' ? 'not paid in time' : 'by the customer'}). The items were returned to stock.
              </div>
            ) : (
              order.status !== 'pending_payment' && (
                <div className={`callout ${order.status === 'failed' ? 'err' : ''}`}>
                  This order was marked <strong>{order.status === 'paid' ? 'Paid' : 'Failed'}</strong>.{' '}
                  {order.payment?.adminNote && <>Note sent to customer: "{order.payment.adminNote}"</>}
                </div>
              )
            )
          )}

          <section className="card" style={{ padding: '8px 24px' }} aria-label="Items">
            {order.items.map((it) => (
              <div className="item" key={lineKey(it)}>
                <ProductImage name={it.name} image={it.image} className="thumb" style={{ aspectRatio: '1/1', width: 64, height: 64, fontSize: 11 }} />
                <div className="grow"><div className="bold">{it.name}</div>{optionText(it) && <div className="small bold">{optionText(it)}</div>}<div className="muted small">Qty {it.qty}</div></div>
                <div className="bold">{money(it.price * it.qty)}</div>
              </div>
            ))}
          </section>
        </div>

        <aside className="r stack" style={{ gap: 24 }}>
          <section className="card stack" style={{ gap: 6 }}>
            <h3>Customer</h3>
            <p className="muted">{order.user?.name}<br />{order.user?.email}<br />{order.shipping.phone}</p>
          </section>
          <section className="card stack" style={{ gap: 6 }}>
            <h3>Deliver to</h3>
            <p className="muted">{order.shipping.address}<br />{order.shipping.city}, {order.shipping.state}</p>
            {order.shipping.note && <p className="small"><strong>Note:</strong> {order.shipping.note}</p>}
          </section>
          <section className="card sum stack" style={{ gap: 6 }}>
            <h3 style={{ marginBottom: 8 }}>Totals</h3>
            <div className="ln"><span className="muted">Subtotal</span><span>{money(order.subtotal)}</span></div>
            <div className="ln"><span className="muted">Delivery</span><span>{deliveryLabel(order.deliveryFee)}</span></div>
            <div className="ln tot"><span>Total</span><span>{money(order.total)}</span></div>
          </section>
        </aside>
      </div>
    </>
  );
}
