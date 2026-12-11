import { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { orderApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatPrice, formatDate, statusColor, getErrorMessage } from '../../utils/helpers';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export function AdminOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await orderApi.adminList({ status, search, page, limit: 20 });
      setOrders(data.orders);
      setPagination(data.pagination);
    } catch { toast.error('Failed to load orders.'); }
    finally { setLoading(false); }
  }, [status, search, page]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  return (
    <div className="page-wrapper">
      <div className="container">
        <h1 className="page-title">Orders</h1>
        <div className="admin-toolbar" style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          <input className="form-input" style={{ maxWidth: 260 }} placeholder="Search order #…" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select className="form-select" style={{ maxWidth: 200 }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <span style={{ color: 'var(--color-text-muted)', fontSize: '.9rem', alignSelf: 'center' }}>{pagination.total} orders</span>
        </div>

        {loading ? <LoadingSpinner /> : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Order #</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td><strong>{o.orderNumber}</strong></td>
                    <td>{o.user?.name || '—'}<br/><small style={{ color: 'var(--color-text-muted)' }}>{o.user?.email}</small></td>
                    <td>{formatDate(o.createdAt)}</td>
                    <td>{formatPrice(o.total)}</td>
                    <td><span className={`badge ${statusColor(o.paymentStatus)}`}>{o.paymentStatus}</span></td>
                    <td><span className={`badge ${statusColor(o.status)}`}>{o.status}</span></td>
                    <td><Link to={`/admin/orders/${o._id}`} className="btn btn-ghost btn-sm">View</Link></td>
                  </tr>
                ))}
                {orders.length === 0 && <tr><td colSpan="7" style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>No orders found.</td></tr>}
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
      </div>
    </div>
  );
}

export function AdminOrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState('');

  useEffect(() => {
    orderApi.get(id)
      .then(({ data }) => { setOrder(data.order); setNewStatus(data.order.status); })
      .catch(() => toast.error('Order not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleStatusUpdate = async () => {
    if (!newStatus || newStatus === order.status) return;
    setUpdatingStatus(true);
    try {
      const { data } = await orderApi.updateStatus(id, newStatus);
      setOrder(data.order);
      toast.success(`Order status updated to "${newStatus}".`);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setUpdatingStatus(false); }
  };

  if (loading) return <LoadingSpinner />;
  if (!order) return <div className="page-wrapper container"><p>Order not found.</p></div>;

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="flex-between" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h1 className="page-title" style={{ marginBottom: 0 }}>Order {order.orderNumber}</h1>
          <Link to="/admin/orders" className="btn btn-secondary btn-sm">← Back to Orders</Link>
        </div>

        <div className="order-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.5rem' }}>
          <div>
            <div className="card" style={{ padding: '1.5rem', marginBottom: '1rem' }}>
              <h2 className="section-title">Items</h2>
              {order.items.map((item, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '.75rem', padding: '.6rem 0', borderBottom: '1px solid var(--color-border)' }}>
                  {item.image && <img src={item.image} alt={item.name} style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 6 }} onError={(e) => { e.target.style.display = 'none'; }} />}
                  <div style={{ flex: 1 }}>
                    <strong>{item.name}</strong>
                    <p style={{ fontSize: '.875rem', color: 'var(--color-text-muted)' }}>Qty: {item.quantity} @ {formatPrice(item.price)}</p>
                  </div>
                  <strong>{formatPrice(item.subtotal)}</strong>
                </div>
              ))}
              <div style={{ marginTop: '1rem' }}>
                {[['Subtotal', order.subtotal], ['Shipping', order.shippingCost], ['Total', order.total]].map(([label, val]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '.4rem 0', fontWeight: label === 'Total' ? 700 : 400, borderTop: label === 'Total' ? '1px solid var(--color-border)' : 'none', marginTop: label === 'Total' ? '.5rem' : 0, paddingTop: label === 'Total' ? '.75rem' : '.4rem' }}>
                    <span>{label}</span><span>{formatPrice(val)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card" style={{ padding: '1.5rem' }}>
              <h2 className="section-title">Shipping Address</h2>
              <p>{order.shipping.fullName}</p>
              <p style={{ color: 'var(--color-text-muted)' }}>{order.shipping.address}<br/>{order.shipping.city}, {order.shipping.state} {order.shipping.zipCode}<br/>{order.shipping.country}</p>
              {order.shipping.phone && <p style={{ color: 'var(--color-text-muted)', marginTop: '.5rem' }}>{order.shipping.phone}</p>}
            </div>
          </div>

          <div>
            <div className="card" style={{ padding: '1.5rem', marginBottom: '1rem' }}>
              <h2 className="section-title">Status</h2>
              <p style={{ fontSize: '.8rem', color: 'var(--color-text-muted)', marginBottom: '.5rem' }}>Current: <span className={`badge ${statusColor(order.status)}`}>{order.status}</span></p>
              <p style={{ fontSize: '.8rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>Payment: <span className={`badge ${statusColor(order.paymentStatus)}`}>{order.paymentStatus}</span></p>
              <select className="form-select" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <button className="btn btn-primary btn-full" style={{ marginTop: '.75rem' }} onClick={handleStatusUpdate}
                disabled={updatingStatus || newStatus === order.status}>
                {updatingStatus ? 'Updating…' : 'Update Status'}
              </button>
            </div>
            <div className="card" style={{ padding: '1.5rem' }}>
              <h2 className="section-title">Info</h2>
              <p style={{ fontSize: '.875rem', color: 'var(--color-text-muted)' }}>Placed: {formatDate(order.createdAt)}</p>
              <p style={{ fontSize: '.875rem', color: 'var(--color-text-muted)', marginTop: '.4rem' }}>Payment: {order.paymentMethod}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
