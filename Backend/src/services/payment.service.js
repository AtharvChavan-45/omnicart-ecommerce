const { pool } = require('../db/connection');
const { PAYMENT_STATUS, PAYMENT_METHOD } = require('../constants');

/**
 * Get payment record by order ID
 */
const getPaymentByOrderId = async (orderId, customerId = null) => {
  let query = `
    SELECT p.*, o.total_amount, o.status AS order_status
    FROM payments p
    JOIN orders o ON p.order_id = o.id
    WHERE p.order_id = ?
  `;
  const params = [orderId];

  if (customerId !== null) {
    query += ' AND o.customer_id = ?';
    params.push(customerId);
  }

  const [payments] = await pool.query(query, params);

  if (payments.length === 0) {
    const error = new Error('Payment record not found for this order.');
    error.statusCode = 404;
    throw error;
  }

  return payments[0];
};

/**
 * Update payment status (Admin)
 */
const updatePaymentStatus = async (paymentId, { payment_status, transaction_reference }) => {
  const validStatuses = Object.values(PAYMENT_STATUS);
  if (!validStatuses.includes(payment_status)) {
    const error = new Error(`Invalid payment status "${payment_status}". Allowed: ${validStatuses.join(', ')}`);
    error.statusCode = 400;
    throw error;
  }

  const [existing] = await pool.query('SELECT * FROM payments WHERE id = ?', [paymentId]);
  if (existing.length === 0) {
    const error = new Error('Payment record not found.');
    error.statusCode = 404;
    throw error;
  }

  const updates = ['payment_status = ?'];
  const params = [payment_status];

  if (transaction_reference) {
    updates.push('transaction_reference = ?');
    params.push(transaction_reference);
  }

  params.push(paymentId);
  await pool.query(`UPDATE payments SET ${updates.join(', ')} WHERE id = ?`, params);

  const [updated] = await pool.query('SELECT * FROM payments WHERE id = ?', [paymentId]);
  return updated[0];
};

/**
 * Mock payment processor (Simulate online card/UPI payment)
 */
const processMockPayment = async (orderId, { payment_method = 'upi' }, customerId = null) => {
  const validMethods = Object.values(PAYMENT_METHOD);
  if (!validMethods.includes(payment_method)) {
    const error = new Error(`Invalid payment method "${payment_method}". Allowed: ${validMethods.join(', ')}`);
    error.statusCode = 400;
    throw error;
  }

  let query = `
    SELECT p.*
    FROM payments p
    JOIN orders o ON p.order_id = o.id
    WHERE p.order_id = ?
  `;
  const params = [orderId];

  if (customerId !== null) {
    query += ' AND o.customer_id = ?';
    params.push(customerId);
  }

  const [payments] = await pool.query(query, params);
  if (payments.length === 0) {
    const error = new Error('No payment record found for this order.');
    error.statusCode = 404;
    throw error;
  }

  const payment = payments[0];
  if (payment.payment_status === PAYMENT_STATUS.PAID || payment.payment_status === PAYMENT_STATUS.REFUNDED) {
    const error = new Error(`Payment cannot be processed because its current status is "${payment.payment_status}".`);
    error.statusCode = 400;
    throw error;
  }

  const txnRef = `MOCK-TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  await pool.query(
    'UPDATE payments SET payment_status = ?, payment_method = ?, transaction_reference = ? WHERE id = ?',
    [PAYMENT_STATUS.PAID, payment_method, txnRef, payment.id]
  );

  const [updated] = await pool.query('SELECT * FROM payments WHERE id = ?', [payment.id]);
  return updated[0];
};

module.exports = {
  getPaymentByOrderId,
  updatePaymentStatus,
  processMockPayment
};
