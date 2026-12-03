import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Spinner } from './ui.jsx';

/** Returns [askSignOut, dialog]. Call askSignOut() from any button and render {dialog} once. */
export function useSignOut() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && !busy && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy]);

  const confirm = async () => {
    setBusy(true);
    try {
      await logout();
      setOpen(false);
      navigate('/');
    } finally {
      setBusy(false);
    }
  };

  const dialog = open && (
    <div className="modal-scrim" onClick={() => !busy && setOpen(false)}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="so-t" aria-describedby="so-d" onClick={(e) => e.stopPropagation()}>
        <h3 id="so-t">Sign out?</h3>
        <p id="so-d" className="muted">Are you sure you want to sign out of your account?</p>
        <div className="row" style={{ justifyContent: 'flex-end', marginTop: 20 }}>
          <button type="button" className="btn btn-outline" autoFocus disabled={busy} onClick={() => setOpen(false)}>Stay signed in</button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={confirm}>{busy && <Spinner />}Sign out</button>
        </div>
      </div>
    </div>
  );

  return [() => setOpen(true), dialog];
}
