import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export const TrackOrder = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const [orderId, setOrderId] = useState(initialId);
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [myRecentOrders, setMyRecentOrders] = useState([]);

  const { isAuthenticated } = useAuth();

  const handleTrack = async (idToTrack) => {
    const targetId = (idToTrack || orderId).trim();
    if (!targetId) {
      setError('Please enter a valid Order ID (e.g. 1, 2, 3)');
      return;
    }

    setLoading(true);
    setError('');
    setOrderData(null);

    try {
      const res = await api.get(`/orders/track/${encodeURIComponent(targetId)}`);
      if (res.data?.success) {
        setOrderData(res.data.data);
        setSearchParams({ id: targetId });
      }
    } catch (err) {
      setError(err.response?.data?.message || `Order #${targetId} was not found. Please verify the ID.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialId) {
      handleTrack(initialId);
    }
  }, [initialId]);

  // If user is authenticated, fetch their recent orders for 1-click tracking
  useEffect(() => {
    if (isAuthenticated) {
      api.get('/orders?limit=4')
        .then((res) => {
          if (res.data?.success) {
            setMyRecentOrders(res.data.data.orders);
          }
        })
        .catch(() => {});
    }
  }, [isAuthenticated]);

  const handleSubmit = (e) => {
    e.preventDefault();
    handleTrack(orderId);
  };

  // Determine stage progression
  const getTimelineStages = (status, shipStatus) => {
    const isCancelled = status === 'CANCELLED';
    const isReturned = ['RETURN_REQUESTED', 'RETURNED'].includes(status);

    return [
      {
        title: 'Order Placed',
        desc: 'Order received & payment authorized',
        done: true,
        current: status === 'PENDING'
      },
      {
        title: 'Confirmed',
        desc: 'Verified by merchant fulfillment center',
        done: ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'RETURN_REQUESTED', 'RETURNED'].includes(status),
        current: status === 'CONFIRMED'
      },
      {
        title: 'Packed & Dispatched',
        desc: 'Handed over to logistics carrier partner',
        done: ['SHIPPED', 'DELIVERED', 'RETURN_REQUESTED', 'RETURNED'].includes(status) || ['SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(shipStatus),
        current: status === 'PROCESSING'
      },
      {
        title: 'In Transit',
        desc: 'On route to destination hub',
        done: ['DELIVERED', 'RETURN_REQUESTED', 'RETURNED'].includes(status) || ['IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(shipStatus),
        current: ['SHIPPED', 'IN_TRANSIT'].includes(shipStatus)
      },
      {
        title: 'Delivered',
        desc: 'Package delivered to recipient address',
        done: status === 'DELIVERED' || shipStatus === 'DELIVERED' || isReturned,
        current: status === 'DELIVERED' && !isReturned
      }
    ];
  };

  return (
    <div className="container" style={{ maxWidth: '1000px', margin: '2rem auto', padding: '0 1.5rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <span style={{ fontSize: '2.5rem' }}>📦</span>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.5rem' }}>
          Live Order Tracking
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Track real-time shipment logistics, delivery timeline, and carrier status.
        </p>
      </div>

      {/* Order Lookup Input Card */}
      <div className="cart-card" style={{ maxWidth: '640px', margin: '0 auto 2.5rem', padding: '1.75rem' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.75rem' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Enter Order ID (e.g. 1, 2, 3)"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            style={{ fontSize: '1rem', padding: '0.75rem 1rem' }}
          />
          <button
            type="submit"
            className="btn-primary-nav"
            style={{ padding: '0.75rem 1.75rem', fontSize: '0.95rem', whiteSpace: 'nowrap' }}
            disabled={loading}
          >
            {loading ? 'Locating...' : 'Track ➔'}
          </button>
        </form>

        {/* Quick Click for Logged In Customer Orders */}
        {myRecentOrders.length > 0 && (
          <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
              Your Recent Orders:
            </span>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              {myRecentOrders.map((ro) => (
                <button
                  key={ro.id}
                  type="button"
                  onClick={() => {
                    setOrderId(String(ro.id));
                    handleTrack(String(ro.id));
                  }}
                  style={{
                    background: '#f1f5f9',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.3rem 0.65rem',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Order #{ro.id} ({ro.status})
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div style={{ marginTop: '1rem', background: '#fef2f2', color: '#b91c1c', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.88rem' }}>
            {error}
          </div>
        )}
      </div>

      {/* Tracking Result View */}
      {orderData && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {/* Top Status Overview Banner */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--border)',
              padding: '1.75rem 2rem',
              boxShadow: 'var(--shadow)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem'
            }}
          >
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Order #{orderData.id} • Placed on {new Date(orderData.order_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </div>
              <h2 style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: '0.25rem' }}>
                Status: {orderData.status}
              </h2>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <StatusBadge status={orderData.status} type="order" />
              <StatusBadge status={orderData.shipment_status || 'NOT_SHIPPED'} />
            </div>
          </div>

          {/* Stepper Timeline Tracker */}
          <div className="cart-card">
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.5rem' }}>
              Shipping Progress
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'relative', paddingLeft: '2rem' }}>
              {getTimelineStages(orderData.status, orderData.shipment_status).map((stage, idx) => (
                <div key={idx} style={{ position: 'relative', display: 'flex', flexDirection: 'column' }}>
                  {/* Step node dot */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '-2rem',
                      top: '2px',
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: stage.done ? '#16a34a' : '#cbd5e1',
                      border: '3px solid #ffffff',
                      boxShadow: '0 0 0 2px ' + (stage.done ? '#16a34a' : '#cbd5e1')
                    }}
                  />
                  <div style={{ fontWeight: stage.done ? 700 : 500, color: stage.done ? 'var(--text-main)' : 'var(--text-muted)', fontSize: '0.95rem' }}>
                    {stage.title}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {stage.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Logistics & Delivery Details */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
            <div className="cart-card">
              <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                🚚 Logistics & Carrier
              </h4>
              <div style={{ fontSize: '0.88rem', lineHeight: '1.6' }}>
                <div><strong>Assigned Carrier:</strong> {orderData.carrier || 'Standard Express Fleet'}</div>
                <div>
                  <strong>Tracking / AWB:</strong>{' '}
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--primary)' }}>
                    {orderData.tracking_number || 'Awaiting dispatch assignment'}
                  </span>
                </div>
                {orderData.estimated_delivery && (
                  <div>
                    <strong>Est. Delivery:</strong> {new Date(orderData.estimated_delivery).toLocaleDateString('en-IN')}
                  </div>
                )}
              </div>
            </div>

            <div className="cart-card">
              <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                📍 Destination
              </h4>
              <div style={{ fontSize: '0.88rem', lineHeight: '1.6' }}>
                <div><strong>City & State:</strong> {orderData.city}, {orderData.state}</div>
                <div><strong>Postal Code:</strong> {orderData.pincode}</div>
                <div style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>
                  Total Paid: <strong style={{ color: 'var(--text-main)' }}>₹{Number(orderData.total_amount).toLocaleString('en-IN')}</strong> ({orderData.payment_status})
                </div>
              </div>
            </div>
          </div>

          {/* Ordered Products in this Shipment */}
          <div className="cart-card">
            <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>
              Items in this Shipment ({orderData.items?.length || 0})
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {orderData.items?.map((it) => (
                <div
                  key={it.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0',
                    borderBottom: '1px solid var(--border-subtle)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img
                      src={it.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
                      alt={it.product_name}
                      style={{ width: '45px', height: '45px', borderRadius: '4px', objectFit: 'cover' }}
                    />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{it.product_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Qty: {it.quantity}</div>
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                    ₹{Number(it.total_price).toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrackOrder;
