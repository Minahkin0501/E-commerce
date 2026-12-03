import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { ErrorMsg, Loading, ProductImage, Spinner } from '../../components/ui.jsx';
import { money } from '../../utils';

export default function AdminProducts() {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () =>
    api
      .get(`/admin/products?q=${encodeURIComponent(q)}`)
      .then((d) => setItems(d.items))
      .catch((e) => setError(e.message));

  useEffect(() => {
    const t = setTimeout(load, 250); // debounce typing
    return () => clearTimeout(t);
  }, [q]);

  const remove = async (id) => {
    setDeleting(true);
    try {
      await api.del(`/admin/products/${id}`);
      setConfirmId(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="ahead">
        <div><h1 style={{ fontSize: 28 }}>Products</h1><p className="muted">Add, edit or remove items in your store.</p></div>
        <Link className="btn btn-primary" to="/admin/products/new">+ Add product</Link>
      </div>
      <div style={{ maxWidth: 360 }}>
        <label className="sr" htmlFor="ps">Search products</label>
        <input className="input" id="ps" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <ErrorMsg error={error} />
      {!items && !error && <Loading />}
      {items && (
        <div className="card flush scroll">
          <table className="tbl rt">
            <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {items.map((p) => (
                <tr key={p._id}>
                  <td className="main">
                    <div className="row" style={{ flexWrap: 'nowrap' }}>
                      <ProductImage product={p} className="thumb" style={{ aspectRatio: '1/1', width: 48, height: 48, fontSize: 10 }} />
                      <span className="bold">{p.name}</span>
                    </div>
                  </td>
                  <td data-label="Category">{p.category}</td>
                  <td data-label="Price">{money(p.price)}</td>
                  <td data-label="Stock">{p.stock}</td>
                  <td data-label="Status"><span className={`badge ${p.active ? 'b-paid' : 'b-draft'}`}>{p.active ? 'Active' : 'Draft'}</span></td>
                  <td className="act" style={{ textAlign: 'right' }}>
                    {confirmId === p._id ? (
                      <>
                        <span className="small muted">Delete this product?</span>{' '}
                        <button className="btn btn-danger btn-sm" disabled={deleting} onClick={() => remove(p._id)}>{deleting && <Spinner />}Yes, delete</button>{' '}
                        <button className="btn btn-outline btn-sm" onClick={() => setConfirmId(null)}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <Link className="btn btn-outline btn-sm" to={`/admin/products/${p._id}`}>Edit</Link>{' '}
                        <button className="btn btn-sm" style={{ color: '#B42318', border: '1px solid #E7B3AE', background: '#fff' }} onClick={() => setConfirmId(p._id)}>Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={6} className="muted">No products found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
