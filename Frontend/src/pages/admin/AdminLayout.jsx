import React from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';

export const AdminLayout = () => {
  return (
    <div className="admin-layout">
      {/* Sidebar Navigation */}
      <aside className="admin-sidebar">
        <div style={{ padding: '0.5rem 1rem 1.25rem', borderBottom: '1px solid #1e293b', marginBottom: '0.75rem' }}>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#94a3b8', fontWeight: 700, letterSpacing: '0.05em' }}>
            OmniCart Control
          </div>
          <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#f8fafc' }}>
            Admin Portal
          </div>
        </div>

        <NavLink to="/admin" end className={({ isActive }) => (isActive ? 'active' : '')}>
          📊 Dashboard Overview
        </NavLink>
        <NavLink to="/admin/orders" className={({ isActive }) => (isActive ? 'active' : '')}>
          📦 Orders & Statuses
        </NavLink>
        <NavLink to="/admin/products" className={({ isActive }) => (isActive ? 'active' : '')}>
          🏷️ Manage Products
        </NavLink>
        <NavLink to="/admin/categories" className={({ isActive }) => (isActive ? 'active' : '')}>
          📂 Categories
        </NavLink>
        <NavLink to="/admin/fulfillment" className={({ isActive }) => (isActive ? 'active' : '')}>
          🏭 Fulfillment Queue
        </NavLink>
        <NavLink to="/admin/shipments" className={({ isActive }) => (isActive ? 'active' : '')}>
          🚚 Logistics & Shipping
        </NavLink>
        <NavLink to="/admin/returns" className={({ isActive }) => (isActive ? 'active' : '')}>
          🔄 Returns & Refunds
        </NavLink>
        <NavLink to="/admin/payments" className={({ isActive }) => (isActive ? 'active' : '')}>
          💳 Payment Ledger
        </NavLink>
        <NavLink to="/admin/customers" className={({ isActive }) => (isActive ? 'active' : '')}>
          👥 Customer Directory
        </NavLink>

        <div style={{ marginTop: 'auto', borderTop: '1px solid #1e293b', paddingTop: '1rem' }}>
          <Link to="/" style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
            ← Return to Storefront
          </Link>
        </div>
      </aside>

      {/* Admin Content Area */}
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
