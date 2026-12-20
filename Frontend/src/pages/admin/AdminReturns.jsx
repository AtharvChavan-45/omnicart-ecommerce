import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export const AdminReturns = () => {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchReturns = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/returns?status=${statusFilter}`);
      if (res.data?.success) {
        setReturns(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load return requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns();
  }, [statusFilter]);

  const handleUpdateStatus = async (returnId, newStatus) => {
    try {
      const res = await api.put(`/returns/${returnId}/status`, { status: newStatus });
      if (res.data?.success) {
        alert(`Return status updated to ${newStatus}`);
        await fetchReturns();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update return status');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Customer Return Requests & Refunds</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Inspect customer return reasons, approve/reject requests, and trigger refunds.
          </p>
        </div>

        <select
          className="form-input"
          style={{ width: 'auto' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Return Statuses</option>
          <option value="REQUESTED">REQUESTED</option>
          <option value="APPROVED">APPROVED</option>
          <option value="PICKUP_SCHEDULED">PICKUP SCHEDULED</option>
          <option value="RECEIVED">RECEIVED</option>
          <option value="REFUNDED">REFUNDED</option>
          <option value="REJECTED">REJECTED</option>
        </select>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ height: '350px' }}>
          <div className="spinner"></div>
          <p>Loading return requests...</p>
        </div>
      ) : returns.length === 0 ? (
        <div style={{ background: '#ffffff', padding: '3rem', textAlign: 'center', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
          <h3>No Returns Matching Criteria</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>No return requests found in this status.</p>
        </div>
      ) : (
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Return ID</th>
                <th>Order Ref</th>
                <th>Customer</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Requested Date</th>
                <th>Admin Actions</th>
              </tr>
            </thead>
            <tbody>
              {returns.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 700 }}>Return #{r.id}</td>
                  <td>
                    <Link to={`/orders/${r.order_id}`} style={{ fontWeight: 600, color: 'var(--primary)' }}>
                      Order #{r.order_id}
                    </Link>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      ₹{Number(r.total_amount).toLocaleString('en-IN')}
                    </div>
                  </td>
                  <td>
                    <div>{r.first_name} {r.last_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.customer_email}</div>
                  </td>
                  <td style={{ maxWidth: '280px', fontSize: '0.85rem' }}>
                    {r.reason}
                  </td>
                  <td><StatusBadge status={r.status} /></td>
                  <td>{new Date(r.requested_at).toLocaleDateString('en-IN')}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      {r.status === 'REQUESTED' && (
                        <>
                          <button
                            onClick={() => handleUpdateStatus(r.id, 'APPROVED')}
                            className="btn-primary-nav"
                            style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem', background: '#0369a1' }}
                          >
                            Approve ✓
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(r.id, 'REJECTED')}
                            className="btn-logout"
                            style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                          >
                            Reject ✕
                          </button>
                        </>
                      )}
                      {r.status === 'APPROVED' && (
                        <button
                          onClick={() => handleUpdateStatus(r.id, 'PICKUP_SCHEDULED')}
                          className="btn-primary-nav"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          Schedule Pickup ➔
                        </button>
                      )}
                      {r.status === 'PICKUP_SCHEDULED' && (
                        <button
                          onClick={() => handleUpdateStatus(r.id, 'RECEIVED')}
                          className="btn-primary-nav"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          Mark Received ➔
                        </button>
                      )}
                      {r.status === 'RECEIVED' && (
                        <button
                          onClick={() => handleUpdateStatus(r.id, 'REFUNDED')}
                          className="btn-primary-nav"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem', background: '#15803d' }}
                        >
                          Process Refund 💰
                        </button>
                      )}
                      {r.status === 'REFUNDED' && (
                        <span style={{ fontSize: '0.8rem', color: '#15803d', fontWeight: 600 }}>
                          ✓ Refunded
                        </span>
                      )}
                      {r.status === 'REJECTED' && (
                        <span style={{ fontSize: '0.8rem', color: '#b91c1c', fontWeight: 600 }}>
                          ✕ Rejected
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

export default AdminReturns;
