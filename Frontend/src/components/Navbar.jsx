import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import {
  getSearchHistory,
  addSearchHistory,
  removeSearchHistoryItem,
  clearSearchHistory,
  POPULAR_SEARCHES
} from '../utils/searchHistory';

export const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const { wishlistCount } = useWishlist();

  const [searchTerm, setSearchTerm] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [history, setHistory] = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchBoxRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Load search history whenever focused
  useEffect(() => {
    setHistory(getSearchHistory());
  }, [searchFocused]);

  // Close search popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Update search input if URL has ?search=
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get('search');
    if (q) {
      setSearchTerm(q);
    }
  }, [location.search]);

  const handleExecuteSearch = (query) => {
    const q = (query || searchTerm).trim();
    if (q) {
      addSearchHistory(q);
      setHistory(getSearchHistory());
      setSearchFocused(false);
      setMobileMenuOpen(false);
      navigate(`/products?search=${encodeURIComponent(q)}`);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    handleExecuteSearch(searchTerm);
  };

  const handleRemoveHistoryItem = (e, item) => {
    e.stopPropagation();
    const updated = removeSearchHistoryItem(item);
    setHistory(updated);
  };

  const handleClearAllHistory = (e) => {
    e.stopPropagation();
    clearSearchHistory();
    setHistory([]);
  };

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  return (
    <header className="navbar-wrapper">
      {/* Top Announcement Bar */}
      <div className="top-announcement-bar">
        <div className="announcement-content">
          <span>🔥 <strong>Mega Festive Carnival:</strong> Up to 50% Off Electronics &amp; Wearables</span>
          <span className="announcement-divider announcement-extra">•</span>
          <span className="announcement-extra">🚚 Free Express Shipping over ₹1,000</span>
          <span className="announcement-divider announcement-extra">•</span>
          <span className="announcement-extra">⚡ 7-Day Easy Returns</span>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="navbar-main">
        <div className="navbar-container">
          {/* Brand Logo */}
          <Link to="/" className="navbar-brand" onClick={() => setMobileMenuOpen(false)}>
            <div className="brand-logo-icon">⚡</div>
            <div className="brand-text-group">
              <span className="brand-text">OmniCart</span>
              <span className="brand-subtext">Online Megastore</span>
            </div>
          </Link>

          {/* Real-Time Search Bar with Search History Popover */}
          <div className="navbar-search-container" ref={searchBoxRef}>
            <form className="navbar-search-form" onSubmit={handleFormSubmit}>
              <span className="search-icon-prefix">🔍</span>
              <input
                type="text"
                className="search-input"
                placeholder="Search products, brands, categories..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() => setSearchFocused(true)}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchTerm('')}
                >
                  ✕
                </button>
              )}
              <button type="submit" className="search-submit-btn">
                Search
              </button>
            </form>

            {/* Search History Dropdown Popover */}
            {searchFocused && (
              <div className="search-popover-dropdown">
                {history.length > 0 && (
                  <div className="search-history-section">
                    <div className="search-popover-header">
                      <span>🕒 Recent Searches</span>
                      <button
                        type="button"
                        className="btn-clear-history"
                        onClick={handleClearAllHistory}
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="search-history-chips">
                      {history.map((term, index) => (
                        <div
                          key={index}
                          className="search-history-chip"
                          onClick={() => {
                            setSearchTerm(term);
                            handleExecuteSearch(term);
                          }}
                        >
                          <span className="chip-text">{term}</span>
                          <button
                            type="button"
                            className="chip-remove-btn"
                            onClick={(e) => handleRemoveHistoryItem(e, term)}
                            title="Remove"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Popular Searches */}
                <div className="popular-searches-section">
                  <div className="search-popover-header">
                    <span>🔥 Trending Searches</span>
                  </div>
                  <div className="popular-chips">
                    {POPULAR_SEARCHES.map((pop, idx) => (
                      <span
                        key={idx}
                        className="popular-chip"
                        onClick={() => {
                          setSearchTerm(pop);
                          handleExecuteSearch(pop);
                        }}
                      >
                        {pop}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Core Navigation Links */}
          <nav className={`navbar-actions ${mobileMenuOpen ? 'open' : ''}`}>
            {/* 1. Home */}
            <Link to="/" className="nav-action-link" onClick={() => setMobileMenuOpen(false)}>
              <span className="action-icon">🏠</span>
              <span className="action-label">Home</span>
            </Link>

            {/* 2. Explore Catalog */}
            <Link to="/products" className="nav-action-link" onClick={() => setMobileMenuOpen(false)}>
              <span className="action-icon">🛍️</span>
              <span className="action-label">Catalog</span>
            </Link>

            {/* 3. Track My Order */}
            <Link to="/track-order" className="nav-action-link" onClick={() => setMobileMenuOpen(false)}>
              <span className="action-icon">📦</span>
              <span className="action-label">Track Order</span>
            </Link>

            {/* 4. My Orders / Purchase History */}
            <Link to="/orders" className="nav-action-link" onClick={() => setMobileMenuOpen(false)}>
              <span className="action-icon">📜</span>
              <span className="action-label">My Orders</span>
            </Link>

            {/* 5. Wishlist */}
            <Link to="/wishlist" className="nav-action-link" onClick={() => setMobileMenuOpen(false)}>
              <span className="action-icon-wrapper">
                ❤️
                {wishlistCount > 0 && <span className="nav-count-badge wishlist">{wishlistCount}</span>}
              </span>
              <span className="action-label">Wishlist</span>
            </Link>

            {/* 6. Modern Cart Button */}
            <Link to="/cart" className="nav-cart-btn" onClick={() => setMobileMenuOpen(false)}>
              <span className="cart-icon-wrapper">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
                  <circle cx="9" cy="21" r="1"></circle>
                  <circle cx="20" cy="21" r="1"></circle>
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                </svg>
                {totalItems > 0 && <span className="cart-badge-count">{totalItems}</span>}
              </span>
              <span className="cart-label-text">Cart</span>
            </Link>

            {/* User Auth / Admin */}
            {isAuthenticated ? (
              <>
                {isAdmin ? (
                  <Link to="/admin" className="admin-portal-badge-btn" onClick={() => setMobileMenuOpen(false)}>
                    <span>🛡️</span>
                    <span>Admin</span>
                  </Link>
                ) : (
                  <Link to="/profile" className="nav-action-link" onClick={() => setMobileMenuOpen(false)}>
                    <span className="action-icon">👤</span>
                    <span className="action-label">Account</span>
                  </Link>
                )}

                <button type="button" className="btn-signout" onClick={handleLogout}>
                  Sign Out
                </button>
              </>
            ) : (
              <div className="nav-auth-buttons">
                <Link to="/login" className="btn-signin-nav" onClick={() => setMobileMenuOpen(false)}>
                  Sign In
                </Link>
                <Link to="/register" className="btn-register-nav" onClick={() => setMobileMenuOpen(false)}>
                  Register
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile Right Quick Action Icons & Hamburger Toggle */}
          <div className="mobile-header-controls">
            <Link to="/wishlist" className="mobile-quick-icon" aria-label="Wishlist">
              ❤️
              {wishlistCount > 0 && <span className="mobile-badge-dot">{wishlistCount}</span>}
            </Link>
            <Link to="/cart" className="mobile-quick-icon" aria-label="Cart">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
              {totalItems > 0 && <span className="mobile-badge-dot">{totalItems}</span>}
            </Link>
            <button
              className="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Navigation"
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Header Category Bar */}
      <div className="sub-navbar-categories">
        <div className="sub-navbar-container">
          <Link to="/products" className="subnav-link highlight">⚡ All Products</Link>
          <Link to="/products?category_id=1" className="subnav-link">💻 Electronics</Link>
          <Link to="/products?category_id=2" className="subnav-link">🎧 Audio & Wearables</Link>
          <Link to="/products?category_id=3" className="subnav-link">👕 Fashion & Apparel</Link>
          <Link to="/products?category_id=5" className="subnav-link">👟 Footwear</Link>
          <Link to="/products?category_id=4" className="subnav-link">🏠 Home & Living</Link>
          <Link to="/products?sort=price_asc" className="subnav-link deal-link">🔥 Best Deals under ₹5,000</Link>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
