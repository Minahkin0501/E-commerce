import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { ErrorMsg, Loading, StatusBadge } from '../../components/ui.jsx';
import { STATUS, fmtDate, money } from '../../utils';

export default function AdminOrders() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      api
        .get(`/admin/orders?status=${status}&q=${encodeURIComponent(q)}`)
        .then(setData)
        .catch((e) => setError(e.message));
    }, 200);
    return () => clearTimeout(t);
  }, [status, q]);

  const counts = data?.counts || {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <div className="ahead"><div><h1 style={{ fontSize: 28 }}>Orders</h1><p className="muted">Verify payments and track every order.</p></div></div>
      <div className="tabs">
        <button className={`tab ${status === '' ? 'on' : ''}`} onClick={() => setStatus('')}>All ({total})</button>
        {Object.entries(STATUS).map(([k, v]) => (
          <button key={k} className={`tab ${status === k ? 'on' : ''}`} onClick={() => setStatus(k)}>{v.label} ({counts[k] || 0})</button>
        ))}
      </div>
      <div style={{ maxWidth: 360 }}>
        <label className="sr" htmlFor="os">Search orders</label>
        <input className="input" id="os" placeholder="Search by order or customer" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <ErrorMsg error={error} />
      {!data && !error && <Loading />}
      {data && (
        <div className="card flush scroll">
          <table className="tbl rt">
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th><span className="sr">Action</span></th></tr></thead>
            <tbody>
              {data.items.map((o) => (
                <tr key={o._id}>
                  <td className="bold" data-label="Order">{o.orderNumber}</td>
                  <td data-label="Customer">{o.user?.name || o.user?.email}</td>
                  <td data-label="Date">{fmtDate(o.createdAt)}</td>
                  <td data-label="Total">{money(o.total)}</td>
                  <td data-label="Status"><StatusBadge status={o.status} /></td>
                  <td className="act" style={{ textAlign: 'right' }}>
                    <Link className={`btn btn-sm ${o.status === 'awaiting_verification' ? 'btn-primary' : 'btn-outline'}`} to={`/admin/orders/${o._id}`}>
                      {o.status === 'awaiting_verification' ? 'Review payment' : 'View'}
                    </Link>
                  </td>
                </tr>
              ))}
              {data.items.length === 0 && <tr><td colSpan={6} className="muted">No orders found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
