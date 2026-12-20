const { pool } = require('../db/connection');

/**
 * Get aggregated business analytics and dashboard metrics
 */
const getDashboardStats = async () => {
  // Total Products & Active Products
  const [productStats] = await pool.query(`
    SELECT 
      COUNT(*) AS total_products,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_products,
      SUM(CASE WHEN stock_quantity <= 5 THEN 1 ELSE 0 END) AS low_stock_products
    FROM products
  `);

  // Total Customers
  const [customerStats] = await pool.query('SELECT COUNT(*) AS total_customers FROM customers');

  // Total Orders, Pending Orders & Revenue
  const [orderStats] = await pool.query(`
    SELECT 
      COUNT(*) AS total_orders,
      SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pending_orders,
      SUM(CASE WHEN status = 'PROCESSING' THEN 1 ELSE 0 END) AS processing_orders,
      SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END) AS delivered_orders,
      COALESCE(SUM(CASE WHEN status != 'CANCELLED' THEN total_amount ELSE 0 END), 0) AS total_revenue
    FROM orders
  `);

  // Pending Payments
  const [paymentStats] = await pool.query(`
    SELECT 
      COUNT(*) AS total_payments,
      SUM(CASE WHEN payment_status = 'PENDING' THEN 1 ELSE 0 END) AS pending_payments,
      SUM(CASE WHEN payment_status = 'PAID' THEN 1 ELSE 0 END) AS successful_payments
    FROM payments
  `);

  // Fulfillment queue
  const [fulfillmentStats] = await pool.query(`
    SELECT 
      COUNT(*) AS total_fulfillments,
      SUM(CASE WHEN status IN ('PENDING', 'PROCESSING', 'PACKED') THEN 1 ELSE 0 END) AS orders_in_fulfillment
    FROM fulfillments
  `);

  // Shipment metrics
  const [shipmentStats] = await pool.query(`
    SELECT 
      COUNT(*) AS total_shipments,
      SUM(CASE WHEN status IN ('READY_TO_SHIP', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY') THEN 1 ELSE 0 END) AS active_shipments
    FROM shipments
  `);

  // Returns queue
  const [returnStats] = await pool.query(`
    SELECT 
      COUNT(*) AS total_returns,
      SUM(CASE WHEN status = 'REQUESTED' THEN 1 ELSE 0 END) AS pending_returns
    FROM \`returns\`
  `);

  // Recent 5 Orders
  const [recentOrders] = await pool.query(`
    SELECT o.id, o.order_date, o.status, o.total_amount,
           c.first_name, c.last_name, u.email AS customer_email
    FROM orders o
    JOIN customers c ON o.customer_id = c.id
    JOIN users u ON c.user_id = u.id
    ORDER BY o.order_date DESC
    LIMIT 5
  `);

  return {
    summary: {
      totalProducts: productStats[0].total_products || 0,
      activeProducts: productStats[0].active_products || 0,
      lowStockProducts: productStats[0].low_stock_products || 0,
      totalCustomers: customerStats[0].total_customers || 0,
      totalOrders: orderStats[0].total_orders || 0,
      pendingOrders: orderStats[0].pending_orders || 0,
      processingOrders: orderStats[0].processing_orders || 0,
      deliveredOrders: orderStats[0].delivered_orders || 0,
      revenue: parseFloat(orderStats[0].total_revenue || 0),
      pendingPayments: paymentStats[0].pending_payments || 0,
      ordersInFulfillment: fulfillmentStats[0].orders_in_fulfillment || 0,
      activeShipments: shipmentStats[0].active_shipments || 0,
      pendingReturns: returnStats[0].pending_returns || 0
    },
    recentOrders
  };
};

/**
 * Get customers list with purchase counts and metrics (Admin)
 */
const getCustomers = async ({ search = null, page = 1, limit = 10 }) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (pageNum - 1) * limitNum;

  let whereClause = '';
  const params = [];

  if (search && search.trim() !== '') {
    whereClause = 'WHERE u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?';
    const term = `%${search.trim()}%`;
    params.push(term, term, term);
  }

  const [countRes] = await pool.query(`
    SELECT COUNT(*) AS total
    FROM customers c
    JOIN users u ON c.user_id = u.id
    ${whereClause}
  `, params);
  const total = countRes[0].total;

  const selectQuery = `
    SELECT c.id, c.user_id, c.first_name, c.last_name, c.created_at,
           u.name, u.email, u.phone, u.is_active,
           (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS total_orders,
           COALESCE((SELECT SUM(o.total_amount) FROM orders o WHERE o.customer_id = c.id AND o.status != 'CANCELLED'), 0) AS total_spent
    FROM customers c
    JOIN users u ON c.user_id = u.id
    ${whereClause}
    ORDER BY c.created_at DESC
    LIMIT ? OFFSET ?
  `;

  const [customers] = await pool.query(selectQuery, [...params, limitNum, offset]);

  return {
    customers,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  };
};

module.exports = {
  getDashboardStats,
  getCustomers
};
