import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export const AdminPayments = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await api.get('/orders?limit=100');
      if (res.data?.success) {
        setOrders(res.data.data.orders);
      }
    } catch (err) {
      console.error('Failed to load orders for payments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleUpdatePaymentStatus = async (orderId, newStatus) => {
    try {
      // First get payment record for this order
      const payRes = await api.get(`/payments/${orderId}`);
      if (payRes.data?.success) {
        const paymentId = payRes.data.data.id;
        await api.put(`/payments/${paymentId}/status`, { payment_status: newStatus });
        await fetchOrders();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update payment status');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Payment Transactions Ledger</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Audit transaction references, payment methods, and reconcile payment statuses.
        </p>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ height: '350px' }}>
          <div className="spinner"></div>
          <p>Loading transactions ledger...</p>
        </div>
      ) : (
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order Ref</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Payment Status</th>
                <th>Update Status</th>
                <th>Order View</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 700 }}>Order #{o.id}</td>
                  <td>
                    <div>{o.first_name} {o.last_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{o.customer_email}</div>
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                    ₹{Number(o.total_amount).toLocaleString('en-IN')}
                  </td>
                  <td>
                    <span style={{ textTransform: 'uppercase', fontWeight: 600, fontSize: '0.85rem' }}>
                      {o.payment_method || 'N/A'}
                    </span>
                  </td>
                  <td><StatusBadge status={o.payment_status} type="payment" /></td>
                  <td>
                    <select
                      value={o.payment_status}
                      onChange={(e) => handleUpdatePaymentStatus(o.id, e.target.value)}
                      style={{
                        padding: '0.35rem 0.5rem',
                        borderRadius: '6px',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        border: '1px solid var(--border)',
                        background: '#ffffff'
                      }}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="PAID">PAID</option>
                      <option value="FAILED">FAILED</option>
                      <option value="REFUNDED">REFUNDED</option>
                    </select>
                  </td>
                  <td>
                    <Link to={`/orders/${o.id}`} className="btn-secondary-nav" style={{ fontWeight: 600, fontSize: '0.8rem' }}>
                      Details ➔
                    </Link>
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

export default AdminPayments;
