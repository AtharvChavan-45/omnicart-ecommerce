import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);
      if (user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate(from === '/login' ? '/' : from, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const fillCustomerDemo = () => {
    setEmail('customer@ecommerce.com');
    setPassword('Customer@123');
    setError('');
  };

  const fillAdminDemo = () => {
    setEmail('admin@ecommerce.com');
    setPassword('Admin@123');
    setError('');
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="auth-card-header">
          <div className="auth-logo-badge">⚡</div>
          <h1 className="auth-card-title">Welcome Back</h1>
          <p className="auth-card-desc">
            Sign in to access your orders, saved addresses, and express checkout.
          </p>
        </div>

        {error && (
          <div className="auth-error-alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              required
              className="form-input"
              placeholder="you@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              required
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn-auth-submit"
            disabled={loading}
          >
            {loading ? 'Verifying...' : 'Sign In ➔'}
          </button>
        </form>

        {/* Quick Test Accounts for Instant Evaluation */}
        <div className="quick-access-section">
          <div className="quick-access-title">
            Quick Test Account Autofill
          </div>
          <div className="quick-access-buttons">
            <button
              type="button"
              className="btn-quick-fill customer"
              onClick={fillCustomerDemo}
            >
              👤 Customer Account
            </button>
            <button
              type="button"
              className="btn-quick-fill admin"
              onClick={fillAdminDemo}
            >
              🛡️ Admin Account
            </button>
          </div>
        </div>

        <div className="auth-card-footer">
          Don't have an account yet?{' '}
          <Link to="/register" className="auth-link">
            Create an Account
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
