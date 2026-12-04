import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { Empty, ProductImage, Steps } from '../components/ui.jsx';
import { DELIVERY_FEE, money, deliveryLabel, lineKey, optionText } from '../utils';

export default function Cart() {
  const cart = useCart();
  const navigate = useNavigate();

  return (
    <>
      <div className="title"><Steps current={1} /></div>
      <h1 style={{ marginBottom: 24 }}>Your cart</h1>
      {cart.items.length === 0 ? (
        <Empty title="Your cart is empty">
          <Link className="btn btn-primary" style={{ marginTop: 16 }} to="/shop">Start shopping</Link>
        </Empty>
      ) : (
        <div className="cols">
          <div className="l card" style={{ padding: '8px 24px' }}>
            {cart.items.map((it) => (
              <div className="item" key={lineKey(it)}>
                <ProductImage name={it.name} image={it.image} className="thumb" style={{ aspectRatio: '1/1', width: 64, height: 64, fontSize: 11 }} />
                <div className="grow">
                  <Link className="bold" to={`/product/${it.productId}`}>{it.name}</Link>
                  {optionText(it) && <div className="small">{optionText(it)}</div>}
                  <div className="muted small">{money(it.price)} each</div>
                  <button className="small" style={{ color: '#B42318', textDecoration: 'underline', background: 'none', border: 0, padding: 0, cursor: 'pointer' }} onClick={() => cart.remove(lineKey(it))}>Remove</button>
                </div>
                <div className="qty">
                  <button aria-label="Decrease quantity" onClick={() => cart.setQty(lineKey(it), it.qty - 1)}>−</button>
                  <span>{it.qty}</span>
                  <button aria-label="Increase quantity" onClick={() => cart.setQty(lineKey(it), it.qty + 1)}>+</button>
                </div>
                <div className="bold" style={{ minWidth: 80, textAlign: 'right' }}>{money(it.price * it.qty)}</div>
              </div>
            ))}
          </div>
          <aside className="r card sum stack" style={{ gap: 6 }}>
            <h3 style={{ marginBottom: 8 }}>Order summary</h3>
            <div className="ln"><span className="muted">Subtotal ({cart.count} items)</span><span>{money(cart.subtotal)}</span></div>
            <div className="ln"><span className="muted">Delivery</span><span>{deliveryLabel(DELIVERY_FEE)}</span></div>
            <div className="ln tot"><span>Total</span><span>{money(cart.subtotal + DELIVERY_FEE)}</span></div>
            <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 14 }} onClick={() => navigate('/checkout')}>Proceed to checkout</button>
            <Link className="btn btn-outline btn-block" to="/shop">Continue shopping</Link>
          </aside>
        </div>
      )}
    </>
  );
}
