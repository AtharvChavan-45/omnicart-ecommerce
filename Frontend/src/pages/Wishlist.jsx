import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export const Wishlist = () => {
  const { wishlist, removeFromWishlist, clearWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleMoveToCart = async (product) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (isAdmin) {
      alert('Administrators cannot purchase items.');
      return;
    }
    const res = await addToCart(product.id, 1);
    if (res.success) {
      removeFromWishlist(product.id);
      alert(`Moved "${product.name}" to your cart!`);
    } else {
      alert(res.message);
    }
  };

  if (wishlist.length === 0) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <span style={{ fontSize: '4rem' }}>❤️</span>
        <h2 style={{ margin: '1rem 0 0.5rem' }}>Your Wishlist is Empty</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
          Explore our collection and click the heart icon on any item to save it here for later.
        </p>
        <Link to="/products" className="btn-hero-primary">
          Explore Products
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>My Saved Wishlist</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {wishlist.length} item{wishlist.length > 1 ? 's' : ''} saved for later
          </p>
        </div>
        <button
          onClick={clearWishlist}
          style={{ background: 'none', color: '#ef4444', fontWeight: 600, fontSize: '0.85rem' }}
        >
          Clear Wishlist
        </button>
      </div>

      <div className="products-grid">
        {wishlist.map((p) => (
          <div key={p.id} className="product-card">
            <div className="product-image-container">
              <img
                src={p.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
                alt={p.name}
                className="product-image"
              />
              <button
                type="button"
                className="btn-wishlist-active"
                onClick={() => removeFromWishlist(p.id)}
                title="Remove from Wishlist"
              >
                ❤️
              </button>
            </div>

            <div className="product-card-body">
              <span className="product-category-tag">{p.category_name}</span>
              <Link to={`/products/${p.id}`} className="product-name">
                {p.name}
              </Link>
              <div className="product-card-footer">
                <span className="product-price">₹{Number(p.price).toLocaleString('en-IN')}</span>
                <button
                  className="btn-add-cart"
                  onClick={() => handleMoveToCart(p)}
                  disabled={p.stock_quantity <= 0}
                >
                  {p.stock_quantity > 0 ? 'Move to Cart ➔' : 'Out of Stock'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Wishlist;
