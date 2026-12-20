import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export const Cart = () => {
  const { cart, totalItems, subtotal, updateQuantity, removeItem, clearCart, addToCart, cartHistory, loading } = useCart();
  const [pastOrders, setPastOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [reorderingId, setReorderingId] = useState(null);
  const [cartSuccessMsg, setCartSuccessMsg] = useState('');
  const navigate = useNavigate();

  // Fetch purchase history to display on Cart page
  useEffect(() => {
    const fetchPurchaseHistory = async () => {
      try {
        setLoadingOrders(true);
        const res = await api.get('/orders');
        if (res.data?.success) {
          setPastOrders(res.data.data.orders || []);
        }
      } catch (err) {
        console.error('Failed to load past orders on Cart page:', err);
      } finally {
        setLoadingOrders(false);
      }
    };

    fetchPurchaseHistory();
  }, []);

  const handleBuyAgain = async (productId) => {
    setReorderingId(productId);
    const res = await addToCart(productId, 1);
    setReorderingId(null);
    if (res.success) {
      setCartSuccessMsg('✓ Product re-added to your active cart!');
      setTimeout(() => setCartSuccessMsg(''), 3000);
    } else {
      alert(res.message);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-screen" style={{ height: '350px' }}>
          <div className="spinner"></div>
          <p>Loading your cart & purchase history...</p>
        </div>
      </div>
    );
  }

  const items = cart?.items || [];
  const tax = parseFloat((subtotal * 0.05).toFixed(2));
  const shipping = subtotal > 1000 ? 0.00 : 99.00;
  const grandTotal = parseFloat((subtotal + tax + shipping).toFixed(2));

  return (
    <div className="container">
      {cartSuccessMsg && (
        <div style={{ background: '#dcfce7', color: '#15803d', padding: '0.85rem 1.25rem', borderRadius: 'var(--radius)', marginBottom: '1.5rem', fontWeight: 700, fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>{cartSuccessMsg}</span>
          <button onClick={() => setCartSuccessMsg('')} style={{ background: 'none', color: '#15803d', fontWeight: 800 }}>✕</button>
        </div>
      )}

      {/* Main Cart Section */}
      {items.length === 0 ? (
        <div className="cart-card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem', marginBottom: '2.5rem' }}>
          <div style={{ width: '70px', height: '70px', background: '#eff6ff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="21" r="1"></circle>
              <circle cx="20" cy="21" r="1"></circle>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
          </div>
          <h2 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
            Your Shopping Cart is Empty
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', marginBottom: '1.75rem', maxWidth: '500px', margin: '0 auto 1.75rem' }}>
            Browse our catalog, or re-order from your previous purchase history below.
          </p>
          <Link to="/products" className="btn-hero-primary" style={{ display: 'inline-block', padding: '0.85rem 2rem', fontSize: '1.05rem' }}>
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <h1 style={{ fontSize: '1.95rem', fontWeight: 800 }}>
              Shopping Cart ({totalItems} items)
            </h1>
            <button
              onClick={clearCart}
              style={{ background: '#fee2e2', color: '#b91c1c', fontWeight: 700, fontSize: '0.92rem', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)' }}
            >
              🗑️ Clear Active Cart
            </button>
          </div>

          <div className="cart-layout" style={{ marginBottom: '3rem' }}>
            {/* Cart Line Items Table */}
            <div className="cart-card">
              <table className="cart-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Quantity</th>
                    <th>Total</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="cart-product-cell">
                          <img
                            src={item.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
                            alt={item.product_name}
                            className="cart-thumbnail"
                          />
                          <div>
                            <Link to={`/products/${item.product_id}`} style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '1.05rem' }}>
                              {item.product_name}
                            </Link>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                              SKU: {item.sku}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                        ₹{Number(item.price).toLocaleString('en-IN')}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <button
                            className="qty-btn"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            aria-label="Decrease quantity"
                          >
                            -
                          </button>
                          <span style={{ minWidth: '30px', textAlign: 'center', fontWeight: 800, fontSize: '1.05rem' }}>
                            {item.quantity}
                          </span>
                          <button
                            className="qty-btn"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            disabled={item.quantity >= item.stock_quantity}
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--primary)' }}>
                        ₹{Number(item.total_price).toLocaleString('en-IN')}
                      </td>
                      <td>
                        <button
                          onClick={() => removeItem(item.id)}
                          style={{ background: 'none', color: '#ef4444', fontSize: '1.25rem', padding: '0.25rem' }}
                          title="Remove item"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cart Summary & Checkout */}
            <div className="cart-summary-box">
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '1.25rem' }}>
                Order Summary
              </h3>

              <div className="summary-row">
                <span>Items Subtotal</span>
                <span style={{ fontWeight: 700 }}>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="summary-row">
                <span>GST Tax (5%)</span>
                <span>₹{tax.toLocaleString('en-IN')}</span>
              </div>
              <div className="summary-row">
                <span>Shipping</span>
                <span style={{ color: shipping === 0 ? '#15803d' : 'inherit', fontWeight: shipping === 0 ? 800 : 'normal' }}>
                  {shipping === 0 ? 'FREE' : `₹${shipping}`}
                </span>
              </div>
              <div className="summary-row summary-total">
                <span>Estimated Total</span>
                <span style={{ color: 'var(--primary)', fontWeight: 900 }}>₹{grandTotal.toLocaleString('en-IN')}</span>
              </div>

              <button
                className="btn-checkout"
                onClick={() => navigate('/checkout')}
                style={{ fontSize: '1.1rem', padding: '1rem', fontWeight: 800 }}
              >
                Proceed to Checkout ({totalItems} items) →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Section 1: Previous Orders & Purchase History */}
      <section style={{ marginTop: '3rem', borderTop: '2px solid var(--border)', paddingTop: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span>📦</span> Purchase History & Recent Orders
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
              All orders previously placed with your account are preserved and trackable below.
            </p>
          </div>
          <Link to="/orders" className="btn-hero-primary" style={{ padding: '0.6rem 1.25rem', fontSize: '0.95rem', fontWeight: 700 }}>
            View All Orders ({pastOrders.length}) →
          </Link>
        </div>

        {loadingOrders ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
            <p style={{ color: 'var(--text-muted)' }}>Retrieving your order history...</p>
          </div>
        ) : pastOrders.length === 0 ? (
          <div className="cart-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No past orders placed yet. Orders confirmed at checkout will appear here permanently.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '1.25rem' }}>
            {pastOrders.slice(0, 4).map((order) => (
              <div
                key={order.id}
                className="cart-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '1.5rem',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  transition: 'transform 0.2s ease',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
                    <div>
                      <span style={{ fontWeight: 800, fontSize: '1.15rem' }}>Order #{order.id}</span>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {new Date(order.order_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <StatusBadge status={order.status} type="order" />
                      <StatusBadge status={order.payment_status} type="payment" />
                    </div>
                  </div>

                  {order.items && order.items.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', margin: '0.85rem 0', background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                      <img
                        src={order.items[0].image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
                        alt={order.items[0].product_name}
                        style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border)', background: '#ffffff' }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {order.items[0].product_name}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                          Qty: <strong>{order.items[0].quantity}</strong> {order.items.length > 1 && `• +${order.items.length - 1} more items`}
                        </div>
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Total Amount Paid:</span>
                    <strong style={{ color: 'var(--primary)', fontSize: '1.15rem' }}>₹{Number(order.total_amount).toLocaleString('en-IN')}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
                  <Link
                    to={`/orders/${order.id}`}
                    className="btn-hero-primary"
                    style={{ flex: 1, textAlign: 'center', padding: '0.65rem 0.75rem', fontSize: '0.92rem', fontWeight: 700 }}
                  >
                    Track Order
                  </Link>
                  <button
                    type="button"
                    onClick={() => order.items?.[0] && handleBuyAgain(order.items[0].product_id)}
                    className="btn-secondary-nav"
                    style={{ flex: 1, textAlign: 'center', padding: '0.65rem 0.75rem', fontSize: '0.92rem', fontWeight: 700, border: '1px solid var(--border)' }}
                  >
                    Buy Again
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Persistent Section 2: Cart History (Previously Added & Saved Items) */}
      {cartHistory.length > 0 && (
        <section style={{ marginTop: '3rem', borderTop: '2px solid var(--border)', paddingTop: '2.5rem', marginBottom: '3rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span>🕒</span> Cart History (Previously Added Items)
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                Items you previously explored or placed in cart, preserved for 1-click reordering.
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.5rem' }}>
            {cartHistory.map((item) => (
              <div
                key={item.product_id}
                className="cart-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  padding: '1.25rem',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  transition: 'all 0.2s ease'
                }}
              >
                <img
                  src={item.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
                  alt={item.product_name}
                  style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', background: '#f8fafc' }}
                />
                <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.35rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.product_name}
                </h4>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary)', marginBottom: '1rem' }}>
                  ₹{Number(item.price).toLocaleString('en-IN')}
                </div>
                <button
                  type="button"
                  onClick={() => handleBuyAgain(item.product_id)}
                  className="btn-hero-primary"
                  disabled={reorderingId === item.product_id}
                  style={{ width: '100%', padding: '0.65rem', fontSize: '0.95rem', fontWeight: 700, marginTop: 'auto' }}
                >
                  {reorderingId === item.product_id ? 'Adding...' : '+ Add Back to Cart'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default Cart;
