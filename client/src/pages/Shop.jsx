import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { Empty, Loading, ErrorMsg, ProductCard } from '../components/ui.jsx';
import { CATEGORIES } from '../utils';

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [price, setPrice] = useState({ min: params.get('minPrice') || '', max: params.get('maxPrice') || '' });

  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const inStock = params.get('inStock') === 'true';
  const q = params.get('q') || '';
  const page = params.get('page') || '1';
  const selected = category ? category.split(',') : [];

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...changes }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next);
  };

  useEffect(() => {
    setData(null);
    setError('');
    api
      .get(`/products?${params.toString()}&limit=9`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [params]);

  const toggleCategory = (c) => {
    const set = new Set(selected);
    set.has(c) ? set.delete(c) : set.add(c);
    update({ category: [...set].join(',') });
  };

  return (
    <>
      <div className="crumbs"><Link to="/">Home</Link> / Shop</div>
      <div className="title row between">
        <h1>{q ? `Results for "${q}"` : 'All products'}</h1>
        <div className="field" style={{ flex: '0 1 220px' }}>
          <label htmlFor="sort" className="sr">Sort by</label>
          <select className="select" id="sort" value={sort} onChange={(e) => update({ sort: e.target.value })}>
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </div>
      </div>

      <button type="button" className="btn btn-outline btn-block filter-toggle" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>
        {showFilters ? 'Hide filters' : 'Show filters'}
      </button>
      <div className="cols">
        <aside className={`filters card stack ${showFilters ? 'open' : ''}`} aria-label="Filters">
          <h3>Category</h3>
          <label className="check"><input type="checkbox" checked={selected.length === 0} onChange={() => update({ category: '' })} /> All</label>
          {CATEGORIES.map((c) => (
            <label className="check" key={c}>
              <input type="checkbox" checked={selected.includes(c)} onChange={() => toggleCategory(c)} /> {c}
            </label>
          ))}
          <h3 style={{ marginTop: 8 }}>Price</h3>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <input className="input" aria-label="Minimum price" placeholder="Min" inputMode="numeric" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} />
            <span className="muted">–</span>
            <input className="input" aria-label="Maximum price" placeholder="Max" inputMode="numeric" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} />
          </div>
          <h3 style={{ marginTop: 8 }}>Availability</h3>
          <label className="check"><input type="checkbox" checked={inStock} onChange={(e) => update({ inStock: e.target.checked ? 'true' : '' })} /> In stock only</label>
          <button className="btn btn-outline btn-block" style={{ marginTop: 8 }} onClick={() => update({ minPrice: price.min, maxPrice: price.max })}>
            Apply filters
          </button>
        </aside>

        <div className="l">
          <ErrorMsg error={error} />
          {!data && !error && <Loading />}
          {data && data.items.length === 0 && <Empty title="No products found">Try changing your filters or search.</Empty>}
          {data && data.items.length > 0 && (
            <>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))' }}>
                {data.items.map((p) => <ProductCard key={p._id} product={p} />)}
              </div>
              {data.pages > 1 && (
                <div className="row" style={{ justifyContent: 'center', marginTop: 40 }} aria-label="Pagination">
                  <button className="btn btn-outline btn-sm" disabled={data.page <= 1} onClick={() => update({ page: String(data.page - 1) })}>Previous</button>
                  {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
                    <button key={n} className={`btn btn-sm ${n === Number(page) ? 'btn-dark' : 'btn-outline'}`} aria-current={n === Number(page) ? 'page' : undefined} onClick={() => update({ page: String(n) })}>{n}</button>
                  ))}
                  <button className="btn btn-outline btn-sm" disabled={data.page >= data.pages} onClick={() => update({ page: String(data.page + 1) })}>Next</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
