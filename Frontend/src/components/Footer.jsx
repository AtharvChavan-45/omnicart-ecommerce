import React from 'react';
import { Link } from 'react-router-dom';

export const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-top-strip">
        <div className="footer-top-container">
          <div className="footer-benefit">
            <span className="benefit-icon">🚀</span>
            <div>
              <strong>Express Delivery</strong>
              <p>Ships within 24 hours nationwide</p>
            </div>
          </div>
          <div className="footer-benefit">
            <span className="benefit-icon">🛡️</span>
            <div>
              <strong>100% Genuine Guarantee</strong>
              <p>Direct from verified brand partners</p>
            </div>
          </div>
          <div className="footer-benefit">
            <span className="benefit-icon">💳</span>
            <div>
              <strong>Secure Transactions</strong>
              <p>PCI-DSS compliant encrypted checkout</p>
            </div>
          </div>
          <div className="footer-benefit">
            <span className="benefit-icon">🔄</span>
            <div>
              <strong>7-Day Return Policy</strong>
              <p>Easy self-service pickup & refund</p>
            </div>
          </div>
        </div>
      </div>

      <div className="footer-container">
        <div className="footer-col brand-col">
          <div className="footer-brand">
            <span className="brand-icon">⚡</span>
            <span className="brand-name">OmniCart</span>
          </div>
          <p className="footer-desc">
            India's premier digital marketplace delivering state-of-the-art consumer electronics, audio gear, apparel, and lifestyle essentials.
          </p>
          <div className="social-links-row">
            <span>🌐 omnicart.store</span>
            <span>📞 1800-200-8800</span>
            <span>✉️ support@omnicart.com</span>
          </div>
        </div>

        <div className="footer-col">
          <h4>Customer Care</h4>
          <ul>
            <li><Link to="/products">Browse All Products</Link></li>
            <li><Link to="/track-order">Track Your Shipment</Link></li>
            <li><Link to="/returns">Returns & Refunds</Link></li>
            <li><Link to="/addresses">Manage Delivery Addresses</Link></li>
            <li><Link to="/profile">Account Settings</Link></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Product Categories</h4>
          <ul>
            <li><Link to="/products?category_id=1">Laptops & Computers</Link></li>
            <li><Link to="/products?category_id=2">Noise-Cancelling Audio</Link></li>
            <li><Link to="/products?category_id=3">Urban Apparel & Fashion</Link></li>
            <li><Link to="/products?category_id=5">Sneakers & Footwear</Link></li>
            <li><Link to="/products?category_id=4">Smart Home & Lighting</Link></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Payment & Trust</h4>
          <p className="footer-desc">
            We support all major payment networks for instantaneous checkout:
          </p>
          <div className="payment-badges-row">
            <span className="pay-badge">VISA</span>
            <span className="pay-badge">Mastercard</span>
            <span className="pay-badge">UPI</span>
            <span className="pay-badge">RuPay</span>
            <span className="pay-badge">Net Banking</span>
          </div>
          <div className="admin-quick-link-box">
            <span>Staff / Operations Login:</span>
            <Link to="/login" className="footer-admin-link">
              Admin Console ➔
            </Link>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 OmniCart Technologies Private Limited. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
