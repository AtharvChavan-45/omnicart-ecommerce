const { pool } = require('../db/connection');
const { RETURN_STATUS, ORDER_STATUS, PAYMENT_STATUS } = require('../constants');

/**
 * Customer requests a return for an order
 */
const requestReturn = async (customerId, { order_id, reason, items }) => {
  if (!order_id || !reason) {
    const error = new Error('Order ID and return reason are required.');
    error.statusCode = 400;
    throw error;
  }

  // Verify order exists and belongs to this customer
  const [orders] = await pool.query('SELECT * FROM orders WHERE id = ? AND customer_id = ?', [order_id, customerId]);
  if (orders.length === 0) {
    const error = new Error('Order not found or does not belong to you.');
    error.statusCode = 404;
    throw error;
  }

  const order = orders[0];

  // Return eligibility: Order must be DELIVERED to request a return
  if (order.status !== ORDER_STATUS.DELIVERED) {
    const error = new Error(`Returns can only be requested for DELIVERED orders. Current order status: "${order.status}".`);
    error.statusCode = 400;
    throw error;
  }

  // Check if active return already exists for this order
  const [existingReturns] = await pool.query(
    'SELECT id, status FROM `returns` WHERE order_id = ? AND status NOT IN (?, ?)',
    [order_id, RETURN_STATUS.REJECTED, RETURN_STATUS.COMPLETED]
  );
  if (existingReturns.length > 0) {
    const error = new Error('An active return request is already in progress for this order.');
    error.statusCode = 400;
    throw error;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Insert into returns table
    const [returnRes] = await connection.query(`
      INSERT INTO \`returns\` (order_id, customer_id, reason, status, requested_at)
      VALUES (?, ?, ?, ?, NOW())
    `, [order_id, customerId, reason.trim(), RETURN_STATUS.REQUESTED]);
    const returnId = returnRes.insertId;

    // 2. Fetch order items to populate return items
    const [orderItems] = await connection.query('SELECT id, quantity FROM order_items WHERE order_id = ?', [order_id]);

    if (items && Array.isArray(items) && items.length > 0) {
      for (const item of items) {
        await connection.query(`
          INSERT INTO return_items (return_id, order_item_id, quantity, reason)
          VALUES (?, ?, ?, ?)
        `, [returnId, item.order_item_id, item.quantity || 1, item.reason || reason]);
      }
    } else {
      // Default: request return for all items in order
      for (const oi of orderItems) {
        await connection.query(`
          INSERT INTO return_items (return_id, order_item_id, quantity, reason)
          VALUES (?, ?, ?, ?)
        `, [returnId, oi.id, oi.quantity, reason]);
      }
    }

    // 3. Update order status to RETURN_REQUESTED
    await connection.query('UPDATE orders SET status = ? WHERE id = ?', [ORDER_STATUS.RETURN_REQUESTED, order_id]);

    await connection.commit();
    return getReturnById(returnId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

/**
 * Get return request details
 */
const getReturnById = async (returnId, customerId = null) => {
  let query = `
    SELECT r.*,
           o.order_date, o.total_amount, o.status AS order_status,
           c.first_name, c.last_name, u.email AS customer_email, u.phone AS customer_phone
    FROM \`returns\` r
    JOIN orders o ON r.order_id = o.id
    JOIN customers c ON r.customer_id = c.id
    JOIN users u ON c.user_id = u.id
    WHERE r.id = ?
  `;
  const params = [returnId];

  if (customerId) {
    query += ' AND r.customer_id = ?';
    params.push(customerId);
  }

  const [rows] = await pool.query(query, params);
  if (rows.length === 0) {
    const error = new Error('Return request not found.');
    error.statusCode = 404;
    throw error;
  }

  const returnData = rows[0];

  const [items] = await pool.query(`
    SELECT ri.*, p.name AS product_name, p.image_url, oi.unit_price, oi.total_price
    FROM return_items ri
    JOIN order_items oi ON ri.order_item_id = oi.id
    JOIN products p ON oi.product_id = p.id
    WHERE ri.return_id = ?
  `, [returnId]);

  returnData.items = items;
  return returnData;
};

/**
 * Get all return requests (Customer sees own, Admin sees all)
 */
const getReturns = async ({ customerId = null, status = null }) => {
  let query = `
    SELECT r.*,
           o.order_date, o.total_amount,
           c.first_name, c.last_name, u.email AS customer_email,
           (SELECT COUNT(*) FROM return_items ri WHERE ri.return_id = r.id) AS item_count
    FROM \`returns\` r
    JOIN orders o ON r.order_id = o.id
    JOIN customers c ON r.customer_id = c.id
    JOIN users u ON c.user_id = u.id
  `;
  const conditions = [];
  const params = [];

  if (customerId) {
    conditions.push('r.customer_id = ?');
    params.push(customerId);
  }

  if (status && status !== 'all') {
    conditions.push('r.status = ?');
    params.push(status);
  }

  if (conditions.length > 0) {
    query += ` WHERE ${conditions.join(' AND ')}`;
  }

  query += ' ORDER BY r.requested_at DESC';

  const [returns] = await pool.query(query, params);
  return returns;
};

/**
 * Update return status & process refund (Admin)
 */
const updateReturnStatus = async (returnId, newStatus) => {
  const validStatuses = Object.values(RETURN_STATUS);
  if (!validStatuses.includes(newStatus)) {
    const error = new Error(`Invalid return status "${newStatus}". Allowed: ${validStatuses.join(', ')}`);
    error.statusCode = 400;
    throw error;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.query('SELECT * FROM `returns` WHERE id = ?', [returnId]);
    if (existing.length === 0) {
      const error = new Error('Return request not found.');
      error.statusCode = 404;
      throw error;
    }

    const returnRecord = existing[0];
    const updates = ['status = ?'];
    const params = [newStatus];

    if (newStatus === RETURN_STATUS.APPROVED && !returnRecord.approved_at) {
      updates.push('approved_at = NOW()');
    }

    if (newStatus === RETURN_STATUS.REFUNDED || newStatus === RETURN_STATUS.COMPLETED) {
      updates.push('completed_at = NOW()');

      // Update payment record to REFUNDED
      await connection.query(
        'UPDATE payments SET payment_status = ? WHERE order_id = ?',
        [PAYMENT_STATUS.REFUNDED, returnRecord.order_id]
      );

      // Update order status to RETURNED
      await connection.query(
        'UPDATE orders SET status = ? WHERE id = ?',
        [ORDER_STATUS.RETURNED, returnRecord.order_id]
      );
    } else if (newStatus === RETURN_STATUS.REJECTED) {
      // Revert order status back to DELIVERED
      await connection.query(
        'UPDATE orders SET status = ? WHERE id = ?',
        [ORDER_STATUS.DELIVERED, returnRecord.order_id]
      );
    }

    params.push(returnId);
    await connection.query(`UPDATE \`returns\` SET ${updates.join(', ')} WHERE id = ?`, params);

    await connection.commit();
    return getReturnById(returnId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

module.exports = {
  requestReturn,
  getReturnById,
  getReturns,
  updateReturnStatus
};
