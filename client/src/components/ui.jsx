import { Link } from 'react-router-dom';
import { imgUrl } from '../api';
import { STATUS, money, tintFor } from '../utils';

export function StatusBadge({ status }) {
  const s = STATUS[status] || { label: status, cls: 'b-draft' };
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}

/** Product photo, or a tinted placeholder when no image has been uploaded. */
export function ProductImage({ product, name, image, className = '', style }) {
  const src = image ?? product?.images?.[0];
  const label = name ?? product?.name ?? '';
  if (src) {
    return (
      <img
        src={imgUrl(src)}
        alt={label}
        className={`ph ${className}`}
        style={{ objectFit: 'contain', background: '#F3EEE6', width: '100%', ...style }}
      />
    );
  }
  return (
    <div className={`ph ${tintFor(label)} ${className}`} style={style} role="img" aria-label={label}>
      <span style={{ opacity: 0.7 }}>{label ? label.split(' ')[0] : 'Photo'}</span>
    </div>
  );
}

export function ProductCard({ product }) {
  return (
    <Link className="pc" to={`/product/${product._id}`}>
      <div style={{ position: 'relative' }}>
        <ProductImage product={product} />
        {product.stock === 0 ? (
          <span className="tag tg">Sold out</span>
        ) : product.stock > 0 && product.stock <= 3 ? (
          <span className="tag tg">Low stock</span>
        ) : null}
      </div>
      <div className="row between" style={{ marginTop: 14, flexWrap: 'nowrap' }}>
        <span className="nm" style={{ marginTop: 0 }}>{product.name}</span>
        <span className="pr">{money(product.price)}</span>
      </div>
    </Link>
  );
}

/** Small rotating ring. Inherits the text colour, so it works inside any button. */
export const Spinner = ({ size, label }) => (
  <span className="spin" style={size ? { width: size, height: size } : undefined} role={label ? 'status' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} />
);

export const Loading = ({ text = 'Loading…' }) => (
  <div className="loading" role="status">
    <Spinner size={36} />
    <span className="muted">{text}</span>
  </div>
);

export const ErrorMsg = ({ error }) =>
  error ? (
    <div className="callout err" role="alert">
      {error}
    </div>
  ) : null;

export const Empty = ({ title, children }) => (
  <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
    <h3>{title}</h3>
    <div className="muted" style={{ marginTop: 6 }}>
      {children}
    </div>
  </div>
);

export function Steps({ current }) {
  const steps = ['Cart', 'Details', 'Pay', 'Done'];
  return (
    <ol className="steps">
      {steps.map((s, i) => (
        <li key={s} className={`step ${i + 1 < current ? 'done' : ''} ${i + 1 === current ? 'on' : ''}`}>
          <span className="n">{i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}
