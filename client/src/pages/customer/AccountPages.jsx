import { useState, useEffect } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { orderApi, userApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice, formatDate, statusColor, getErrorMessage } from '../../utils/helpers';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import './AccountPages.css';

export function AccountPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user?.name || '' });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userApi.updateProfile({ name: form.name });
      toast.success('Profile updated.');
      setSuccess('Profile updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="container account-layout">
        <AccountNav />
        <div className="account-main">
          <h1 className="page-title">My Account</h1>
          <div className="card" style={{ padding: '1.75rem', maxWidth: 480 }}>
            <h2 className="section-title">Profile</h2>
            {success && <div className="alert alert-success">{success}</div>}
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label" htmlFor="name">Full Name</label>
                <input id="name" className="form-input" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" value={user?.email || ''} disabled readOnly />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <span className={`badge badge-${user?.role === 'admin' ? 'primary' : 'gray'}`}>{user?.role}</span>
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    orderApi.myOrders()
      .then(({ data }) => setOrders(data.orders))
      .catch(() => setError('Failed to load orders.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page-wrapper">
      <div className="container account-layout">
        <AccountNav />
        <div className="account-main">
          <h1 className="page-title">My Orders</h1>
          {loading && <LoadingSpinner />}
          {error && <ErrorMessage message={error} />}
          {!loading && !error && orders.length === 0 && (
            <div className="empty-state">
              <h3>No orders yet</h3>
              <p>Your orders will appear here after you make a purchase.</p>
              <Link to="/products" className="btn btn-primary" style={{ marginTop: '1rem' }}>Start Shopping</Link>
            </div>
          )}
          {orders.length > 0 && (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr><th>Order #</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o._id}>
                      <td><strong>{o.orderNumber}</strong></td>
                      <td>{formatDate(o.createdAt)}</td>
                      <td>{o.items.length} item{o.items.length !== 1 ? 's' : ''}</td>
                      <td>{formatPrice(o.total)}</td>
                      <td><span className={`badge ${statusColor(o.status)}`}>{o.status}</span></td>
                      <td><Link to={`/orders/${o._id}`} className="btn btn-ghost btn-sm">View</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const isNew = location.state?.newOrder;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    orderApi.get(id)
      .then(({ data }) => setOrder(data.order))
      .catch(() => setError('Order not found or access denied.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (error) return <div className="page-wrapper container"><ErrorMessage message={error} /></div>;

  return (
    <div className="page-wrapper">
      <div className="container">
        {isNew && (
          <div className="alert alert-success" style={{ marginBottom: '1.5rem', fontSize: '1rem' }}>
            🎉 Order placed successfully! Your order reference is <strong>{order.orderNumber}</strong>.
          </div>
        )}
        <div className="flex-between" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h1 className="page-title" style={{ marginBottom: 0 }}>Order {order.orderNumber}</h1>
          <Link to="/account/orders" className="btn btn-secondary btn-sm">← Back to Orders</Link>
        </div>

        <div className="order-detail-grid">
          <div>
            <div className="card" style={{ padding: '1.5rem', marginBottom: '1rem' }}>
              <h2 className="section-title">Items</h2>
              {order.items.map((item, i) => (
                <div key={i} className="order-item-row">
                  {item.image && <img src={item.image} alt={item.name} className="order-item-img" onError={(e) => { e.target.style.display = 'none'; }} />}
                  <div className="order-item-info">
                    <strong>{item.name}</strong>
                    <span>Qty: {item.quantity} @ {formatPrice(item.price)}</span>
                  </div>
                  <span>{formatPrice(item.subtotal)}</span>
                </div>
              ))}
              <div className="order-totals">
                <div className="order-total-row"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
                <div className="order-total-row"><span>Shipping</span><span>{formatPrice(order.shippingCost)}</span></div>
                <div className="order-total-row order-total-final"><strong>Total</strong><strong>{formatPrice(order.total)}</strong></div>
              </div>
            </div>
          </div>

          <div>
            <div className="card" style={{ padding: '1.5rem', marginBottom: '1rem' }}>
              <h2 className="section-title">Order Status</h2>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <div><p style={{ fontSize: '.8rem', color: 'var(--color-text-muted)' }}>Order Status</p>
                  <span className={`badge ${statusColor(order.status)}`}>{order.status}</span></div>
                <div><p style={{ fontSize: '.8rem', color: 'var(--color-text-muted)' }}>Payment</p>
                  <span className={`badge ${statusColor(order.paymentStatus)}`}>{order.paymentStatus}</span></div>
              </div>
              <p style={{ marginTop: '1rem', fontSize: '.875rem', color: 'var(--color-text-muted)' }}>Placed {formatDate(order.createdAt)}</p>
            </div>
            <div className="card" style={{ padding: '1.5rem' }}>
              <h2 className="section-title">Shipping Address</h2>
              <p>{order.shipping.fullName}</p>
              <p style={{ color: 'var(--color-text-muted)' }}>{order.shipping.address}<br/>{order.shipping.city}, {order.shipping.state} {order.shipping.zipCode}<br/>{order.shipping.country}</p>
              {order.shipping.phone && <p style={{ color: 'var(--color-text-muted)', marginTop: '.5rem' }}>{order.shipping.phone}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AccountNav() {
  return (
    <nav className="account-nav" aria-label="Account navigation">
      <Link to="/account" className="account-nav-link">Profile</Link>
      <Link to="/account/orders" className="account-nav-link">Orders</Link>
    </nav>
  );
}
