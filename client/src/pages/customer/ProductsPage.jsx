import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { productApi } from '../../services/api';
import ProductCard from '../../components/products/ProductCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import './ProductsPage.css';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'createdAt';
  const order = searchParams.get('order') || 'desc';
  const page = parseInt(searchParams.get('page') || '1');
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  const [filters, setFilters] = useState({ search, category, sort, order, minPrice, maxPrice });

  useEffect(() => {
    productApi.categories().then((r) => setCategories(r.data.categories)).catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      if (filters.search) params.search = filters.search;
      if (filters.category) params.category = filters.category;
      if (filters.sort) params.sort = filters.sort;
      if (filters.order) params.order = filters.order;
      if (filters.minPrice) params.minPrice = filters.minPrice;
      if (filters.maxPrice) params.maxPrice = filters.maxPrice;
      const { data } = await productApi.list(params);
      setProducts(data.products);
      setPagination(data.pagination);
    } catch {
      setError('Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const applyFilters = () => {
    const p = {};
    if (filters.search) p.search = filters.search;
    if (filters.category) p.category = filters.category;
    if (filters.sort !== 'createdAt') p.sort = filters.sort;
    if (filters.order !== 'desc') p.order = filters.order;
    if (filters.minPrice) p.minPrice = filters.minPrice;
    if (filters.maxPrice) p.maxPrice = filters.maxPrice;
    setSearchParams(p);
  };

  const clearFilters = () => {
    setFilters({ search: '', category: '', sort: 'createdAt', order: 'desc', minPrice: '', maxPrice: '' });
    setSearchParams({});
  };

  const goPage = (n) => {
    const p = Object.fromEntries(searchParams.entries());
    p.page = n;
    setSearchParams(p);
  };

  return (
    <div className="page-wrapper">
      <div className="container products-layout">
        {/* Sidebar */}
        <aside className="filters-sidebar" aria-label="Product filters">
          <div className="filters-header">
            <h2>Filters</h2>
            <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear all</button>
          </div>

          <div className="filter-group">
            <label className="form-label" htmlFor="filter-search">Search</label>
            <input id="filter-search" className="form-input" type="search" placeholder="Search…"
              value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            />
          </div>

          <div className="filter-group">
            <label className="form-label" htmlFor="filter-category">Category</label>
            <select id="filter-category" className="form-select" value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
              <option value="">All Categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="filter-group">
            <label className="form-label">Price Range</label>
            <div style={{ display: 'flex', gap: '.5rem' }}>
              <input className="form-input" type="number" placeholder="Min" min="0" value={filters.minPrice}
                onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} />
              <input className="form-input" type="number" placeholder="Max" min="0" value={filters.maxPrice}
                onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
            </div>
          </div>

          <div className="filter-group">
            <label className="form-label" htmlFor="filter-sort">Sort by</label>
            <select id="filter-sort" className="form-select" value={`${filters.sort}-${filters.order}`}
              onChange={(e) => {
                const [s, o] = e.target.value.split('-');
                setFilters({ ...filters, sort: s, order: o });
              }}>
              <option value="createdAt-desc">Newest</option>
              <option value="createdAt-asc">Oldest</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
              <option value="name-asc">Name: A → Z</option>
            </select>
          </div>

          <button className="btn btn-primary btn-full" onClick={applyFilters}>Apply Filters</button>
        </aside>

        {/* Products */}
        <main className="products-main">
          <div className="products-toolbar">
            <p className="products-count">
              {loading ? 'Loading…' : `${pagination.total} product${pagination.total !== 1 ? 's' : ''}`}
              {filters.search && ` for "${filters.search}"`}
              {filters.category && ` in ${filters.category}`}
            </p>
          </div>

          {error && <ErrorMessage message={error} onRetry={fetchProducts} />}

          {loading ? (
            <LoadingSpinner text="Loading products…" />
          ) : products.length === 0 ? (
            <div className="empty-state">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/><path d="M16 3H8a2 2 0 00-2 2v2h12V5a2 2 0 00-2-2z"/></svg>
              <h3>No products found</h3>
              <p>Try adjusting your search or filters.</p>
              <button className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={clearFilters}>Clear filters</button>
            </div>
          ) : (
            <>
              <div className="grid-products">
                {products.map((p) => <ProductCard key={p._id} product={p} />)}
              </div>
              {pagination.pages > 1 && (
                <div className="pagination" aria-label="Pagination">
                  <button className="page-btn" onClick={() => goPage(page - 1)} disabled={page === 1} aria-label="Previous page">‹</button>
                  {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((n) => (
                    <button key={n} className={`page-btn ${n === page ? 'active' : ''}`} onClick={() => goPage(n)} aria-current={n === page ? 'page' : undefined}>{n}</button>
                  ))}
                  <button className="page-btn" onClick={() => goPage(page + 1)} disabled={page === pagination.pages} aria-label="Next page">›</button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
