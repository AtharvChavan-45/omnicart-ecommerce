import React, { useEffect, useState } from 'react';
import api from '../services/api';

export const Addresses = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const initialForm = {
    type: 'shipping',
    full_name: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
    phone: '',
    is_default: false
  };
  const [formData, setFormData] = useState(initialForm);

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      const res = await api.get('/customers/addresses');
      if (res.data?.success) {
        setAddresses(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load addresses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData(initialForm);
    setShowModal(true);
  };

  const openEditModal = (addr) => {
    setEditingId(addr.id);
    setFormData({
      type: addr.type,
      full_name: addr.full_name,
      address_line1: addr.address_line1,
      address_line2: addr.address_line2 || '',
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      phone: addr.phone,
      is_default: !!addr.is_default
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/customers/addresses/${editingId}`, formData);
      } else {
        await api.post('/customers/addresses', formData);
      }
      setShowModal(false);
      await fetchAddresses();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save address.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this address?')) return;
    try {
      await api.delete(`/customers/addresses/${id}`);
      await fetchAddresses();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete address.');
    }
  };

  const handleSetDefault = async (addr) => {
    try {
      await api.put(`/customers/addresses/${addr.id}`, { is_default: true });
      await fetchAddresses();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to set default.');
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-screen" style={{ height: '350px' }}>
          <div className="spinner"></div>
          <p>Loading your saved addresses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>
          Manage Delivery Addresses ({addresses.length})
        </h1>
        <button className="btn-primary-nav" onClick={openAddModal}>
          + Add New Address
        </button>
      </div>

      {addresses.length === 0 ? (
        <div style={{ background: '#ffffff', padding: '3rem', textAlign: 'center', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '3rem' }}>📍</span>
          <h3 style={{ marginTop: '1rem' }}>No Saved Addresses</h3>
          <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 1.5rem' }}>
            Add an address for fast, hassle-free checkout.
          </p>
          <button className="btn-primary-nav" onClick={openAddModal}>
            Add Your First Address
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px, 100%), 1fr))', gap: '1.25rem' }}>
          {addresses.map((a) => (
            <div
              key={a.id}
              style={{
                background: '#ffffff',
                border: a.is_default ? '2px solid var(--primary)' : '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                padding: '1.5rem',
                boxShadow: 'var(--shadow)',
                position: 'relative',
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{a.full_name}</h3>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--primary)', fontWeight: 600 }}>
                    {a.type} address
                  </span>
                </div>
                {a.is_default ? (
                  <span className="status-badge badge-success">DEFAULT</span>
                ) : (
                  <button
                    onClick={() => handleSetDefault(a)}
                    style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'none' }}
                  >
                    Set as Default
                  </button>
                )}
              </div>

              <div style={{ fontSize: '0.9rem', color: 'var(--text-main)', lineHeight: '1.5', marginBottom: '1rem', flex: 1 }}>
                {a.address_line1}
                {a.address_line2 && <div>{a.address_line2}</div>}
                <div>{a.city}, {a.state} - {a.pincode}</div>
                <div style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>📞 Phone: {a.phone}</div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                <button
                  onClick={() => openEditModal(a)}
                  style={{ background: 'none', color: 'var(--primary)', fontWeight: 600, fontSize: '0.85rem' }}
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(a.id)}
                  style={{ background: 'none', color: '#ef4444', fontWeight: 600, fontSize: '0.85rem' }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Address Modal */}
      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                {editingId ? 'Edit Address' : 'Add New Address'}
              </h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', fontSize: '1.25rem' }}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Address Type</label>
                <select
                  className="form-input"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  <option value="shipping">Shipping</option>
                  <option value="billing">Billing</option>
                </select>
              </div>
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Phone Number *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Address Line 1 *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={formData.address_line1}
                  onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Address Line 2</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.address_line2}
                  onChange={(e) => setFormData({ ...formData, address_line2: e.target.value })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))', gap: '1rem' }}>
                <div className="form-group">
                  <label>City *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>State *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Pincode *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={formData.pincode}
                  onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.is_default}
                    onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                  />
                  Set as default address
                </label>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn-secondary-nav" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-nav">
                  {editingId ? 'Update Address' : 'Save Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Addresses;
