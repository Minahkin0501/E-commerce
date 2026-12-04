import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, imgUrl } from '../../api';
import { auth } from '../../firebase';
import { ErrorMsg, Loading, Spinner } from '../../components/ui.jsx';
import PhotoEditor, { autoFit } from '../../components/PhotoEditor.jsx';
import TagInput from '../../components/TagInput.jsx';
import { CATEGORIES } from '../../utils';

const MAX_IMAGES = 8;
const empty = { name: '', description: '', price: '', stock: '', category: '', images: [], sizes: [], colors: [], active: true };

export default function AdminProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [f, setF] = useState(empty);
  const [loading, setLoading] = useState(editing);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!editing) return;
    api
      .get(`/admin/products/${id}`)
      .then((p) => setF({ ...p, price: String(p.price), stock: String(p.stock) }))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, editing]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  // chosen files wait here and are adjusted one at a time
  const [queue, setQueue] = useState([]);
  const [editingImage, setEditingImage] = useState(null); // { src, file } when re-adjusting a saved photo

  const onFiles = (e) => {
    let files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const room = MAX_IMAGES - f.images.length;
    if (files.length > room) {
      setError(`A product can have up to ${MAX_IMAGES} images. Only the first ${Math.max(room, 0)} you chose will be added.`);
      files = files.slice(0, Math.max(room, 0));
    } else setError('');
    // originals may be large: they are resized before uploading
    const tooBig = files.find((x) => x.size > 25 * 1024 * 1024);
    if (tooBig) {
      setError(`"${tooBig.name}" is bigger than 25 MB. Please choose a smaller image.`);
      files = files.filter((x) => x.size <= 25 * 1024 * 1024);
    }
    setQueue(files);
  };

  // one request per photo keeps each request small (hosting limits request size)
  const uploadOne = async (file) => {
    const body = new FormData();
    body.append('images', file);
    const { urls } = await api.post('/admin/upload', body);
    return urls[0];
  };

  const saveQueued = async (ready) => {
    const url = await uploadOne(ready);
    setF((cur) => ({ ...cur, images: [...cur.images, url] }));
    setQueue((q) => q.slice(1));
  };

  const saveAllQueued = async () => {
    const files = queue;
    setQueue([]);
    setUploading(true);
    setError('');
    try {
      for (const file of files) {
        const url = await uploadOne(await autoFit(file));
        setF((cur) => ({ ...cur, images: [...cur.images, url] }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const adjust = async (src) => {
    setError('');
    setUploading(true);
    try {
      const res = await fetch(imgUrl(src), { cache: 'reload' });
      if (!res.ok) throw new Error();
      setEditingImage({ src, file: new File([await res.blob()], 'photo.jpg') });
    } catch {
      setError("Couldn't open that photo for editing. Remove it and upload it again.");
    } finally {
      setUploading(false);
    }
  };

  const saveAdjusted = async (ready) => {
    const url = await uploadOne(ready);
    setF((cur) => ({ ...cur, images: cur.images.map((s) => (s === editingImage.src ? url : s)) }));
    setEditingImage(null);
  };

  const move = (i) =>
    setF((cur) => {
      const imgs = [...cur.images];
      const [img] = imgs.splice(i, 1);
      return { ...cur, images: [img, ...imgs] }; // make cover
    });
  const dropImage = (i) => setF((cur) => ({ ...cur, images: cur.images.filter((_, n) => n !== i) }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = { ...f, price: Number(f.price), stock: parseInt(f.stock, 10) };
      if (editing) await api.put(`/admin/products/${id}`, body);
      else await api.post('/admin/products', body);
      navigate('/admin/products');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <form onSubmit={submit} style={{ display: 'contents' }}>
      <div className="ahead">
        <div>
          <div className="muted small"><Link to="/admin/products" style={{ textDecoration: 'underline' }}>Products</Link> / {editing ? 'Edit' : 'New'}</div>
          <h1 style={{ fontSize: 28 }}>{editing ? 'Edit product' : 'Add product'}</h1>
        </div>
      </div>
      {queue.length > 0 && (
        <PhotoEditor
          key={`${queue[0].name}-${queue.length}`}
          file={queue[0]}
          remaining={queue.length - 1}
          onSave={saveQueued}
          onSaveAll={saveAllQueued}
          onCancel={() => setQueue((q) => q.slice(1))}
        />
      )}
      {editingImage && <PhotoEditor file={editingImage.file} onSave={saveAdjusted} onCancel={() => setEditingImage(null)} />}
      <div className="cols">
        <div className="l stack" style={{ gap: 24 }}>
          <section className="card stack" aria-labelledby="g1">
            <h3 id="g1">Basic information</h3>
            <div className="field"><label htmlFor="pn">Product name</label><input className="input" id="pn" required value={f.name} onChange={set('name')} placeholder="e.g. Satin Wrap Dress" /></div>
            <div className="field"><label htmlFor="pd">Description</label><textarea className="textarea" id="pd" style={{ minHeight: 140 }} value={f.description} onChange={set('description')} placeholder="Describe the product" /></div>
            <div className="fields">
              <div className="field"><label htmlFor="pp">Price (₦)</label><input className="input" id="pp" required type="number" min="0" step="1" value={f.price} onChange={set('price')} placeholder="0" /></div>
              <div className="field"><label htmlFor="ps2">Stock quantity</label><input className="input" id="ps2" required type="number" min="0" step="1" value={f.stock} onChange={set('stock')} placeholder="0" /></div>
              <div className="field">
                <label htmlFor="pcat">Category</label>
                <select className="select" id="pcat" required value={f.category} onChange={set('category')}>
                  <option value="">Select category</option>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
          </section>

          <section className="card stack" aria-labelledby="g4">
            <div>
              <h3 id="g4">Sizes and colours</h3>
              <p className="muted small">Optional. Customers must pick from what you add here. Leave empty if the product has no choice. Stock is counted for the product as a whole.</p>
            </div>
            <TagInput id="psz" label="Sizes" hint="e.g. M or 42" values={f.sizes || []} suggestions={f.category === 'Shoes' ? ['37', '38', '39', '40', '41', '42', '43', '44', '45'] : ['S', 'M', 'L', 'XL', 'XXL', 'One size']} onChange={(sizes) => setF((cur) => ({ ...cur, sizes }))} />
            <TagInput id="pco" label="Colours" hint="e.g. Wine red" values={f.colors || []} suggestions={['Black', 'White', 'Brown', 'Blue', 'Red', 'Green']} onChange={(colors) => setF((cur) => ({ ...cur, colors }))} />
          </section>

          <section className="card stack" aria-labelledby="g2">
            <div className="row between"><h3 id="g2">Images</h3><span className="muted small">{f.images.length} / {MAX_IMAGES}</span></div>
            <label className="drop" style={{ cursor: 'pointer' }}>
              <div className="bold" style={{ color: '#17181C' }}>{uploading && <Spinner />} {uploading ? 'Uploading…' : 'Click to choose images'}</div>
              <div className="small">JPG, PNG or WEBP. Add up to 8 photos; the first is the cover. Every photo is saved at the same size.</div>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={onFiles} disabled={uploading || f.images.length >= MAX_IMAGES} />
            </label>
            {f.images.length > 0 && (
              <div className="row" style={{ alignItems: 'flex-start' }}>
                {f.images.map((src, i) => (
                  <div key={src} className="stack" style={{ gap: 6, width: 96 }}>
                    <img src={imgUrl(src)} alt={`Product ${i + 1}`} style={{ width: 96, height: 128, objectFit: 'contain', background: '#F3EEE6', borderRadius: 12, outline: i === 0 ? '2px solid #0E6B58' : 'none', outlineOffset: 2 }} />
                    <div className="row" style={{ gap: 4 }}>
                      {!src.endsWith('.svg') && <button type="button" className="small" disabled={uploading} style={{ background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer' }} onClick={() => adjust(src)}>Adjust</button>}
                      {i !== 0 && <button type="button" className="small" style={{ background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer' }} onClick={() => move(i)}>Make cover</button>}
                      <button type="button" className="small" style={{ background: 'none', border: 0, color: '#B42318', textDecoration: 'underline', cursor: 'pointer' }} onClick={() => dropImage(i)}>Remove</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="r stack" style={{ gap: 24 }}>
          <section className="card stack" aria-labelledby="g3">
            <h3 id="g3">Visibility</h3>
            <label className="check"><input type="radio" name="vis" checked={f.active} onChange={() => setF({ ...f, active: true })} /> Active (visible in store)</label>
            <label className="check"><input type="radio" name="vis" checked={!f.active} onChange={() => setF({ ...f, active: false })} /> Draft (hidden)</label>
          </section>
          <section className="card stack" style={{ gap: 10 }}>
            <ErrorMsg error={error} />
            <button className="btn btn-primary btn-block" disabled={busy || uploading}>{busy && <Spinner />}{busy ? 'Saving…' : 'Save product'}</button>
            <Link className="btn btn-outline btn-block" to="/admin/products">Cancel</Link>
          </section>
        </aside>
      </div>
    </form>
  );
}
