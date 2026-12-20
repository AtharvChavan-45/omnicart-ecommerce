import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';

export const ProductDetails = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);

  const { addToCart } = useCart();
  const { isAuthenticated, isAdmin } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/products/${id}`);
        if (res.data?.success) {
          setProduct(res.data.data);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Product not found');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const handleIncrement = () => {
    if (product && quantity < product.stock_quantity) {
      setQuantity((prev) => prev + 1);
    }
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      setQuantity((prev) => prev - 1);
    }
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (isAdmin) {
      alert('Administrators cannot purchase items. Please log in as a customer.');
      return;
    }

    setAdding(true);
    const res = await addToCart(product.id, quantity);
    setAdding(false);

    if (res.success) {
      alert(`Added ${quantity} item(s) to your cart!`);
    } else {
      alert(res.message);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-screen" style={{ height: '400px' }}>
          <div className="spinner"></div>
          <p>Loading product details...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <h2>Product Not Found</h2>
        <p style={{ color: 'var(--text-muted)', margin: '1rem 0' }}>{error}</p>
        <Link to="/products" className="btn-primary-nav">
          Back to Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      {/* Breadcrumb */}
      <div style={{ marginBottom: '1.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        <Link to="/" style={{ color: 'var(--text-muted)' }}>Home</Link> /{' '}
        <Link to="/products" style={{ color: 'var(--text-muted)' }}>Products</Link> /{' '}
        <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{product.name}</span>
      </div>

      <div className="product-details-container">
        {/* Gallery */}
        <div className="details-gallery">
          <img
            src={product.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
            alt={product.name}
            className="details-image"
          />
        </div>

        {/* Info & Purchase */}
        <div className="details-info">
          <span className="product-category-tag">{product.category_name}</span>
          <h1 className="details-title">{product.name}</h1>
          <div className="details-sku">SKU: {product.sku}</div>

          <div className="details-price">
            ₹{Number(product.price).toLocaleString('en-IN')}
          </div>

          <p className="details-desc">{product.description}</p>

          <div className="stock-indicator">
            {product.stock_quantity > 0 ? (
              <span className="stock-in">
                ● In Stock ({product.stock_quantity} units available)
              </span>
            ) : (
              <span className="stock-out">● Currently Out of Stock</span>
            )}
          </div>

          {product.stock_quantity > 0 && (
            <div style={{ marginTop: 'auto' }}>
              <div className="quantity-selector">
                <span style={{ fontWeight: 600, fontSize: '0.9rem', marginRight: '0.5rem' }}>Quantity:</span>
                <button className="qty-btn" onClick={handleDecrement} disabled={quantity <= 1}>
                  -
                </button>
                <div className="qty-display">{quantity}</div>
                <button
                  className="qty-btn"
                  onClick={handleIncrement}
                  disabled={quantity >= product.stock_quantity}
                >
                  +
                </button>
              </div>

              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <button
                  className="btn-details-add"
                  onClick={handleAddToCart}
                  disabled={adding}
                  style={{ flex: 1 }}
                >
                  {adding ? 'Adding...' : '🛒 Add to Shopping Cart'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  style={{
                    padding: '0.95rem 1.25rem',
                    borderRadius: 'var(--radius)',
                    border: '1.5px solid var(--border)',
                    background: isInWishlist(product.id) ? '#fef2f2' : '#ffffff',
                    color: isInWishlist(product.id) ? '#ef4444' : 'var(--text-main)',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.95rem'
                  }}
                  title={isInWishlist(product.id) ? 'Remove from Wishlist' : 'Save to Wishlist'}
                >
                  <span>{isInWishlist(product.id) ? '❤️' : '🤍'}</span>
                  <span>{isInWishlist(product.id) ? 'Saved' : 'Wishlist'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;
