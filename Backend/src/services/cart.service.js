const { pool } = require('../db/connection');

/**
 * Helper to ensure a cart exists for the customer and return cart ID
 */
const getOrCreateCartId = async (customerId) => {
  const [carts] = await pool.query('SELECT id FROM cart WHERE customer_id = ?', [customerId]);
  if (carts.length > 0) {
    return carts[0].id;
  }
  const [insertRes] = await pool.query('INSERT INTO cart (customer_id) VALUES (?)', [customerId]);
  return insertRes.insertId;
};

/**
 * Get customer cart with line items, product info, and calculated totals
 */
const getCart = async (customerId) => {
  const cartId = await getOrCreateCartId(customerId);

  const [items] = await pool.query(`
    SELECT ci.id, ci.cart_id, ci.product_id, ci.quantity, ci.price,
           p.name AS product_name, p.image_url, p.stock_quantity, p.sku, p.status AS product_status,
           (ci.quantity * ci.price) AS total_price
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    WHERE ci.cart_id = ?
    ORDER BY ci.created_at ASC
  `, [cartId]);

  const subtotal = items.reduce((sum, item) => sum + parseFloat(item.total_price), 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    cart_id: cartId,
    customer_id: customerId,
    items,
    total_items: totalItems,
    subtotal: parseFloat(subtotal.toFixed(2))
  };
};

/**
 * Add a product to the cart with inventory validation
 */
const addToCart = async (customerId, { product_id, quantity = 1 }) => {
  const qty = parseInt(quantity, 10);
  if (isNaN(qty) || qty <= 0) {
    const error = new Error('Quantity must be at least 1.');
    error.statusCode = 400;
    throw error;
  }

  // Fetch product to verify availability and current active price
  const [products] = await pool.query(
    'SELECT id, name, price, stock_quantity, status FROM products WHERE id = ?',
    [product_id]
  );

  if (products.length === 0) {
    const error = new Error('Product not found.');
    error.statusCode = 404;
    throw error;
  }

  const product = products[0];

  if (product.status !== 'active') {
    const error = new Error('This product is currently inactive and cannot be purchased.');
    error.statusCode = 400;
    throw error;
  }

  const cartId = await getOrCreateCartId(customerId);

  // Check if item already exists in customer's cart
  const [existingItems] = await pool.query(
    'SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?',
    [cartId, product.id]
  );

  const existingQty = existingItems.length > 0 ? existingItems[0].quantity : 0;
  const newTotalQty = existingQty + qty;

  if (newTotalQty > product.stock_quantity) {
    const error = new Error(
      `Cannot add ${qty} item(s). Only ${product.stock_quantity} available in stock (${existingQty} already in your cart).`
    );
    error.statusCode = 400;
    throw error;
  }

  if (existingItems.length > 0) {
    // Update existing item quantity
    await pool.query(
      'UPDATE cart_items SET quantity = ?, price = ? WHERE id = ?',
      [newTotalQty, product.price, existingItems[0].id]
    );
  } else {
    // Insert new cart item
    await pool.query(
      'INSERT INTO cart_items (cart_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
      [cartId, product.id, qty, product.price]
    );
  }

  return getCart(customerId);
};

/**
 * Update quantity for a specific cart line item
 */
const updateCartItemQuantity = async (customerId, cartItemId, quantity) => {
  const qty = parseInt(quantity, 10);
  if (isNaN(qty) || qty <= 0) {
    const error = new Error('Quantity must be greater than zero.');
    error.statusCode = 400;
    throw error;
  }

  const cartId = await getOrCreateCartId(customerId);

  // Verify item belongs to this cart
  const [items] = await pool.query(
    'SELECT ci.id, ci.product_id, p.stock_quantity, p.price FROM cart_items ci JOIN products p ON ci.product_id = p.id WHERE ci.id = ? AND ci.cart_id = ?',
    [cartItemId, cartId]
  );

  if (items.length === 0) {
    const error = new Error('Cart item not found.');
    error.statusCode = 404;
    throw error;
  }

  const item = items[0];

  if (qty > item.stock_quantity) {
    const error = new Error(`Quantity exceeds available stock. Only ${item.stock_quantity} available.`);
    error.statusCode = 400;
    throw error;
  }

  await pool.query('UPDATE cart_items SET quantity = ?, price = ? WHERE id = ?', [qty, item.price, cartItemId]);

  return getCart(customerId);
};

/**
 * Remove a single item from cart
 */
const removeCartItem = async (customerId, cartItemId) => {
  const cartId = await getOrCreateCartId(customerId);

  const [existing] = await pool.query(
    'SELECT id FROM cart_items WHERE id = ? AND cart_id = ?',
    [cartItemId, cartId]
  );

  if (existing.length === 0) {
    const error = new Error('Cart item not found.');
    error.statusCode = 404;
    throw error;
  }

  await pool.query('DELETE FROM cart_items WHERE id = ?', [cartItemId]);

  return getCart(customerId);
};

/**
 * Clear all items from customer's cart
 */
const clearCart = async (customerId) => {
  const cartId = await getOrCreateCartId(customerId);
  await pool.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
  return getCart(customerId);
};

module.exports = {
  getCart,
  addToCart,
  updateCartItemQuantity,
  removeCartItem,
  clearCart
};
