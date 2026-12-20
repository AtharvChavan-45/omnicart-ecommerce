const { pool } = require('../db/connection');
const { SHIPMENT_STATUS, ORDER_STATUS } = require('../constants');

/**
 * Get all shipments (Admin)
 */
const getAllShipments = async ({ status = null }) => {
  let query = `
    SELECT s.*, o.order_date, o.total_amount, o.status AS order_status,
           c.first_name, c.last_name, u.email AS customer_email,
           a.city, a.state, a.pincode
    FROM shipments s
    JOIN orders o ON s.order_id = o.id
    JOIN customers c ON o.customer_id = c.id
    JOIN users u ON c.user_id = u.id
    JOIN addresses a ON o.address_id = a.id
  `;
  const params = [];

  if (status && status !== 'all') {
    query += ' WHERE s.status = ?';
    params.push(status);
  }

  query += ' ORDER BY s.updated_at DESC';

  const [shipments] = await pool.query(query, params);
  return shipments;
};

/**
 * Get shipment by order ID
 */
const getShipmentByOrderId = async (orderId, customerId = null) => {
  let query = `
    SELECT s.*, o.status AS order_status
    FROM shipments s
    JOIN orders o ON s.order_id = o.id
    WHERE s.order_id = ?
  `;
  const params = [orderId];

  if (customerId !== null) {
    query += ' AND o.customer_id = ?';
    params.push(customerId);
  }

  const [rows] = await pool.query(query, params);

  if (rows.length === 0) {
    const error = new Error('Shipment record not found for this order.');
    error.statusCode = 404;
    throw error;
  }
  return rows[0];
};

/**
 * Create or assign shipment info (Admin)
 */
const createShipment = async ({ order_id, carrier, tracking_number, estimated_delivery }) => {
  const [orders] = await pool.query('SELECT id FROM orders WHERE id = ?', [order_id]);
  if (orders.length === 0) {
    const error = new Error('Order not found.');
    error.statusCode = 404;
    throw error;
  }

  const [existing] = await pool.query('SELECT id FROM shipments WHERE order_id = ?', [order_id]);
  if (existing.length > 0) {
    return updateShipment(existing[0].id, { carrier, tracking_number, estimated_delivery });
  }

  const [result] = await pool.query(`
    INSERT INTO shipments (order_id, carrier, tracking_number, status, estimated_delivery)
    VALUES (?, ?, ?, ?, ?)
  `, [order_id, carrier || null, tracking_number || null, SHIPMENT_STATUS.READY_TO_SHIP, estimated_delivery || null]);

  const [created] = await pool.query('SELECT * FROM shipments WHERE id = ?', [result.insertId]);
  return created[0];
};

/**
 * Update shipment information & tracking (Admin)
 */
const updateShipment = async (shipmentId, data) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.query('SELECT * FROM shipments WHERE id = ?', [shipmentId]);
    if (existing.length === 0) {
      const error = new Error('Shipment record not found.');
      error.statusCode = 404;
      throw error;
    }

    const shipment = existing[0];
    const updates = [];
    const params = [];

    if (data.carrier !== undefined) {
      updates.push('carrier = ?');
      params.push(data.carrier ? data.carrier.trim() : null);
    }

    if (data.tracking_number !== undefined) {
      updates.push('tracking_number = ?');
      params.push(data.tracking_number ? data.tracking_number.trim() : null);
    }

    if (data.estimated_delivery !== undefined) {
      updates.push('estimated_delivery = ?');
      params.push(data.estimated_delivery || null);
    }

    if (data.status !== undefined) {
      const validStatuses = Object.values(SHIPMENT_STATUS);
      if (!validStatuses.includes(data.status)) {
        const error = new Error(`Invalid shipment status "${data.status}". Allowed: ${validStatuses.join(', ')}`);
        error.statusCode = 400;
        throw error;
      }
      updates.push('status = ?');
      params.push(data.status);

      // Update timestamps depending on status
      if (data.status === SHIPMENT_STATUS.SHIPPED && !shipment.shipped_at) {
        updates.push('shipped_at = NOW()');
        // Also update primary order status to SHIPPED
        await connection.query('UPDATE orders SET status = ? WHERE id = ?', [ORDER_STATUS.SHIPPED, shipment.order_id]);
      }

      if (data.status === SHIPMENT_STATUS.DELIVERED && !shipment.delivered_at) {
        updates.push('delivered_at = NOW()');
        // Also update primary order status to DELIVERED
        await connection.query('UPDATE orders SET status = ? WHERE id = ?', [ORDER_STATUS.DELIVERED, shipment.order_id]);
        // Also mark fulfillment COMPLETED if not already
        await connection.query("UPDATE fulfillments SET status = 'COMPLETED' WHERE order_id = ?", [shipment.order_id]);
      }
    }

    if (updates.length > 0) {
      params.push(shipmentId);
      await connection.query(`UPDATE shipments SET ${updates.join(', ')} WHERE id = ?`, params);
    }

    await connection.commit();
    const [updated] = await pool.query('SELECT * FROM shipments WHERE id = ?', [shipmentId]);
    return updated[0];
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

module.exports = {
  getAllShipments,
  getShipmentByOrderId,
  createShipment,
  updateShipment
};
