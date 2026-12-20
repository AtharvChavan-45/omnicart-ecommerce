import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export const Returns = () => {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReturns = async () => {
      try {
        const res = await api.get('/returns');
        if (res.data?.success) {
          setReturns(res.data.data);
        }
      } catch (err) {
        console.error('Error fetching returns:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReturns();
  }, []);

  if (loading) {
    return (
      <div className="container">
        <div className="loading-screen" style={{ height: '350px' }}>
          <div className="spinner"></div>
          <p>Loading your return requests...</p>
        </div>
      </div>
    );
  }

  if (returns.length === 0) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <span style={{ fontSize: '4rem' }}>🔄</span>
        <h2 style={{ margin: '1rem 0 0.5rem' }}>No Active Return Requests</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
          Returns can be initiated from the Order Lifecycle Details page for any DELIVERED order.
        </p>
        <Link to="/orders" className="btn-primary-nav">
          View Delivered Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '2rem' }}>
        Return Requests & Refund Tracking ({returns.length})
      </h1>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {returns.map((r) => (
          <div
            key={r.id}
            style={{
              background: '#ffffff',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--border)',
              padding: '1.5rem',
              boxShadow: 'var(--shadow)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <span style={{ fontWeight: 700, fontSize: '1.1rem', marginRight: '0.75rem' }}>
                  Return #{r.id} (Order #{r.order_id})
                </span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Requested on {new Date(r.requested_at).toLocaleDateString('en-IN')}
                </span>
              </div>
              <StatusBadge status={r.status} />
            </div>

            <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-sm)', fontSize: '0.9rem' }}>
              <strong>Return Reason:</strong> {r.reason}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {r.status === 'REFUNDED' && (
                  <span style={{ color: '#15803d', fontWeight: 600 }}>
                    ✓ Refund has been successfully processed back to your original payment method.
                  </span>
                )}
                {r.status === 'APPROVED' && (
                  <span style={{ color: '#0369a1', fontWeight: 600 }}>
                    ✓ Return approved! Pickup and warehouse inspection will be scheduled shortly.
                  </span>
                )}
                {r.status === 'REQUESTED' && (
                  <span style={{ color: '#b45309' }}>
                    ⌛ Under review by fulfillment administrators.
                  </span>
                )}
              </div>
              <Link to={`/orders/${r.order_id}`} className="btn-secondary-nav" style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                View Associated Order ➔
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Returns;
