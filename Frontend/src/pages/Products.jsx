import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { getSearchHistory, addSearchHistory, removeSearchHistoryItem } from '../utils/searchHistory';

export const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [recentSearches, setRecentSearches] = useState([]);

  // Filter states
  const categoryId = searchParams.get('category_id') || '';
  const search = searchParams.get('search') || '';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const inStock = searchParams.get('in_stock') === 'true';
  const sort = searchParams.get('sort') || 'newest';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const { addToCart } = useCart();
  const { isAuthenticated, isAdmin } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const navigate = useNavigate();

  // Load categories and search history
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await api.get('/categories');
        if (res.data?.success) setCategories(res.data.data);
      } catch (err) {
        console.error('Error fetching categories:', err);
      }
    };
    loadCategories();
    setRecentSearches(getSearchHistory());
  }, []);

  // Fetch products whenever filters or URL query params change
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set('page', page);
        params.set('limit', 12);
        if (categoryId) params.set('category_id', categoryId);
        if (search) {
          params.set('search', search);
          addSearchHistory(search);
          setRecentSearches(getSearchHistory());
        }
        if (minPrice) params.set('min_price', minPrice);
        if (maxPrice) params.set('max_price', maxPrice);
        if (inStock) params.set('in_stock', 'true');
        if (sort) params.set('sort', sort);

        const res = await api.get(`/products?${params.toString()}`);
        if (res.data?.success) {
          setProducts(res.data.data.products);
          setPagination(res.data.data.pagination);
        }
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [categoryId, search, minPrice, maxPrice, inStock, sort, page]);

  const updateFilter = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handleAddToCart = async (product) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (isAdmin) {
      alert('Administrators cannot purchase items. Please log in as a customer.');
      return;
    }
    const res = await addToCart(product.id, 1);
    if (res.success) {
      alert(`Added "${product.name}" to cart!`);
    } else {
      alert(res.message);
    }
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const handleRemoveHistoryChip = (e, item) => {
    e.stopPropagation();
    const updated = removeSearchHistoryItem(item);
    setRecentSearches(updated);
  };

  return (
    <div className="container">
      {/* Search History Chips Bar on Catalog */}
      {recentSearches.length > 0 && (
        <div className="catalog-search-history-bar">
          <span className="history-bar-label">🕒 Recent Searches:</span>
          <div className="history-bar-chips">
            {recentSearches.map((item, idx) => (
              <span
                key={idx}
                className={`history-bar-chip ${search.toLowerCase() === item.toLowerCase() ? 'active' : ''}`}
                onClick={() => updateFilter('search', item)}
              >
                {item}
                <button
                  type="button"
                  className="chip-del-btn"
                  onClick={(e) => handleRemoveHistoryChip(e, item)}
                  title="Remove"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="catalog-layout">
        {/* Filter Sidebar */}
        <aside className="filter-sidebar">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Filters</h3>
            {(categoryId || search || minPrice || maxPrice || inStock) && (
              <button
                onClick={clearAllFilters}
                style={{ fontSize: '0.8rem', color: 'var(--primary)', background: 'none', fontWeight: 600 }}
              >
                Reset All
              </button>
            )}
          </div>

          {/* Categories Filter */}
          <div className="filter-group">
            <h4 className="filter-title">Categories</h4>
            <ul className="filter-list">
              <li
                className={`filter-item ${!categoryId ? 'active' : ''}`}
                onClick={() => updateFilter('category_id', '')}
              >
                All Categories
              </li>
              {categories.map((c) => (
                <li
                  key={c.id}
                  className={`filter-item ${categoryId === String(c.id) ? 'active' : ''}`}
                  onClick={() => updateFilter('category_id', String(c.id))}
                >
                  {c.name}
                </li>
              ))}
            </ul>
          </div>

          {/* Price Range Filter */}
          <div className="filter-group">
            <h4 className="filter-title">Price Range (₹)</h4>
            <div className="price-inputs">
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => updateFilter('min_price', e.target.value)}
              />
              <span>-</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => updateFilter('max_price', e.target.value)}
              />
            </div>
          </div>

          {/* Availability Filter */}
          <div className="filter-group">
            <h4 className="filter-title">Availability</h4>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => updateFilter('in_stock', e.target.checked ? 'true' : '')}
              />
              In Stock Only
            </label>
          </div>
        </aside>

        {/* Main Products Area */}
        <main>
          <div className="catalog-header">
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                {search ? `Search Results for "${search}"` : 'All Products'}
              </h2>
              <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                Showing {products.length} of {pagination.total} products
              </span>
            </div>

            <div className="catalog-sort">
              <label htmlFor="sort-select" style={{ fontSize: '0.85rem', marginRight: '0.5rem', color: 'var(--text-muted)' }}>Sort by:</label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
              >
                <option value="newest">Newest Arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="loading-screen" style={{ height: '350px' }}>
              <div className="spinner"></div>
              <p>Fetching products...</p>
            </div>
          ) : products.length === 0 ? (
            <div style={{ background: '#ffffff', padding: '3.5rem 2rem', textAlign: 'center', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
              <span style={{ fontSize: '3rem' }}>🔍</span>
              <h3 style={{ marginTop: '1rem', fontSize: '1.25rem' }}>No products match your criteria</h3>
              <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Try adjusting your search query, price range, or category filter.
              </p>
              <button
                onClick={clearAllFilters}
                className="btn-primary-nav"
                style={{ marginTop: '1.25rem' }}
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="products-grid">
                {products.map((p) => {
                  const mrp = (p.price * 1.25).toFixed(0);
                  const fakeRating = (4.5 + ((p.id % 5) * 0.1)).toFixed(1);

                  return (
                    <div key={p.id} className="product-card">
                      <div className="product-image-container">
                        <img
                          src={p.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
                          alt={p.name}
                          className="product-image"
                        />
                        <button
                          type="button"
                          className={`product-wishlist-btn ${isInWishlist(p.id) ? 'active' : ''}`}
                          onClick={() => toggleWishlist(p)}
                          title={isInWishlist(p.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}
                        >
                          {isInWishlist(p.id) ? '❤️' : '🤍'}
                        </button>
                        <span className="product-badge-stock">
                          {p.stock_quantity > 0 ? `${p.stock_quantity} In Stock` : 'Out of Stock'}
                        </span>
                      </div>

                      <div className="product-card-body">
                        <div className="product-card-top-meta">
                          <span className="product-category-tag">{p.category_name}</span>
                          <div className="product-rating-badge">
                            ★ {fakeRating}
                          </div>
                        </div>

                        <Link to={`/products/${p.id}`} className="product-name">
                          {p.name}
                        </Link>

                        <p className="product-desc-snippet">{p.description}</p>

                        <div className="product-card-footer">
                          <div className="price-stack">
                            <span className="product-price">₹{Number(p.price).toLocaleString('en-IN')}</span>
                            <span className="product-mrp-strike">₹{Number(mrp).toLocaleString('en-IN')}</span>
                          </div>

                          <button
                            className="btn-add-cart"
                            onClick={() => handleAddToCart(p)}
                            disabled={p.stock_quantity <= 0}
                          >
                            {p.stock_quantity > 0 ? '+ Add' : 'Sold Out'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination Controls */}
              {pagination.totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="page-btn"
                    disabled={page <= 1}
                    onClick={() => updateFilter('page', String(page - 1))}
                  >
                    « Prev
                  </button>
                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pNum) => (
                    <button
                      key={pNum}
                      className={`page-btn ${pNum === page ? 'active' : ''}`}
                      onClick={() => updateFilter('page', String(pNum))}
                    >
                      {pNum}
                    </button>
                  ))}
                  <button
                    className="page-btn"
                    disabled={page >= pagination.totalPages}
                    onClick={() => updateFilter('page', String(page + 1))}
                  >
                    Next »
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default Products;
