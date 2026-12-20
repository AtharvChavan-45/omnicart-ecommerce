import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export const Profile = () => {
  const { user, updateUserProfile } = useAuth();
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'M'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/customers/profile');
        if (res.data?.success) {
          const d = res.data.data;
          setProfile({
            name: d.name || '',
            email: d.email || '',
            phone: d.phone || '',
            first_name: d.first_name || '',
            last_name: d.last_name || '',
            date_of_birth: d.date_of_birth ? d.date_of_birth.substring(0, 10) : '',
            gender: d.gender || 'M'
          });
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const res = await api.put('/customers/profile', profile);
      if (res.data?.success) {
        setMsg('Profile updated successfully!');
        updateUserProfile({ name: profile.name, phone: profile.phone });
      }
    } catch (err) {
      setMsg(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-screen" style={{ height: '350px' }}>
          <div className="spinner"></div>
          <p>Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '850px', margin: '2rem auto', padding: '0 1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
            My Customer Account
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginTop: '0.25rem', margin: 0 }}>
            Manage your personal profile, contact information, and security preferences.
          </p>
        </div>
        <Link to="/orders" className="btn-hero-primary" style={{ padding: '0.75rem 1.4rem', fontSize: '0.95rem', fontWeight: 700, borderRadius: 'var(--radius)', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
          📦 View My Orders & Purchase History →
        </Link>
      </div>

      <div className="cart-card" style={{ padding: '2.25rem', boxShadow: 'var(--shadow-md)', borderRadius: 'var(--radius-lg)' }}>
        {msg && (
          <div style={{ background: '#dcfce7', color: '#15803d', padding: '0.85rem 1.25rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', fontWeight: 600, fontSize: '0.92rem', border: '1px solid #86efac' }}>
            ✓ {msg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: '1.25rem' }}>
            <div className="form-group">
              <label style={{ fontWeight: 600 }}>First Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="First Name"
                value={profile.first_name}
                onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label style={{ fontWeight: 600 }}>Last Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="Last Name"
                value={profile.last_name}
                onChange={(e) => setProfile({ ...profile, last_name: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label style={{ fontWeight: 600 }}>Full Display Name *</label>
            <input
              type="text"
              required
              className="form-input"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label style={{ fontWeight: 600 }}>Email Address</label>
            <input
              type="email"
              disabled
              className="form-input"
              value={profile.email}
              style={{ background: '#f1f5f9', cursor: 'not-allowed', color: 'var(--text-muted)' }}
            />
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>Email cannot be changed directly</span>
          </div>

          <div className="form-group">
            <label style={{ fontWeight: 600 }}>Phone Number</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. 9898989898"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: '1.25rem' }}>
            <div className="form-group">
              <label style={{ fontWeight: 600 }}>Date of Birth</label>
              <input
                type="date"
                className="form-input"
                value={profile.date_of_birth}
                onChange={(e) => setProfile({ ...profile, date_of_birth: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label style={{ fontWeight: 600 }}>Gender</label>
              <select
                className="form-input"
                value={profile.gender}
                onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
              >
                <option value="M">Male</option>
                <option value="F">Female</option>
                <option value="O">Other</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-start' }}>
            <button
              type="submit"
              className="btn-checkout"
              style={{ width: 'auto', minWidth: '220px', padding: '0.85rem 1.75rem', fontSize: '1rem', cursor: 'pointer', borderRadius: 'var(--radius)' }}
              disabled={saving}
            >
              {saving ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;
