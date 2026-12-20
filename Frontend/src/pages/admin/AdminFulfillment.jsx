import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export const AdminFulfillment = () => {
  const [fulfillments, setFulfillments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchFulfillments = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/fulfillments?status=${statusFilter}`);
      if (res.data?.success) {
        setFulfillments(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load fulfillment queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFulfillments();
  }, [statusFilter]);

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      await api.put(`/fulfillments/${id}/status`, { status: newStatus });
      await fetchFulfillments();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update fulfillment stage');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Warehouse Fulfillment Processing</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Track order staging: Pending → Processing → Packed → Ready to Ship → Completed.
          </p>
        </div>

        <select
          className="form-input"
          style={{ width: 'auto' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Stages</option>
          <option value="PENDING">PENDING</option>
          <option value="PROCESSING">PROCESSING</option>
          <option value="PACKED">PACKED</option>
          <option value="READY_TO_SHIP">READY TO SHIP</option>
          <option value="COMPLETED">COMPLETED</option>
        </select>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ height: '350px' }}>
          <div className="spinner"></div>
          <p>Loading fulfillment queue...</p>
        </div>
      ) : fulfillments.length === 0 ? (
        <div style={{ background: '#ffffff', padding: '3rem', textAlign: 'center', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
          <h3>No Orders in This Fulfillment Stage</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>All orders have been processed or none match criteria.</p>
        </div>
      ) : (
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order Ref</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Order Status</th>
                <th>Fulfillment Stage</th>
                <th>Advance Stage</th>
              </tr>
            </thead>
            <tbody>
              {fulfillments.map((f) => (
                <tr key={f.id}>
                  <td style={{ fontWeight: 700 }}>
                    <Link to={`/orders/${f.order_id}`} style={{ color: 'var(--primary)' }}>
                      Order #{f.order_id}
                    </Link>
                  </td>
                  <td>
                    <div>{f.first_name} {f.last_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{f.customer_email}</div>
                  </td>
                  <td style={{ fontWeight: 600 }}>{f.item_count} items</td>
                  <td><StatusBadge status={f.order_status} /></td>
                  <td><StatusBadge status={f.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      {f.status === 'PENDING' && (
                        <button
                          onClick={() => handleUpdateStatus(f.id, 'PROCESSING')}
                          className="btn-primary-nav"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          Start Picking ➔
                        </button>
                      )}
                      {f.status === 'PROCESSING' && (
                        <button
                          onClick={() => handleUpdateStatus(f.id, 'PACKED')}
                          className="btn-primary-nav"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          Mark Packed ➔
                        </button>
                      )}
                      {f.status === 'PACKED' && (
                        <button
                          onClick={() => handleUpdateStatus(f.id, 'READY_TO_SHIP')}
                          className="btn-primary-nav"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem', background: '#0369a1' }}
                        >
                          Ready to Ship ➔
                        </button>
                      )}
                      {f.status === 'READY_TO_SHIP' && (
                        <button
                          onClick={() => handleUpdateStatus(f.id, 'COMPLETED')}
                          className="btn-primary-nav"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem', background: '#15803d' }}
                        >
                          Complete Fulfillment ✓
                        </button>
                      )}
                      {f.status === 'COMPLETED' && (
                        <span style={{ fontSize: '0.8rem', color: '#15803d', fontWeight: 600 }}>
                          ✓ Completed
                        </span>
                      )}
                    </div>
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

export default AdminFulfillment;
