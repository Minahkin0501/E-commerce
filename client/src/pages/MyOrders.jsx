import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Empty, ErrorMsg, Loading, StatusBadge } from '../components/ui.jsx';
import { STATUS, fmtDate, money } from '../utils';

export default function MyOrders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');

  useEffect(() => {
    api.get('/orders/mine').then((d) => setOrders(d.items)).catch((e) => setError(e.message));
  }, []);

  const shown = orders?.filter((o) => tab === 'all' || o.status === tab) || [];

  return (
    <>
      <div className="title">
        <h1>My orders</h1>
        <p className="muted" style={{ marginTop: 6 }}>Track every order and see whether your payment was confirmed.</p>
      </div>
      <div className="tabs" style={{ marginBottom: 20 }}>
        {[['all', 'All'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, label]) => (
          <button key={k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      <ErrorMsg error={error} />
      {!orders && !error && <Loading />}
      {orders && shown.length === 0 && (
        <Empty title="No orders here yet">
          <Link className="btn btn-primary" style={{ marginTop: 16 }} to="/shop">Start shopping</Link>
        </Empty>
      )}
      {shown.length > 0 && (
        <div className="card flush scroll">
          <table className="tbl rt">
            <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th><span className="sr">Action</span></th></tr></thead>
            <tbody>
              {shown.map((o) => (
                <tr key={o._id}>
                  <td className="bold" data-label="Order">{o.orderNumber}</td>
                  <td data-label="Date">{fmtDate(o.createdAt)}</td>
                  <td data-label="Items">{o.items.reduce((n, i) => n + i.qty, 0)}</td>
                  <td data-label="Total">{money(o.total)}</td>
                  <td data-label="Status"><StatusBadge status={o.status} /></td>
                  <td className="act" style={{ textAlign: 'right' }}>
                    {o.status === 'pending_payment' ? (
                      <Link className="btn btn-sm btn-primary" to={`/pay/${o._id}`}>Pay now</Link>
                    ) : (
                      <Link className="btn btn-sm btn-outline" to={`/orders/${o._id}`}>View</Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
