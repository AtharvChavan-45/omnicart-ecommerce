import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export const OrderDetails = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { isAdmin } = useAuth();

  // Return modal state
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  // Mock payment state
  const [paying, setPaying] = useState(false);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/orders/${id}`);
      if (res.data?.success) {
        setOrder(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not fetch order details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderDetails();
  }, [id]);

  const handleRequestReturn = async (e) => {
    e.preventDefault();
    if (!returnReason.trim()) {
      alert('Please specify a reason for the return.');
      return;
    }

    setSubmittingReturn(true);
    try {
      const res = await api.post('/returns', {
        order_id: order.id,
        reason: returnReason.trim()
      });

      if (res.data?.success) {
        alert('Return request submitted successfully. Our support and warehouse team will review it.');
        setShowReturnModal(false);
        setReturnReason('');
        await fetchOrderDetails();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit return request.');
    } finally {
      setSubmittingReturn(false);
    }
  };

  const handleMockPay = async () => {
    setPaying(true);
    try {
      const res = await api.post('/payments/mock-pay', {
        order_id: order.id,
        payment_method: 'card'
      });
      if (res.data?.success) {
        alert('Payment simulated successfully!');
        await fetchOrderDetails();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Payment simulation failed.');
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-screen" style={{ height: '400px' }}>
          <div className="spinner"></div>
          <p>Loading order lifecycle data...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <h2>Order Not Found</h2>
        <p style={{ color: 'var(--text-muted)', margin: '1rem 0' }}>{error}</p>
        <Link to="/orders" className="btn-primary-nav">
          Back to Orders
        </Link>
      </div>
    );
  }

  // Lifecycle Progression Step Calculation
  const lifecycleSteps = [
    { label: 'Order Placed', active: true },
    { label: 'Confirmed', active: ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'RETURN_REQUESTED', 'RETURNED'].includes(order.status) },
    { label: 'Processing', active: ['PROCESSING', 'SHIPPED', 'DELIVERED', 'RETURN_REQUESTED', 'RETURNED'].includes(order.status) },
    { label: 'Shipped', active: ['SHIPPED', 'DELIVERED', 'RETURN_REQUESTED', 'RETURNED'].includes(order.status) },
    { label: 'Delivered', active: ['DELIVERED', 'RETURN_REQUESTED', 'RETURNED'].includes(order.status) }
  ];

  const isReturnEligible =
    order.status === 'DELIVERED' &&
    (!order.returns || !order.returns.some((r) => r.status !== 'REJECTED'));

  return (
    <div className="container">
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            <Link to="/orders" style={{ color: 'var(--primary)' }}>← Back to Orders</Link>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.35rem' }}>
            Order #{order.id} Lifecycle Overview
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <StatusBadge status={order.status} type="order" />
          {isReturnEligible && !isAdmin && (
            <button
              onClick={() => setShowReturnModal(true)}
              style={{ background: '#f3e8ff', color: '#7e22ce', padding: '0.5rem 1rem', borderRadius: '6px', fontWeight: 600, fontSize: '0.85rem' }}
            >
              🔄 Request Return
            </button>
          )}
        </div>
      </div>

      {/* Visual Order Lifecycle Step Tracker */}
      <div className="order-lifecycle-tracker">
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
          Order Progress Tracker
        </h3>
        <div className="lifecycle-steps">
          {lifecycleSteps.map((step, idx) => (
            <div key={idx} className="lifecycle-step">
              <div className={`step-node ${step.active ? 'active' : ''}`}>
                {step.active ? '✓' : idx + 1}
              </div>
              <div className={`step-label ${step.active ? 'active' : ''}`}>
                {step.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        {/* Customer & Address Details */}
        <div className="cart-card">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>
            📍 Shipping & Customer Information
          </h3>
          <div style={{ fontSize: '0.9rem', lineHeight: '1.6' }}>
            <div><strong>Recipient:</strong> {order.address_full_name || `${order.first_name} ${order.last_name}`}</div>
            <div><strong>Email:</strong> {order.customer_email}</div>
            <div><strong>Phone:</strong> {order.address_phone || order.customer_phone}</div>
            <div style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>
              {order.address_line1}, {order.address_line2 ? `${order.address_line2}, ` : ''}
              <br />
              {order.city}, {order.state} - {order.pincode}, {order.country}
            </div>
            {order.notes && (
              <div style={{ marginTop: '0.75rem', background: '#f8fafc', padding: '0.5rem', borderRadius: '4px', fontSize: '0.85rem' }}>
                <strong>Customer Note:</strong> {order.notes}
              </div>
            )}
          </div>
        </div>

        {/* Payment Management Status */}
        <div className="cart-card">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>
            💳 Payment Details
          </h3>
          <div style={{ fontSize: '0.9rem', lineHeight: '1.6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <span>Payment Status:</span>
              <StatusBadge status={order.payment?.payment_status} type="payment" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <span>Method:</span>
              <strong style={{ textTransform: 'uppercase' }}>{order.payment?.payment_method || 'N/A'}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <span>Transaction Ref:</span>
              <span style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{order.payment?.transaction_reference || 'Pending'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
              <span>Paid Amount:</span>
              <strong style={{ fontSize: '1.05rem', color: 'var(--primary)' }}>₹{Number(order.total_amount).toLocaleString('en-IN')}</strong>
            </div>

            {order.payment?.payment_status === 'PENDING' && !isAdmin && (
              <button
                className="btn-checkout"
                style={{ marginTop: '1rem', padding: '0.5rem' }}
                onClick={handleMockPay}
                disabled={paying}
              >
                {paying ? 'Processing...' : '💳 Simulate Instant Mock Payment'}
              </button>
            )}
          </div>
        </div>

        {/* Fulfillment & Logistics */}
        <div className="cart-card">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>
            🚚 Fulfillment & Logistics
          </h3>
          <div style={{ fontSize: '0.9rem', lineHeight: '1.6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <span>Fulfillment Stage:</span>
              <StatusBadge status={order.fulfillment?.status} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <span>Logistics Status:</span>
              <StatusBadge status={order.shipment?.status} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <span>Carrier:</span>
              <strong>{order.shipment?.carrier || 'Standard Express'}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <span>Tracking Number:</span>
              <strong style={{ fontFamily: 'monospace', color: order.shipment?.tracking_number ? 'var(--primary)' : 'var(--text-muted)' }}>
                {order.shipment?.tracking_number || 'Awaiting dispatch'}
              </strong>
            </div>
            {order.shipment?.estimated_delivery && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                <span>Est. Delivery:</span>
                <span>{new Date(order.shipment.estimated_delivery).toLocaleDateString('en-IN')}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Return Request Record (if any) */}
      {order.returns && order.returns.length > 0 && (
        <div className="cart-card" style={{ marginBottom: '2rem', borderLeft: '4px solid #a855f7' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem', color: '#7e22ce' }}>
            🔄 Active Return Information
          </h3>
          <div style={{ fontSize: '0.9rem', lineHeight: '1.6' }}>
            <div><strong>Return Status:</strong> <StatusBadge status={order.returns[0].status} /></div>
            <div><strong>Reason:</strong> {order.returns[0].reason}</div>
            <div><strong>Requested At:</strong> {new Date(order.returns[0].requested_at).toLocaleString('en-IN')}</div>
            {order.returns[0].approved_at && (
              <div><strong>Approved At:</strong> {new Date(order.returns[0].approved_at).toLocaleString('en-IN')}</div>
            )}
            {order.returns[0].completed_at && (
              <div><strong>Refund Completed At:</strong> {new Date(order.returns[0].completed_at).toLocaleString('en-IN')}</div>
            )}
          </div>
        </div>
      )}

      {/* Order Items Table */}
      <div className="cart-card">
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1.25rem' }}>
          Ordered Items ({order.items?.length || 0})
        </h3>
        <table className="cart-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Unit Price</th>
              <th>Quantity</th>
              <th>Line Total</th>
            </tr>
          </thead>
          <tbody>
            {order.items?.map((it) => (
              <tr key={it.id}>
                <td>
                  <div className="cart-product-cell">
                    <img
                      src={it.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
                      alt={it.product_name}
                      className="cart-thumbnail"
                    />
                    <div>
                      <div style={{ fontWeight: 600 }}>{it.product_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SKU: {it.sku}</div>
                    </div>
                  </div>
                </td>
                <td>₹{Number(it.unit_price).toLocaleString('en-IN')}</td>
                <td>{it.quantity}</td>
                <td style={{ fontWeight: 700 }}>₹{Number(it.total_price).toLocaleString('en-IN')}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pricing Summary Footprint */}
        <div style={{ maxWidth: '320px', marginLeft: 'auto', marginTop: '1.5rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
          <div className="summary-row">
            <span>Subtotal</span>
            <span>₹{Number(order.subtotal).toLocaleString('en-IN')}</span>
          </div>
          <div className="summary-row">
            <span>GST Tax</span>
            <span>₹{Number(order.tax).toLocaleString('en-IN')}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span>{Number(order.shipping_charge) === 0 ? 'FREE' : `₹${order.shipping_charge}`}</span>
          </div>
          <div className="summary-row summary-total">
            <span>Final Paid Total</span>
            <span>₹{Number(order.total_amount).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* Request Return Modal */}
      {showReturnModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Request Order Return</h3>
              <button onClick={() => setShowReturnModal(false)} style={{ background: 'none', fontSize: '1.25rem' }}>✕</button>
            </div>
            <form onSubmit={handleRequestReturn}>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                Please state the reason for requesting a return for Order #{order.id}. Returns are processed after warehouse inspection.
              </p>
              <div className="form-group">
                <label>Reason for Return *</label>
                <textarea
                  required
                  rows="3"
                  className="form-input"
                  placeholder="e.g. Received incorrect size or color, defective component, damaged packaging..."
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn-secondary-nav" onClick={() => setShowReturnModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-nav" disabled={submittingReturn}>
                  {submittingReturn ? 'Submitting...' : 'Confirm Return Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderDetails;
