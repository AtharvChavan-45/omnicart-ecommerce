import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';

const HERO_SLIDES = [
  {
    id: 1,
    tag: '⚡ LIMITED TIME FESTIVE DEALS',
    title: 'Mega Electronics Carnival',
    subtitle: 'Unleash flagship power. Ultra-Retina displays, next-gen processors & fast charging smartphones.',
    discountBadge: 'FLAT 40% OFF',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=1000',
    link: '/products?category_id=1',
    cta: 'Shop Electronics Now ➔',
    bgGradient: 'linear-gradient(135deg, #091e3a 0%, #1e3a8a 100%)'
  },
  {
    id: 2,
    tag: '🎧 STUDIO SOUND DROP',
    title: 'AcousticMax Pro Series',
    subtitle: 'Immersive Spatial Audio with active noise cancellation and 40-hour all-day battery life.',
    discountBadge: 'SAVE UP TO ₹5,000',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1000',
    link: '/products?category_id=2',
    cta: 'Experience Audio Deals ➔',
    bgGradient: 'linear-gradient(135deg, #2e1065 0%, #581c87 100%)'
  },
  {
    id: 3,
    tag: '👟 ATHLETIC SNEAKER REVOLUTION',
    title: 'Velocity Pro Running Footwear',
    subtitle: 'Engineered breathable mesh with dual-density high-energy responsive foam cushioning.',
    discountBadge: 'SPECIAL PRICE ₹5,999',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1000',
    link: '/products?category_id=5',
    cta: 'Explore Sneakers ➔',
    bgGradient: 'linear-gradient(135deg, #831843 0%, #9f1239 100%)'
  },
  {
    id: 4,
    tag: '🏠 SMART WORKSPACE UPGRADE',
    title: 'Ergonomic Workstation Haven',
    subtitle: 'Dynamic lumbar support chairs, 4K USB-C monitors & ambient intelligent Nordic lighting.',
    discountBadge: 'UP TO 35% OFF',
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=1000',
    link: '/products?category_id=4',
    cta: 'Upgrade Your Desk ➔',
    bgGradient: 'linear-gradient(135deg, #064e3b 0%, #065f46 100%)'
  }
];

export const Home = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [dealsOfDay, setDealsOfDay] = useState([]);
  const [loading, setLoading] = useState(true);

  // Live Countdown Timer for Deal of the Day
  const [timeLeft, setTimeLeft] = useState({ hours: 9, minutes: 42, seconds: 18 });

  const { addToCart } = useCart();
  const { isAuthenticated, isAdmin } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const navigate = useNavigate();

  // Slide rotation
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // Countdown timer tick
  useEffect(() => {
    const countdown = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: 59, seconds: 59 };
        if (prev.hours > 0) return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return { hours: 12, minutes: 0, seconds: 0 };
      });
    }, 1000);
    return () => clearInterval(countdown);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catRes, prodRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products?limit=12&sort=newest')
        ]);
        if (catRes.data?.success) setCategories(catRes.data.data);
        if (prodRes.data?.success) {
          const prods = prodRes.data.data.products;
          setFeaturedProducts(prods);
          setDealsOfDay(prods.slice(0, 4));
        }
      } catch (err) {
        console.error('Failed to load home data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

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

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const slide = HERO_SLIDES[currentSlide];

  return (
    <div className="home-page-wrapper">
      {/* 3-4 Sliding Deals Interactive Hero Carousel */}
      <section className="hero-slider-section">
        <div className="hero-slider-container" style={{ background: slide.bgGradient }}>
          {/* Slide Text Content */}
          <div className="hero-slide-info">
            <div className="slide-badge-row">
              <span className="hero-deal-pill">{slide.tag}</span>
              <span className="hero-discount-pill">{slide.discountBadge}</span>
            </div>
            <h1 className="hero-slide-title" style={{ color: '#ffffff' }}>{slide.title}</h1>
            <p className="hero-slide-desc">{slide.subtitle}</p>
            <div className="hero-slide-cta-row">
              <Link to={slide.link} className="btn-hero-deal-cta">
                {slide.cta}
              </Link>
              <Link to="/products" className="btn-hero-browse-cta">
                View All Deals
              </Link>
            </div>
          </div>

          {/* Slide Product Imagery */}
          <div className="hero-slide-image-wrapper">
            <img
              src={slide.image}
              alt={slide.title}
              className="hero-slide-image"
              key={slide.id}
            />
          </div>

          {/* Carousel Arrows */}
          <button className="slider-arrow left" onClick={prevSlide} aria-label="Previous Deal">
            ‹
          </button>
          <button className="slider-arrow right" onClick={nextSlide} aria-label="Next Deal">
            ›
          </button>

          {/* Dots Indicator */}
          <div className="slider-dots">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                className={`slider-dot ${idx === currentSlide ? 'active' : ''}`}
                onClick={() => setCurrentSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Main Container Area */}
      <div className="container">
        {/* Deal of the Day Banner with Live Countdown */}
        <section className="flash-deals-strip">
          <div className="flash-deals-header">
            <div className="flash-title-group">
              <span className="flash-fire-icon">🔥</span>
              <div>
                <h2>Deal of the Day</h2>
                <p>Top discounted electronics & essentials ending soon</p>
              </div>
            </div>
            <div className="countdown-box">
              <span className="countdown-label">Ends in:</span>
              <span className="countdown-digits">
                {String(timeLeft.hours).padStart(2, '0')}h : {String(timeLeft.minutes).padStart(2, '0')}m : {String(timeLeft.seconds).padStart(2, '0')}s
              </span>
            </div>
          </div>

          {/* Flash Deals Mini-Grid */}
          <div className="flash-products-grid">
            {dealsOfDay.map((p) => {
              const originalPrice = (p.price * 1.35).toFixed(0);
              return (
                <div key={p.id} className="flash-deal-card">
                  <div className="flash-img-box">
                    <img src={p.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'} alt={p.name} />
                    <span className="flash-save-tag">35% OFF</span>
                  </div>
                  <div className="flash-deal-body">
                    <span className="flash-cat-name">{p.category_name}</span>
                    <Link to={`/products/${p.id}`} className="flash-prod-title">
                      {p.name}
                    </Link>
                    <div className="flash-pricing-row">
                      <span className="flash-current-price">₹{Number(p.price).toLocaleString('en-IN')}</span>
                      <span className="flash-mrp-price">₹{Number(originalPrice).toLocaleString('en-IN')}</span>
                    </div>
                    <button
                      className="btn-flash-add"
                      onClick={() => handleAddToCart(p)}
                      disabled={p.stock_quantity <= 0}
                    >
                      {p.stock_quantity > 0 ? '⚡ Grab Deal' : 'Sold Out'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Shop by Category Showcase */}
        <section className="category-showcase-section">
          <div className="section-header">
            <div>
              <h2 className="section-main-heading">Shop Top Categories</h2>
              <p className="section-sub-heading">Explore handpicked collections across tech, apparel, and lifestyle</p>
            </div>
            <Link to="/products" className="view-all-link">
              View All Categories ➔
            </Link>
          </div>

          <div className="categories-grid-modern">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="category-card-modern"
                onClick={() => navigate(`/products?category_id=${cat.id}`)}
              >
                <div className="cat-img-box">
                  <img
                    src={cat.image_url || 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=800'}
                    alt={cat.name}
                  />
                </div>
                <div className="cat-card-info">
                  <h4 className="cat-title">{cat.name}</h4>
                  <span className="cat-count">{cat.product_count} Products</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Trending & Best Sellers Showcase */}
        <section className="trending-catalog-section">
          <div className="section-header">
            <div>
              <h2 className="section-main-heading">Trending & Best Sellers</h2>
              <p className="section-sub-heading">Highest rated products backed by verified customer reviews</p>
            </div>
            <Link to="/products" className="view-all-link">
              Browse Full Catalog ➔
            </Link>
          </div>

          {loading ? (
            <div className="loading-screen" style={{ height: '300px' }}>
              <div className="spinner"></div>
              <p>Loading trending catalog...</p>
            </div>
          ) : (
            <div className="products-grid">
              {featuredProducts.map((p) => {
                const fakeRating = (4.5 + ((p.id % 5) * 0.1)).toFixed(1);
                const reviewCount = 85 + (p.id * 24);
                const mrp = (p.price * 1.25).toFixed(0);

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
                          ★ {fakeRating} <span className="rating-count">({reviewCount})</span>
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
                          {p.stock_quantity > 0 ? '+ Add to Cart' : 'Sold Out'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Real-world Trust Strip */}
        <section className="trust-badges-strip">
          <div className="trust-item">
            <span className="trust-icon">🚚</span>
            <div>
              <h4>Free Express Delivery</h4>
              <p>On orders above ₹1,000 across all pincodes</p>
            </div>
          </div>
          <div className="trust-item">
            <span className="trust-icon">🔒</span>
            <div>
              <h4>100% Secure Checkout</h4>
              <p>End-to-end encrypted payment processing</p>
            </div>
          </div>
          <div className="trust-item">
            <span className="trust-icon">🔄</span>
            <div>
              <h4>7-Day Easy Returns</h4>
              <p>Hassle-free pickups & guaranteed instant refunds</p>
            </div>
          </div>
          <div className="trust-item">
            <span className="trust-icon">🎧</span>
            <div>
              <h4>Dedicated 24/7 Support</h4>
              <p>Real-time order tracking & prompt assistance</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Home;
