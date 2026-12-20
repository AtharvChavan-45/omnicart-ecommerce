const { pool } = require('../db/connection');
const { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHOD, FULFILLMENT_STATUS, SHIPMENT_STATUS } = require('../constants');

/**
 * Create Order using an Atomic MySQL Transaction
 */
const createOrder = async (customerId, { address_id, payment_method = 'card', notes = null }) => {
  if (!address_id) {
    const error = new Error('Shipping address is required to place an order.');
    error.statusCode = 400;
    throw error;
  }

  const validMethods = Object.values(PAYMENT_METHOD);
  if (!validMethods.includes(payment_method)) {
    const error = new Error(`Invalid payment method "${payment_method}". Allowed: ${validMethods.join(', ')}`);
    error.statusCode = 400;
    throw error;
  }

  // 1. Verify address exists and belongs to this customer
  const [addresses] = await pool.query(
    'SELECT * FROM addresses WHERE id = ? AND customer_id = ?',
    [address_id, customerId]
  );
  if (addresses.length === 0) {
    const error = new Error('Selected address was not found.');
    error.statusCode = 404;
    throw error;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 2. Fetch customer cart and active items
    const [carts] = await connection.query('SELECT id FROM cart WHERE customer_id = ?', [customerId]);
    if (carts.length === 0) {
      const error = new Error('Cart is empty.');
      error.statusCode = 400;
      throw error;
    }
    const cartId = carts[0].id;

    // 3. Lock products and cart items for update to prevent overselling race conditions
    const [cartItems] = await connection.query(`
      SELECT ci.id AS cart_item_id, ci.product_id, ci.quantity,
             p.name AS product_name, p.price, p.stock_quantity, p.status AS product_status
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.cart_id = ?
      FOR UPDATE
    `, [cartId]);

    if (cartItems.length === 0) {
      const error = new Error('Your cart is empty. Add products before checking out.');
      error.statusCode = 400;
      throw error;
    }

    // 4. Validate stock & calculate subtotal
    let subtotal = 0;
    for (const item of cartItems) {
      if (item.product_status !== 'active') {
        const error = new Error(`"${item.product_name}" is no longer active.`);
        error.statusCode = 400;
        throw error;
      }
      if (item.quantity > item.stock_quantity) {
        const error = new Error(`Insufficient stock for "${item.product_name}". Available: ${item.stock_quantity}, In cart: ${item.quantity}.`);
        error.statusCode = 400;
        throw error;
      }
      subtotal += parseFloat(item.price) * item.quantity;
    }

    // 5. Calculate charges (standard business logic: tax 5%, shipping free over ₹1000 else ₹99)
    const subtotalFormatted = parseFloat(subtotal.toFixed(2));
    const tax = parseFloat((subtotalFormatted * 0.05).toFixed(2));
    const shippingCharge = subtotalFormatted > 1000 ? 0.00 : 99.00;
    const discount = 0.00;
    const totalAmount = parseFloat((subtotalFormatted + tax + shippingCharge - discount).toFixed(2));

    // 6. Insert Order
    const [orderRes] = await connection.query(`
      INSERT INTO orders 
        (customer_id, address_id, status, subtotal, shipping_charge, tax, discount, total_amount, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      customerId,
      address_id,
      ORDER_STATUS.CONFIRMED, // When placed & payment handled, order is CONFIRMED
      subtotalFormatted,
      shippingCharge,
      tax,
      discount,
      totalAmount,
      notes || null
    ]);
    const orderId = orderRes.insertId;

    // 7. Insert Order Items & decrement inventory
    for (const item of cartItems) {
      const itemTotal = parseFloat((parseFloat(item.price) * item.quantity).toFixed(2));
      await connection.query(`
        INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price)
        VALUES (?, ?, ?, ?, ?)
      `, [orderId, item.product_id, item.quantity, item.price, itemTotal]);

      // Decrement inventory
      await connection.query(`
        UPDATE products 
        SET stock_quantity = stock_quantity - ? 
        WHERE id = ?
      `, [item.quantity, item.product_id]);
    }

    // 8. Create Payment record (Mock payment: 'cod' is PENDING, other methods are PAID)
    const initialPaymentStatus = payment_method === 'cod' ? PAYMENT_STATUS.PENDING : PAYMENT_STATUS.PAID;
    const txnRef = `TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    await connection.query(`
      INSERT INTO payments (order_id, amount, payment_method, payment_status, transaction_reference)
      VALUES (?, ?, ?, ?, ?)
    `, [orderId, totalAmount, payment_method, initialPaymentStatus, txnRef]);

    // 9. Create Fulfillment record
    await connection.query(`
      INSERT INTO fulfillments (order_id, status)
      VALUES (?, ?)
    `, [orderId, FULFILLMENT_STATUS.PENDING]);

    // 10. Create Shipment record
    await connection.query(`
      INSERT INTO shipments (order_id, carrier, tracking_number, status)
      VALUES (?, ?, ?, ?)
    `, [orderId, 'Express Logistics', null, SHIPMENT_STATUS.NOT_SHIPPED]);

    // 11. Clear customer cart
    await connection.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);

    // Commit Transaction
    await connection.commit();

    // Fetch and return the complete order object
    return getOrderDetails(orderId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

/**
 * Fetch detailed order information with items, customer, address, payment, fulfillment, shipment, and returns
 */
const getOrderDetails = async (orderId, customerId = null) => {
  let query = `
    SELECT o.*,
           c.first_name, c.last_name, u.email AS customer_email, u.phone AS customer_phone,
           a.full_name AS address_full_name, a.address_line1, a.address_line2, a.city, a.state, a.pincode, a.country, a.phone AS address_phone
    FROM orders o
    JOIN customers c ON o.customer_id = c.id
    JOIN users u ON c.user_id = u.id
    JOIN addresses a ON o.address_id = a.id
    WHERE o.id = ?
  `;
  const params = [orderId];

  if (customerId) {
    query += ' AND o.customer_id = ?';
    params.push(customerId);
  }

  const [orders] = await pool.query(query, params);
  if (orders.length === 0) {
    const error = new Error('Order not found.');
    error.statusCode = 404;
    throw error;
  }

  const order = orders[0];

  // 1. Order Items
  const [items] = await pool.query(`
    SELECT oi.*, p.name AS product_name, p.image_url, p.sku
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
  `, [orderId]);

  // 2. Payment details
  const [payments] = await pool.query('SELECT * FROM payments WHERE order_id = ?', [orderId]);

  // 3. Fulfillment details
  const [fulfillments] = await pool.query('SELECT * FROM fulfillments WHERE order_id = ?', [orderId]);

  // 4. Shipment details
  const [shipments] = await pool.query('SELECT * FROM shipments WHERE order_id = ?', [orderId]);

  // 5. Return details if any
  const [returns] = await pool.query(`
    SELECT r.*, ri.order_item_id, ri.quantity AS return_quantity, ri.reason AS item_return_reason
    FROM \`returns\` r
    LEFT JOIN return_items ri ON r.id = ri.return_id
    WHERE r.order_id = ?
  `, [orderId]);

  return {
    ...order,
    items,
    payment: payments[0] || null,
    fulfillment: fulfillments[0] || null,
    shipment: shipments[0] || null,
    returns: returns.length > 0 ? returns : []
  };
};

/**
 * Fetch orders for a specific customer or all orders for Admin
 */
const getOrders = async ({ customerId = null, status = null, page = 1, limit = 10 }) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  const params = [];

  if (customerId) {
    conditions.push('o.customer_id = ?');
    params.push(customerId);
  }

  if (status && status !== 'all') {
    conditions.push('o.status = ?');
    params.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // Count
  const [countRes] = await pool.query(`SELECT COUNT(*) AS total FROM orders o ${whereClause}`, params);
  const total = countRes[0].total;

  // List
  const selectQuery = `
    SELECT o.*,
           c.first_name, c.last_name, u.email AS customer_email,
           p.payment_status, p.payment_method,
           f.status AS fulfillment_status,
           s.status AS shipment_status, s.tracking_number,
           (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS total_items
    FROM orders o
    JOIN customers c ON o.customer_id = c.id
    JOIN users u ON c.user_id = u.id
    LEFT JOIN payments p ON o.id = p.order_id
    LEFT JOIN fulfillments f ON o.id = f.order_id
    LEFT JOIN shipments s ON o.id = s.order_id
    ${whereClause}
    ORDER BY o.order_date DESC
    LIMIT ? OFFSET ?
  `;
  const [orders] = await pool.query(selectQuery, [...params, limitNum, offset]);

  // Fetch product items and images for all returned orders
  if (orders.length > 0) {
    const orderIds = orders.map((o) => o.id);
    const [allItems] = await pool.query(`
      SELECT oi.id, oi.order_id, oi.product_id, oi.quantity, oi.unit_price, oi.total_price,
             p.name AS product_name, p.image_url, p.sku
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id IN (?)
    `, [orderIds]);

    const itemsByOrderId = {};
    for (const item of allItems) {
      if (!itemsByOrderId[item.order_id]) {
        itemsByOrderId[item.order_id] = [];
      }
      itemsByOrderId[item.order_id].push(item);
    }

    for (const o of orders) {
      o.items = itemsByOrderId[o.id] || [];
      o.primary_image = o.items[0]?.image_url || null;
    }
  }

  return {
    orders,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  };
};

/**
 * Update order status (Admin)
 */
const updateOrderStatus = async (orderId, newStatus) => {
  const validStatuses = Object.values(ORDER_STATUS);
  if (!validStatuses.includes(newStatus)) {
    const error = new Error(`Invalid status "${newStatus}". Allowed: ${validStatuses.join(', ')}`);
    error.statusCode = 400;
    throw error;
  }

  const [existing] = await pool.query('SELECT status FROM orders WHERE id = ?', [orderId]);
  if (existing.length === 0) {
    const error = new Error('Order not found.');
    error.statusCode = 404;
    throw error;
  }

  await pool.query('UPDATE orders SET status = ? WHERE id = ?', [newStatus, orderId]);
  return getOrderDetails(orderId);
};

/**
 * Public order tracking lookup by Order ID
 */
const trackOrderPublic = async (orderId) => {
  const cleanId = String(orderId).replace(/[^0-9]/g, '');
  if (!cleanId) {
    const error = new Error('Invalid order identifier.');
    error.statusCode = 400;
    throw error;
  }

  const [orders] = await pool.query(`
    SELECT o.id, o.order_date, o.status, o.total_amount,
           a.city, a.state, a.pincode,
           p.payment_status, p.payment_method,
           f.status AS fulfillment_status,
           s.carrier, s.tracking_number, s.status AS shipment_status, s.estimated_delivery, s.shipped_at, s.delivered_at
    FROM orders o
    JOIN addresses a ON o.address_id = a.id
    LEFT JOIN payments p ON o.id = p.order_id
    LEFT JOIN fulfillments f ON o.id = f.order_id
    LEFT JOIN shipments s ON o.id = s.order_id
    WHERE o.id = ?
  `, [cleanId]);

  if (orders.length === 0) {
    const error = new Error(`Order #${orderId} was not found. Please verify your Order ID.`);
    error.statusCode = 404;
    throw error;
  }

  const order = orders[0];

  const [items] = await pool.query(`
    SELECT oi.id, oi.quantity, oi.unit_price, oi.total_price, p.name AS product_name, p.image_url
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
  `, [cleanId]);

  order.items = items;
  return order;
};

module.exports = {
  createOrder,
  getOrderDetails,
  getOrders,
  updateOrderStatus,
  trackOrderPublic
};
