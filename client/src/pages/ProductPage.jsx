import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, imgUrl } from '../api';
import { useCart } from '../context/CartContext.jsx';
import { ErrorMsg, Loading, ProductCard, ProductImage } from '../components/ui.jsx';
import { money, tintFor } from '../utils';

export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const cart = useCart();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);
  const [added, setAdded] = useState(false);
  const [choice, setChoice] = useState({ size: '', color: '' });
  const [missing, setMissing] = useState('');

  useEffect(() => {
    setProduct(null);
    setError('');
    setQty(1);
    setActive(0);
    setChoice({ size: '', color: '' });
    setMissing('');
    api
      .get(`/products/${id}`)
      .then((p) => {
        setProduct(p);
        return api.get(`/products?category=${p.category}&limit=5`);
      })
      .then((d) => setRelated(d.items.filter((x) => x._id !== id).slice(0, 4)))
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div style={{ paddingTop: 32 }}><ErrorMsg error={error} /></div>;
  if (!product) return <Loading />;

  const soldOut = product.stock === 0;
  const images = product.images?.length ? product.images : [null];

  const groups = [
    { key: 'size', label: 'Size', word: 'size', list: product.sizes || [] },
    { key: 'color', label: 'Colour', word: 'colour', list: product.colors || [] },
  ].filter((g) => g.list.length);

  // adds to the cart only once every choice has been made
  const put = () => {
    const need = groups.filter((g) => !choice[g.key]).map((g) => g.word);
    if (need.length) {
      setMissing(`Please choose a ${need.join(' and a ')}.`);
      return false;
    }
    cart.add(product, qty, choice);
    return true;
  };

  const add = () => {
    if (!put()) return;
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <>
      <div className="crumbs"><Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / {product.name}</div>
      <div className="cols" style={{ marginTop: 20, gap: 48 }}>
        <div className="l" style={{ flex: '1 1 440px' }}>
          <div style={{ position: 'relative' }}>
            <ProductImage product={{ ...product, images: [images[active]].filter(Boolean) }} style={{ aspectRatio: '3/4' }} />
            {images.length > 1 && (
              <>
                <button type="button" className="gal-btn l" aria-label="Previous image" onClick={() => setActive((active - 1 + images.length) % images.length)}>‹</button>
                <button type="button" className="gal-btn r" aria-label="Next image" onClick={() => setActive((active + 1) % images.length)}>›</button>
                <span className="gal-count">{active + 1} / {images.length}</span>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="row" style={{ marginTop: 14, gap: 12, flexWrap: 'nowrap', overflowX: 'auto', padding: 3 }}>
              {images.map((src, i) => (
                <button key={src} onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`} style={{ width: 88, flex: 'none', padding: 0, border: 0, background: 'none', outline: i === active ? '2px solid #0E6B58' : 'none', outlineOffset: 2, borderRadius: 16 }}>
                  <img src={imgUrl(src)} alt="" className="ph" style={{ width: 88, objectFit: 'contain', background: '#F3EEE6' }} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="r stack" style={{ flex: '1 1 380px', maxWidth: 520, gap: 20 }}>
          <div className="stack" style={{ gap: 8 }}>
            <span className="tag" style={{ alignSelf: 'flex-start' }}>{product.category}</span>
            <h1>{product.name}</h1>
            <p style={{ fontSize: 26, fontWeight: 700 }}>{money(product.price)}</p>
            <span className={`badge ${soldOut ? 'b-failed' : 'b-paid'}`} style={{ alignSelf: 'flex-start' }}>
              {soldOut ? 'Sold out' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock'}
            </span>
          </div>
          <p className="muted" style={{ whiteSpace: 'pre-line' }}>{product.description || 'No description yet.'}</p>

          {!soldOut && groups.map((g) => (
            <fieldset className="options" key={g.key}>
              <legend className="lbl">{g.label}{choice[g.key] && <span className="muted">: {choice[g.key]}</span>}</legend>
              <div className="chips">
                {g.list.map((v) => (
                  <button type="button" key={v} className={`chip big ${choice[g.key] === v ? 'on' : ''}`} aria-pressed={choice[g.key] === v} onClick={() => { setChoice({ ...choice, [g.key]: v }); setMissing(''); }}>{v}</button>
                ))}
              </div>
            </fieldset>
          ))}
          {missing && <div className="callout err small" role="alert">{missing}</div>}

          {!soldOut && (
            <div className="stack" style={{ gap: 6 }}>
              <span className="lbl">Quantity</span>
              <div className="qty" style={{ alignSelf: 'flex-start' }}>
                <button aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                <span>{qty}</span>
                <button aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(product.stock, q + 1))}>+</button>
              </div>
            </div>
          )}
          <div className="row">
            <button className="btn btn-primary btn-lg" style={{ flex: '1 1 200px' }} disabled={soldOut} onClick={add}>
              {added ? 'Added ✓' : 'Add to cart'}
            </button>
            <button className="btn btn-outline btn-lg" style={{ flex: '1 1 160px' }} disabled={soldOut} onClick={() => { if (put()) navigate('/checkout'); }}>
              Buy now
            </button>
          </div>
          <div className="callout small">
            <strong>Payment:</strong> bank transfer. After you order, you'll get our account details and we'll verify your payment manually.
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="sec" style={{ marginTop: 24 }}>
          <div className="sec-h"><h2>You may also like</h2></div>
          <div className="grid">{related.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </section>
      )}
    </>
  );
}
