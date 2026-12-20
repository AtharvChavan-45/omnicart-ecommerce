const { pool } = require('../db/connection');
const { FULFILLMENT_STATUS } = require('../constants');

/**
 * Get all fulfillments for Admin queue
 */
const getAllFulfillments = async ({ status = null }) => {
  let query = `
    SELECT f.*, o.order_date, o.total_amount, o.status AS order_status,
           c.first_name, c.last_name, u.email AS customer_email,
           (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
    FROM fulfillments f
    JOIN orders o ON f.order_id = o.id
    JOIN customers c ON o.customer_id = c.id
    JOIN users u ON c.user_id = u.id
  `;
  const params = [];

  if (status && status !== 'all') {
    query += ' WHERE f.status = ?';
    params.push(status);
  }

  query += ' ORDER BY f.updated_at DESC';

  const [fulfillments] = await pool.query(query, params);
  return fulfillments;
};

/**
 * Get fulfillment by order ID
 */
const getFulfillmentByOrderId = async (orderId, customerId = null) => {
  let query = `
    SELECT f.*
    FROM fulfillments f
    JOIN orders o ON f.order_id = o.id
    WHERE f.order_id = ?
  `;
  const params = [orderId];

  if (customerId !== null) {
    query += ' AND o.customer_id = ?';
    params.push(customerId);
  }

  const [rows] = await pool.query(query, params);
  if (rows.length === 0) {
    const error = new Error('Fulfillment record not found for this order.');
    error.statusCode = 404;
    throw error;
  }
  return rows[0];
};

/**
 * Update fulfillment status (Admin)
 */
const updateFulfillmentStatus = async (fulfillmentId, newStatus) => {
  const validStatuses = Object.values(FULFILLMENT_STATUS);
  if (!validStatuses.includes(newStatus)) {
    const error = new Error(`Invalid fulfillment status "${newStatus}". Allowed: ${validStatuses.join(', ')}`);
    error.statusCode = 400;
    throw error;
  }

  const [existing] = await pool.query('SELECT * FROM fulfillments WHERE id = ?', [fulfillmentId]);
  if (existing.length === 0) {
    const error = new Error('Fulfillment record not found.');
    error.statusCode = 404;
    throw error;
  }

  await pool.query('UPDATE fulfillments SET status = ? WHERE id = ?', [newStatus, fulfillmentId]);

  // When fulfillment moves to READY_TO_SHIP, update shipment status to READY_TO_SHIP automatically if not already shipped
  if (newStatus === FULFILLMENT_STATUS.READY_TO_SHIP) {
    await pool.query(
      "UPDATE shipments SET status = 'READY_TO_SHIP' WHERE order_id = ? AND status = 'NOT_SHIPPED'",
      [existing[0].order_id]
    );
  }

  const [updated] = await pool.query('SELECT * FROM fulfillments WHERE id = ?', [fulfillmentId]);
  return updated[0];
};

module.exports = {
  getAllFulfillments,
  getFulfillmentByOrderId,
  updateFulfillmentStatus
};
