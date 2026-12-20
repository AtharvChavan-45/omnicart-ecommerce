import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export const AdminShipments = () => {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingShipment, setEditingShipment] = useState(null);
  const [modalForm, setModalForm] = useState({
    carrier: '',
    tracking_number: '',
    status: 'READY_TO_SHIP',
    estimated_delivery: ''
  });

  const fetchShipments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/shipments');
      if (res.data?.success) {
        setShipments(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load shipments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShipments();
  }, []);

  const openEditModal = (s) => {
    setEditingShipment(s);
    setModalForm({
      carrier: s.carrier || '',
      tracking_number: s.tracking_number || '',
      status: s.status || 'READY_TO_SHIP',
      estimated_delivery: s.estimated_delivery ? s.estimated_delivery.substring(0, 10) : ''
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/shipments/${editingShipment.id}`, modalForm);
      setEditingShipment(null);
      await fetchShipments();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update shipment');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Logistics & Dispatch Management</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Assign carriers, record AWB tracking numbers, and advance transit states to delivered.
        </p>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ height: '350px' }}>
          <div className="spinner"></div>
          <p>Loading logistics data...</p>
        </div>
      ) : (
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order Ref</th>
                <th>Destination</th>
                <th>Carrier</th>
                <th>Tracking Number</th>
                <th>Status</th>
                <th>Est. Delivery</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {shipments.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 700 }}>
                    <Link to={`/orders/${s.order_id}`} style={{ color: 'var(--primary)' }}>
                      Order #{s.order_id}
                    </Link>
                  </td>
                  <td>
                    <div>{s.city}, {s.state}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>PIN: {s.pincode}</div>
                  </td>
                  <td style={{ fontWeight: 600 }}>{s.carrier || 'Unassigned'}</td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, color: s.tracking_number ? 'var(--primary)' : 'var(--text-light)' }}>
                    {s.tracking_number || 'Pending'}
                  </td>
                  <td><StatusBadge status={s.status} /></td>
                  <td>
                    {s.estimated_delivery ? new Date(s.estimated_delivery).toLocaleDateString('en-IN') : '—'}
                  </td>
                  <td>
                    <button
                      onClick={() => openEditModal(s)}
                      className="btn-primary-nav"
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                    >
                      Update Logistics ✏️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Update Shipment Modal */}
      {editingShipment && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                Update Logistics for Order #{editingShipment.order_id}
              </h3>
              <button onClick={() => setEditingShipment(null)} style={{ background: 'none', fontSize: '1.25rem' }}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Carrier Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BlueDart Express, Delhivery, FedEx"
                  className="form-input"
                  value={modalForm.carrier}
                  onChange={(e) => setModalForm({ ...modalForm, carrier: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>AWB / Tracking Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BD-892184918"
                  className="form-input"
                  value={modalForm.tracking_number}
                  onChange={(e) => setModalForm({ ...modalForm, tracking_number: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Shipment Transit Status</label>
                <select
                  className="form-input"
                  value={modalForm.status}
                  onChange={(e) => setModalForm({ ...modalForm, status: e.target.value })}
                >
                  <option value="NOT_SHIPPED">NOT_SHIPPED</option>
                  <option value="READY_TO_SHIP">READY_TO_SHIP</option>
                  <option value="SHIPPED">SHIPPED</option>
                  <option value="IN_TRANSIT">IN_TRANSIT</option>
                  <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
                  <option value="DELIVERED">DELIVERED (Final)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Estimated Delivery Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={modalForm.estimated_delivery}
                  onChange={(e) => setModalForm({ ...modalForm, estimated_delivery: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn-secondary-nav" onClick={() => setEditingShipment(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-nav">
                  Save Logistics Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminShipments;
