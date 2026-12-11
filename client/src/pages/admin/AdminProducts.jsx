import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { productApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatPrice, getErrorMessage } from '../../utils/helpers';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import './AdminProducts.css';

const EMPTY_FORM = { name: '', description: '', price: '', category: '', images: '', stock: '', sku: '', isActive: true, featured: false };

export default function AdminProducts() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await productApi.adminList({ search, page, limit: 15 });
      setProducts(data.products);
      setPagination(data.pagination);
    } catch { toast.error('Failed to load products.'); }
    finally { setLoading(false); }
  }, [search, page]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const openCreate = () => { setEditProduct(null); setForm(EMPTY_FORM); setFormErrors({}); setShowForm(true); };
  const openEdit = (p) => {
    setEditProduct(p);
    setForm({ name: p.name, description: p.description || '', price: p.price, category: p.category, images: (p.images || []).join('\n'), stock: p.stock, sku: p.sku || '', isActive: p.isActive, featured: p.featured || false });
    setFormErrors({});
    setShowForm(true);
  };

  const validateForm = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (form.price === '' || isNaN(parseFloat(form.price)) || parseFloat(form.price) < 0) e.price = 'Valid non-negative price required';
    if (!form.category.trim()) e.category = 'Category is required';
    if (form.stock !== '' && (isNaN(parseInt(form.stock)) || parseInt(form.stock) < 0)) e.stock = 'Valid non-negative integer required';
    return e;
  };

  const handleSave = async () => {
    const errs = validateForm();
    if (Object.keys(errs).length) { setFormErrors(errs); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: parseFloat(form.price),
        stock: form.stock !== '' ? parseInt(form.stock) : 0,
        images: form.images.split('\n').map((s) => s.trim()).filter(Boolean),
      };
      if (editProduct) {
        await productApi.update(editProduct._id, payload);
        toast.success('Product updated.');
      } else {
        await productApi.create(payload);
        toast.success('Product created.');
      }
      setShowForm(false);
      fetchProducts();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await productApi.delete(deleteTarget._id);
      toast.success(`"${deleteTarget.name}" deactivated.`);
      setDeleteTarget(null);
      fetchProducts();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="flex-between" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h1 className="page-title" style={{ marginBottom: 0 }}>Products</h1>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Product</button>
        </div>

        <div className="admin-toolbar">
          <input className="form-input" style={{ maxWidth: 300 }} placeholder="Search products…" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <span style={{ color: 'var(--color-text-muted)', fontSize: '.9rem' }}>{pagination.total} products</span>
        </div>

        {loading ? <LoadingSpinner /> : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem' }}>
                        {p.images?.[0] && <img src={p.images[0]} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6 }} onError={(e) => { e.target.style.display = 'none'; }} />}
                        <div>
                          <strong style={{ display: 'block' }}>{p.name}</strong>
                          {p.sku && <small style={{ color: 'var(--color-text-muted)' }}>SKU: {p.sku}</small>}
                        </div>
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td>{formatPrice(p.price)}</td>
                    <td>
                      <span className={`badge ${p.stock === 0 ? 'badge-danger' : p.stock < 5 ? 'badge-warning' : 'badge-success'}`}>{p.stock}</span>
                    </td>
                    <td>
                      <span className={`badge ${p.isActive ? 'badge-success' : 'badge-danger'}`}>{p.isActive ? 'Active' : 'Inactive'}</span>
                      {p.featured && <span className="badge badge-primary" style={{ marginLeft: '.35rem' }}>Featured</span>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '.4rem' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(p)}>Deactivate</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.pages > 1 && (
          <div className="pagination">
            <button className="page-btn" onClick={() => setPage(page - 1)} disabled={page === 1}>‹</button>
            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((n) => (
              <button key={n} className={`page-btn ${n === page ? 'active' : ''}`} onClick={() => setPage(n)}>{n}</button>
            ))}
            <button className="page-btn" onClick={() => setPage(page + 1)} disabled={page === pagination.pages}>›</button>
          </div>
        )}

        {/* Product Form Modal */}
        {showForm && (
          <div className="modal-overlay" onClick={() => setShowForm(false)}>
            <div className="modal product-form-modal" onClick={(e) => e.stopPropagation()}>
              <h2 className="modal-title">{editProduct ? 'Edit Product' : 'New Product'}</h2>
              <div className="form-row-modal">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className={`form-input ${formErrors.name ? 'error' : ''}`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  {formErrors.name && <p className="form-error">{formErrors.name}</p>}
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <input className={`form-input ${formErrors.category ? 'error' : ''}`} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                  {formErrors.category && <p className="form-error">{formErrors.category}</p>}
                </div>
              </div>
              <div className="form-row-modal">
                <div className="form-group">
                  <label className="form-label">Price ($) *</label>
                  <input type="number" step="0.01" min="0" className={`form-input ${formErrors.price ? 'error' : ''}`} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                  {formErrors.price && <p className="form-error">{formErrors.price}</p>}
                </div>
                <div className="form-group">
                  <label className="form-label">Stock</label>
                  <input type="number" min="0" className={`form-input ${formErrors.stock ? 'error' : ''}`} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
                  {formErrors.stock && <p className="form-error">{formErrors.stock}</p>}
                </div>
                <div className="form-group">
                  <label className="form-label">SKU</label>
                  <input className="form-input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
              </div>
              <div className="form-group">
                <label className="form-label">Image URLs (one per line)</label>
                <textarea className="form-textarea" value={form.images} onChange={(e) => setForm({ ...form, images: e.target.value })} rows={2} placeholder="https://…" />
              </div>
              <div style={{ display: 'flex', gap: '1.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '.4rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '.4rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured
                </label>
              </div>
              <div className="modal-actions">
                <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving…' : editProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </div>
          </div>
        )}

        {deleteTarget && (
          <ConfirmDialog
            title="Deactivate Product"
            message={`Are you sure you want to deactivate "${deleteTarget.name}"? It will be hidden from the catalog but order history is preserved.`}
            confirmLabel="Deactivate"
            danger
            onConfirm={handleDelete}
            onCancel={() => setDeleteTarget(null)}
          />
        )}
      </div>
    </div>
  );
}
