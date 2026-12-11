import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderApi, productApi } from '../../services/api';
import { formatPrice, formatDate, statusColor } from '../../utils/helpers';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([orderApi.stats(), orderApi.adminList({ limit: 5 })])
      .then(([statsRes, ordersRes]) => {
        setStats(statsRes.data.stats);
        setRecentOrders(ordersRes.data.orders);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard…" />;

  return (
    <div className="page-wrapper">
      <div className="container">
        <h1 className="page-title">Admin Dashboard</h1>

        {stats && (
          <div className="stats-grid">
            <div className="stat-card card">
              <div className="stat-icon">📦</div>
              <div><p className="stat-label">Total Orders</p><p className="stat-value">{stats.totalOrders}</p></div>
            </div>
            <div className="stat-card card">
              <div className="stat-icon">💰</div>
              <div><p className="stat-label">Total Revenue</p><p className="stat-value">{formatPrice(stats.totalRevenue)}</p></div>
            </div>
            <div className="stat-card card">
              <div className="stat-icon">⏳</div>
              <div><p className="stat-label">Pending Orders</p><p className="stat-value">{stats.pendingOrders}</p></div>
            </div>
            <div className="stat-card card">
              <div className="stat-icon">⚙️</div>
              <div><p className="stat-label">Processing</p><p className="stat-value">{stats.processingOrders}</p></div>
            </div>
          </div>
        )}

        <div className="admin-nav-cards">
          <Link to="/admin/products" className="admin-nav-card card">
            <span className="admin-nav-icon">🛍️</span>
            <div><h3>Products</h3><p>Manage catalog & inventory</p></div>
          </Link>
          <Link to="/admin/orders" className="admin-nav-card card">
            <span className="admin-nav-icon">📋</span>
            <div><h3>Orders</h3><p>View & update order status</p></div>
          </Link>
        </div>

        {recentOrders.length > 0 && (
          <div style={{ marginTop: '2rem' }}>
            <div className="flex-between" style={{ marginBottom: '1rem' }}>
              <h2 className="section-title" style={{ marginBottom: 0 }}>Recent Orders</h2>
              <Link to="/admin/orders" className="btn btn-secondary btn-sm">View All</Link>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr><th>Order #</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o._id}>
                      <td><strong>{o.orderNumber}</strong></td>
                      <td>{o.user?.name || '—'}<br/><small style={{ color: 'var(--color-text-muted)' }}>{o.user?.email}</small></td>
                      <td>{formatDate(o.createdAt)}</td>
                      <td>{formatPrice(o.total)}</td>
                      <td><span className={`badge ${statusColor(o.status)}`}>{o.status}</span></td>
                      <td><Link to={`/admin/orders/${o._id}`} className="btn btn-ghost btn-sm">View</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
