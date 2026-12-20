import React, { useEffect, useState } from 'react';
import api from '../../services/api';

export const AdminCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/customers?search=${encodeURIComponent(search)}`);
      if (res.data?.success) {
        setCustomers(res.data.data.customers);
      }
    } catch (err) {
      console.error('Failed to load customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [search]);

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Customer Directory & Metrics</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Registered users, lifetime order volume, and expenditure analytics.
        </p>
      </div>

      <div style={{ background: '#ffffff', padding: '1rem', borderRadius: 'var(--radius)', border: '1px solid var(--border)', marginBottom: '1.5rem' }}>
        <input
          type="text"
          placeholder="Search by customer name, email, phone..."
          className="form-input"
          style={{ maxWidth: '400px' }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="loading-screen" style={{ height: '350px' }}>
          <div className="spinner"></div>
          <p>Loading customers...</p>
        </div>
      ) : customers.length === 0 ? (
        <div style={{ background: '#ffffff', padding: '3rem', textAlign: 'center', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
          <h3>No Customers Found</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>No customer accounts matched the search query.</p>
        </div>
      ) : (
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer ID</th>
                <th>Customer Name</th>
                <th>Contact Info</th>
                <th>Joined Date</th>
                <th>Total Orders</th>
                <th>Lifetime Spent</th>
                <th>Account Status</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 700 }}>#{c.id}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{c.name || `${c.first_name} ${c.last_name}`}</div>
                  </td>
                  <td>
                    <div>{c.email}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>📞 {c.phone || 'No phone'}</div>
                  </td>
                  <td>{new Date(c.created_at).toLocaleDateString('en-IN')}</td>
                  <td style={{ fontWeight: 700 }}>{c.total_orders || 0} orders</td>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                    ₹{Number(c.total_spent || 0).toLocaleString('en-IN')}
                  </td>
                  <td>
                    <span
                      style={{
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        background: c.is_active ? '#dcfce7' : '#fee2e2',
                        color: c.is_active ? '#15803d' : '#b91c1c'
                      }}
                    >
                      {c.is_active ? 'ACTIVE' : 'SUSPENDED'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminCustomers;
