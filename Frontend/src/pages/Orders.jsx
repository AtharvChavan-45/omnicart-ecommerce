import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { useCart } from '../context/CartContext';

export const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reorderingId, setReorderingId] = useState(null);
  const [actionMsg, setActionMsg] = useState('');
  const { addToCart } = useCart();

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.get('/orders');
        if (res.data?.success) {
          setOrders(res.data.data.orders || []);
        }
      } catch (err) {
        console.error('Error fetching orders:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  const handleBuyAgain = async (productId) => {
    setReorderingId(productId);
    const res = await addToCart(productId, 1);
    setReorderingId(null);
    if (res.success) {
      setActionMsg('✓ Item added back to your cart!');
      setTimeout(() => setActionMsg(''), 3000);
    } else {
      alert(res.message);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-screen" style={{ height: '350px' }}>
          <div className="spinner"></div>
          <p>Fetching your orders & package history...</p>
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '5rem 1rem' }}>
        <span style={{ fontSize: '4.5rem' }}>📦</span>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: '1.25rem 0 0.5rem' }}>No Orders Placed Yet</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', marginBottom: '2rem' }}>
          Explore our product catalog and place your first order with instant dispatch.
        </p>
        <Link to="/products" className="btn-hero-primary" style={{ padding: '0.85rem 2rem', fontSize: '1.05rem' }}>
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      {actionMsg && (
        <div style={{ background: '#dcfce7', color: '#15803d', padding: '0.85rem 1.25rem', borderRadius: 'var(--radius)', marginBottom: '1.5rem', fontWeight: 800, fontSize: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{actionMsg}</span>
          <button onClick={() => setActionMsg('')} style={{ background: 'none', color: '#15803d', fontWeight: 800 }}>✕</button>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.1rem', fontWeight: 800, color: 'var(--text-main)' }}>
            My Orders ({orders.length})
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
            Complete history of all purchases, packages, item photos, and delivery statuses.
          </p>
        </div>
        <Link to="/track-order" className="btn-hero-primary" style={{ padding: '0.65rem 1.35rem', fontSize: '0.95rem', fontWeight: 700 }}>
          📦 Instant Track Order
        </Link>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {orders.map((o) => {
          const items = o.items || [];
          return (
            <div
              key={o.id}
              className="cart-card"
              style={{
                padding: '2rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              {/* Order Header Bar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderBottom: '1.5px solid var(--border)', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontWeight: 800, fontSize: '1.35rem', color: 'var(--text-main)' }}>
                      Order #{o.id}
                    </span>
                    <span style={{ fontSize: '0.85rem', background: '#f1f5f9', color: '#475569', padding: '0.2rem 0.6rem', borderRadius: '6px', fontWeight: 700 }}>
                      {items.length} {items.length === 1 ? 'Item' : 'Items'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Placed on {new Date(o.order_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <StatusBadge status={o.status} type="order" />
                  <StatusBadge status={o.payment_status} type="payment" />
                </div>
              </div>

              {/* Ordered Products Section with Product Images */}
              <div style={{ marginBottom: '1.75rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '1rem' }}>
                  Ordered Products ({items.length})
                </h3>

                {items.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.95rem' }}>
                    Standard Catalog Package (1 item)
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {items.map((it) => (
                      <div
                        key={it.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '1.5rem',
                          flexWrap: 'wrap',
                          background: '#f8fafc',
                          padding: '1rem 1.25rem',
                          borderRadius: 'var(--radius)',
                          border: '1px solid var(--border)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                          <img
                            src={it.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
                            alt={it.product_name}
                            style={{
                              width: '84px',
                              height: '84px',
                              objectFit: 'cover',
                              borderRadius: 'var(--radius-sm)',
                              border: '1.5px solid var(--border)',
                              background: '#ffffff',
                              boxShadow: 'var(--shadow-sm)'
                            }}
                          />
                          <div>
                            <Link
                              to={`/products/${it.product_id}`}
                              style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--text-main)', display: 'block', marginBottom: '0.25rem' }}
                            >
                              {it.product_name}
                            </Link>
                            <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                              SKU: <span style={{ fontFamily: 'monospace' }}>{it.sku || 'N/A'}</span> • Qty: <strong>{it.quantity}</strong>
                            </div>
                            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--primary)', marginTop: '0.35rem' }}>
                              ₹{Number(it.unit_price).toLocaleString('en-IN')}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleBuyAgain(it.product_id)}
                          disabled={reorderingId === it.product_id}
                          className="btn-hero-primary"
                          style={{ padding: '0.55rem 1.2rem', fontSize: '0.9rem', fontWeight: 700 }}
                        >
                          {reorderingId === it.product_id ? 'Adding...' : '🛒 Buy Again'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Order Status & Financial Logistics Info */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', fontSize: '0.95rem', marginBottom: '1.5rem' }}>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase' }}>Total Amount Paid</div>
                  <div style={{ fontWeight: 900, fontSize: '1.4rem', color: 'var(--primary)', marginTop: '0.2rem' }}>
                    ₹{Number(o.total_amount).toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase' }}>Fulfillment Status</div>
                  <div style={{ fontWeight: 700, marginTop: '0.3rem' }}>
                    <StatusBadge status={o.fulfillment_status} />
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase' }}>Shipment Logistics</div>
                  <div style={{ fontWeight: 700, marginTop: '0.3rem' }}>
                    <StatusBadge status={o.shipment_status} />
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase' }}>Tracking Number</div>
                  <div style={{ fontWeight: 700, marginTop: '0.3rem', fontFamily: 'monospace', color: o.tracking_number ? 'var(--text-main)' : 'var(--text-light)' }}>
                    {o.tracking_number || 'Awaiting dispatch'}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
                <Link
                  to={`/orders/${o.id}`}
                  className="btn-hero-primary"
                  style={{ fontSize: '0.95rem', padding: '0.75rem 1.5rem', fontWeight: 800 }}
                >
                  View Complete Order Details & Tracking →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Orders;
