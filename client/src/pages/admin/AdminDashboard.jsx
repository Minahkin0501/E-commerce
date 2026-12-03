import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { ErrorMsg, Loading, StatusBadge } from '../../components/ui.jsx';
import { fmtDateTime, money } from '../../utils';

export default function AdminDashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/stats').then(setS).catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorMsg error={error} />;
  if (!s) return <Loading />;
  const c = s.counts;

  return (
    <>
      <div className="ahead"><div><h1 style={{ fontSize: 28 }}>Dashboard</h1><p className="muted">An overview of your store.</p></div></div>

      <div className="stats">
        <Link className="card stat hot stack" to="/admin/orders" style={{ gap: 4 }}>
          <span style={{ color: '#4D2F00' }}>Awaiting verification</span>
          <span className="v">{c.awaiting_verification || 0}</span>
          <span className="small bold" style={{ color: '#4D2F00' }}>Needs your attention →</span>
        </Link>
        <div className="card stat stack" style={{ gap: 4 }}><span className="muted">Pending payment</span><span className="v">{c.pending_payment || 0}</span><span className="muted small">Customers haven't paid yet</span></div>
        <div className="card stat stack" style={{ gap: 4 }}><span className="muted">Paid orders</span><span className="v">{c.paid || 0}</span><span className="muted small">Confirmed by you</span></div>
        <div className="card stat stack" style={{ gap: 4 }}><span className="muted">Revenue (confirmed)</span><span className="v">{money(s.revenue)}</span><span className="muted small">Paid orders only</span></div>
      </div>

      <section className="card flush" aria-labelledby="av">
        <div className="row between" style={{ padding: '20px 24px 8px' }}>
          <h3 id="av">Payments to verify</h3>
          <Link className="bold small" to="/admin/orders" style={{ color: '#0E6B58' }}>All orders</Link>
        </div>
        {s.queue.length === 0 ? (
          <p className="muted" style={{ padding: '8px 24px 24px' }}>Nothing waiting. New payments will show up here.</p>
        ) : (
          <div className="scroll">
            <table className="tbl rt">
              <thead><tr><th>Order</th><th>Customer</th><th>Submitted</th><th>Amount</th><th>Sender name</th><th><span className="sr">Action</span></th></tr></thead>
              <tbody>
                {s.queue.map((o) => (
                  <tr key={o._id}>
                    <td className="bold" data-label="Order">{o.orderNumber}</td>
                    <td data-label="Customer">{o.user?.name || o.user?.email}</td>
                    <td data-label="Submitted">{fmtDateTime(o.payment?.submittedAt)}</td>
                    <td data-label="Amount">{money(o.total)}</td>
                    <td data-label="Sender">{o.payment?.senderName || '—'}</td>
                    <td className="act" style={{ textAlign: 'right' }}><Link className="btn btn-primary btn-sm" to={`/admin/orders/${o._id}`}>Review</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="cols">
        <section className="l card flush" aria-labelledby="ro">
          <div style={{ padding: '20px 24px 8px' }}><h3 id="ro">Recent orders</h3></div>
          <div className="scroll">
            <table className="tbl rt">
              <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {s.recent.map((o) => (
                  <tr key={o._id}>
                    <td className="bold" data-label="Order"><Link to={`/admin/orders/${o._id}`}>{o.orderNumber}</Link></td>
                    <td data-label="Customer">{o.user?.name || o.user?.email}</td>
                    <td data-label="Total">{money(o.total)}</td>
                    <td data-label="Status"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
                {s.recent.length === 0 && <tr><td colSpan={4} className="muted">No orders yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="r card stack" style={{ gap: 8 }} aria-labelledby="ls">
          <h3 id="ls">Low stock</h3>
          {s.lowStock.length === 0 && <p className="muted">All products are well stocked.</p>}
          {s.lowStock.map((p) => (
            <div className="kv" key={p._id}><dt>{p.name}</dt><dd>{p.stock === 0 ? 'Sold out' : `${p.stock} left`}</dd></div>
          ))}
          <Link className="btn btn-outline btn-sm" to="/admin/products" style={{ alignSelf: 'flex-start', marginTop: 8 }}>Manage products</Link>
        </section>
      </div>
    </>
  );
}
