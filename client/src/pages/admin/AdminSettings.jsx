import { useEffect, useState } from 'react';
import { api } from '../../api';
import { ErrorMsg, Loading, Spinner } from '../../components/ui.jsx';

export default function AdminSettings() {
  const [f, setF] = useState(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/settings/payment').then(setF).catch((e) => setError(e.message));
  }, []);

  if (!f) return error ? <ErrorMsg error={error} /> : <Loading />;
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setSaved(false); };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      setF(await api.put('/admin/settings/payment', f));
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="ahead"><div><h1 style={{ fontSize: 28 }}>Payment account</h1><p className="muted">These are the details customers see after placing an order.</p></div></div>
      <div className="cols">
        <form className="l card stack" onSubmit={save} aria-labelledby="ps">
          <h3 id="ps">Bank transfer details</h3>
          <div className="field"><label htmlFor="bn">Bank name</label><input className="input" id="bn" required value={f.bankName} onChange={set('bankName')} /></div>
          <div className="field"><label htmlFor="an">Account name</label><input className="input" id="an" required value={f.accountName} onChange={set('accountName')} /></div>
          <div className="field"><label htmlFor="ac">Account number</label><input className="input" id="ac" required value={f.accountNumber} onChange={set('accountNumber')} /></div>
          <div className="field"><label htmlFor="in">Extra instructions (optional)</label><textarea className="textarea" id="in" value={f.instructions} onChange={set('instructions')} placeholder="e.g. Use your order number as the transfer reference." /></div>
          <ErrorMsg error={error} />
          {saved && <div className="callout" role="status">Saved. New orders will show these details.</div>}
          <div className="row"><button className="btn btn-primary" disabled={busy}>{busy && <Spinner />}{busy ? 'Saving…' : 'Save changes'}</button></div>
        </form>
        <aside className="r stack" style={{ gap: 16 }}>
          <h3>What customers see</h3>
          <section className="card stack" style={{ gap: 6 }} aria-label="Preview">
            <dl>
              <div className="kv"><dt>Bank</dt><dd>{f.bankName || '—'}</dd></div>
              <div className="kv"><dt>Account name</dt><dd>{f.accountName || '—'}</dd></div>
              <div className="kv"><dt>Account number</dt><dd>{f.accountNumber || '—'}</dd></div>
              <div className="kv"><dt>Amount to pay</dt><dd>Order total</dd></div>
            </dl>
          </section>
          <p className="muted small">Changing these only affects what customers see from now on.</p>
        </aside>
      </div>
    </>
  );
}
