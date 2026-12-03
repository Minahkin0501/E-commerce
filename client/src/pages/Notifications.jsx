import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Empty, ErrorMsg, Loading, StatusBadge, Spinner } from '../components/ui.jsx';
import { fmtDateTime } from '../utils';

const ICON = {
  payment_paid: 'M5 12l5 5L20 7',
  payment_failed: 'M6 6l12 12M18 6L6 18',
  payment_submitted: 'M12 7v5l3 2',
  order_placed: 'M6 8h12l-1 11H7L6 8zM9 8a3 3 0 0 1 6 0',
  order_cancelled: 'M6 6l12 12M18 6L6 18',
  admin_payment_submitted: 'M12 7v5l3 2',
};
const CLS = { paid: 'b-paid', failed: 'b-failed', awaiting_verification: 'b-await', pending_payment: 'b-pending', cancelled: 'b-draft' };

export default function Notifications() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/notifications').then(setData).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const changed = () => {
    window.dispatchEvent(new Event('notifications:changed'));
    window.dispatchEvent(new Event('admin:changed'));
  };

  const [marking, setMarking] = useState(false);
  const markAll = async () => {
    setMarking(true);
    try {
      await api.patch('/notifications/read-all');
      await load();
      changed();
    } finally {
      setMarking(false);
    }
  };

  const open = async (n) => {
    if (!n.read) {
      api.patch(`/notifications/${n._id}/read`).then(changed).catch(() => {});
    }
    if (n.order) navigate(n.type.startsWith('admin_') ? `/admin/orders/${n.order}` : `/orders/${n.order}`);
  };

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <div className="title row between">
        <div>
          <h1>Notifications</h1>
          <p className="muted" style={{ marginTop: 6 }}>Updates about your orders and payments.</p>
        </div>
        {data?.unread > 0 && <button className="btn btn-outline btn-sm" disabled={marking} onClick={markAll}>{marking && <Spinner />}Mark all as read</button>}
      </div>
      <ErrorMsg error={error} />
      {!data && !error && <Loading />}
      {data && data.items.length === 0 && <Empty title="No notifications yet">You'll see order and payment updates here.</Empty>}
      {data && data.items.length > 0 && (
        <div className="card flush">
          {data.items.map((n) => (
            <button key={n._id} className={`note ${n.read ? '' : 'unread'}`} onClick={() => open(n)} style={{ width: '100%', textAlign: 'left', background: n.read ? 'none' : undefined, border: 0, borderBottom: '1px solid #EBE3D8', font: 'inherit', color: 'inherit', cursor: 'pointer' }}>
              <span className={`nic ${CLS[n.status] || 'b-draft'}`} aria-hidden="true">
                <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[n.type] || ICON.order_placed} /></svg>
              </span>
              <div className="grow">
                <div className="bold">{n.title}</div>
                <div className="muted">{n.body}</div>
                <div className="muted small" style={{ marginTop: 4 }}>{fmtDateTime(n.createdAt)}</div>
              </div>
              <StatusBadge status={n.status} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
