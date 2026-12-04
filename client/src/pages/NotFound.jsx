import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="nf">
      <div className="nf-code" aria-hidden="true">404</div>
      <h1>Page not found</h1>
      <p className="muted">The page you're looking for has moved or never existed.</p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <Link className="btn btn-primary btn-lg" to="/">Back to home</Link>
        <Link className="btn btn-outline btn-lg" to="/shop">Browse the shop</Link>
      </div>
    </div>
  );
}
