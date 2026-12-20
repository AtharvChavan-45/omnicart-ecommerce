import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/admin/dashboard');
        if (res.data?.success) {
          setData(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="loading-screen" style={{ height: '400px' }}>
        <div className="spinner"></div>
        <p>Loading enterprise analytics...</p>
      </div>
    );
  }

  const s = data?.summary || {};
  const recentOrders = data?.recentOrders || [];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Business Executive Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Real-time multi-channel overview of orders, inventory, and fulfillment operations.
          </p>
        </div>
        <Link to="/products" target="_blank" className="btn-secondary-nav" style={{ fontWeight: 600 }}>
          View Customer Storefront ↗
        </Link>
      </div>

      {/* KPI Metrics Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Gross Revenue</div>
          <div className="kpi-value" style={{ color: 'var(--primary)' }}>
            ₹{Number(s.revenue || 0).toLocaleString('en-IN')}
          </div>
          <div className="kpi-subtext">Total processed revenue</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Total Orders</div>
          <div className="kpi-value">{s.totalOrders || 0}</div>
          <div className="kpi-subtext">{s.deliveredOrders || 0} Delivered / {s.pendingOrders || 0} Pending</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Orders In Fulfillment</div>
          <div className="kpi-value" style={{ color: '#0369a1' }}>
            {s.ordersInFulfillment || 0}
          </div>
          <div className="kpi-subtext">Awaiting picking, packing, or dispatch</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Active Shipments</div>
          <div className="kpi-value" style={{ color: '#b45309' }}>
            {s.activeShipments || 0}
          </div>
          <div className="kpi-subtext">In-transit & out for delivery</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Pending Returns</div>
          <div className="kpi-value" style={{ color: s.pendingReturns > 0 ? '#b91c1c' : '#15803d' }}>
            {s.pendingReturns || 0}
          </div>
          <div className="kpi-subtext">Return requests requiring review</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Total Catalog Products</div>
          <div className="kpi-value">{s.totalProducts || 0}</div>
          <div className="kpi-subtext">{s.lowStockProducts || 0} Low-Stock alerts</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Registered Customers</div>
          <div className="kpi-value">{s.totalCustomers || 0}</div>
          <div className="kpi-subtext">Verified customer profiles</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Pending Payments</div>
          <div className="kpi-value">{s.pendingPayments || 0}</div>
          <div className="kpi-subtext">Cash on Delivery / unconfirmed</div>
        </div>
      </div>

      {/* Quick Action Navigation Buttons */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '2.5rem' }}>
        <Link to="/admin/orders" className="btn-hero-primary" style={{ padding: '0.65rem 1.25rem', fontSize: '0.9rem' }}>
          📦 Manage All Orders
        </Link>
        <Link to="/admin/products" className="btn-hero-secondary" style={{ padding: '0.65rem 1.25rem', fontSize: '0.9rem', color: 'var(--text-main)', background: '#ffffff', border: '1px solid var(--border)' }}>
          🏷️ Manage Inventory & Products
        </Link>
        <Link to="/admin/fulfillment" className="btn-hero-secondary" style={{ padding: '0.65rem 1.25rem', fontSize: '0.9rem', color: 'var(--text-main)', background: '#ffffff', border: '1px solid var(--border)' }}>
          🏭 Open Fulfillment Queue
        </Link>
        <Link to="/admin/returns" className="btn-hero-secondary" style={{ padding: '0.65rem 1.25rem', fontSize: '0.9rem', color: 'var(--text-main)', background: '#ffffff', border: '1px solid var(--border)' }}>
          🔄 Process Returns & Refunds
        </Link>
      </div>

      {/* Recent Orders Table */}
      <div className="data-table-container">
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Recent Orders</h2>
          <Link to="/admin/orders" style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 600 }}>
            View Full Order List ➔
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No recent orders recorded yet.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((o) => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 700 }}>#{o.id}</td>
                  <td>
                    <div>{o.first_name} {o.last_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{o.customer_email}</div>
                  </td>
                  <td>{new Date(o.order_date).toLocaleDateString('en-IN')}</td>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                    ₹{Number(o.total_amount).toLocaleString('en-IN')}
                  </td>
                  <td><StatusBadge status={o.status} /></td>
                  <td>
                    <Link to={`/orders/${o.id}`} className="btn-secondary-nav" style={{ fontWeight: 600, fontSize: '0.8rem' }}>
                      Inspect ➔
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
