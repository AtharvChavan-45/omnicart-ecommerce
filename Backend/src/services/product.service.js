const { pool } = require('../db/connection');

/**
 * Fetch products with advanced filtering, searching, sorting, and pagination
 */
const getProducts = async ({
  page = 1,
  limit = 10,
  category_id,
  search,
  min_price,
  max_price,
  status = 'active',
  in_stock,
  sort = 'newest'
}) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  const params = [];

  if (status && status !== 'all') {
    conditions.push('p.status = ?');
    params.push(status);
  }

  if (category_id) {
    conditions.push('p.category_id = ?');
    params.push(category_id);
  }

  if (search && search.trim() !== '') {
    const rawTerms = search.trim().split(/\s+/).filter(Boolean);
    if (rawTerms.length > 0) {
      const termConditions = rawTerms.map(() => '(p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ? OR c.name LIKE ?)');
      conditions.push(`(${termConditions.join(' OR ')})`);
      rawTerms.forEach((term) => {
        const wild = `%${term}%`;
        params.push(wild, wild, wild, wild);
      });
    }
  }

  if (min_price !== undefined && min_price !== '') {
    conditions.push('p.price >= ?');
    params.push(parseFloat(min_price));
  }

  if (max_price !== undefined && max_price !== '') {
    conditions.push('p.price <= ?');
    params.push(parseFloat(max_price));
  }

  if (in_stock === 'true' || in_stock === true) {
    conditions.push('p.stock_quantity > 0');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // Determine sort order
  let orderBy = 'p.created_at DESC';
  if (sort === 'price_asc') {
    orderBy = 'p.price ASC';
  } else if (sort === 'price_desc') {
    orderBy = 'p.price DESC';
  } else if (sort === 'name_asc') {
    orderBy = 'p.name ASC';
  } else if (sort === 'oldest') {
    orderBy = 'p.created_at ASC';
  }

  // Count total matching records for pagination
  const countQuery = `
    SELECT COUNT(*) AS total
    FROM products p
    JOIN categories c ON p.category_id = c.id
    ${whereClause}
  `;
  const [countResult] = await pool.query(countQuery, params);
  const total = countResult[0].total;

  // Fetch paginated products with category details
  const selectQuery = `
    SELECT p.*, c.name AS category_name
    FROM products p
    JOIN categories c ON p.category_id = c.id
    ${whereClause}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `;
  const queryParams = [...params, limitNum, offset];
  const [products] = await pool.query(selectQuery, queryParams);

  return {
    products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  };
};

/**
 * Fetch a single product by ID
 */
const getProductById = async (id) => {
  const [products] = await pool.query(`
    SELECT p.*, c.name AS category_name
    FROM products p
    JOIN categories c ON p.category_id = c.id
    WHERE p.id = ?
  `, [id]);

  if (products.length === 0) {
    const error = new Error('Product not found.');
    error.statusCode = 404;
    throw error;
  }

  return products[0];
};

/**
 * Create a new product (Admin)
 */
const createProduct = async ({
  name,
  description,
  category_id,
  price,
  stock_quantity = 0,
  sku,
  image_url,
  status = 'active'
}) => {
  if (!name || !category_id || price === undefined || !sku) {
    const error = new Error('Name, category_id, price, and SKU are required.');
    error.statusCode = 400;
    throw error;
  }

  const numericPrice = parseFloat(price);
  if (isNaN(numericPrice) || numericPrice < 0) {
    const error = new Error('Price must be a valid non-negative number.');
    error.statusCode = 400;
    throw error;
  }

  const numericStock = parseInt(stock_quantity, 10);
  if (isNaN(numericStock) || numericStock < 0) {
    const error = new Error('Stock quantity cannot be negative.');
    error.statusCode = 400;
    throw error;
  }

  // Verify category exists
  const [cat] = await pool.query('SELECT id FROM categories WHERE id = ?', [category_id]);
  if (cat.length === 0) {
    const error = new Error('Specified category does not exist.');
    error.statusCode = 400;
    throw error;
  }

  // Check unique SKU
  const [existingSku] = await pool.query('SELECT id FROM products WHERE sku = ?', [sku.trim()]);
  if (existingSku.length > 0) {
    const error = new Error('A product with this SKU already exists.');
    error.statusCode = 409;
    throw error;
  }

  const [result] = await pool.query(`
    INSERT INTO products (name, description, category_id, price, stock_quantity, sku, image_url, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    name.trim(),
    description || null,
    category_id,
    numericPrice,
    numericStock,
    sku.trim().toUpperCase(),
    image_url || null,
    status
  ]);

  return getProductById(result.insertId);
};

/**
 * Update an existing product (Admin)
 */
const updateProduct = async (id, data) => {
  await getProductById(id); // Ensure product exists

  const updates = [];
  const params = [];

  if (data.name !== undefined) {
    updates.push('name = ?');
    params.push(data.name.trim());
  }

  if (data.description !== undefined) {
    updates.push('description = ?');
    params.push(data.description);
  }

  if (data.category_id !== undefined) {
    const [cat] = await pool.query('SELECT id FROM categories WHERE id = ?', [data.category_id]);
    if (cat.length === 0) {
      const error = new Error('Specified category does not exist.');
      error.statusCode = 400;
      throw error;
    }
    updates.push('category_id = ?');
    params.push(data.category_id);
  }

  if (data.price !== undefined) {
    const numericPrice = parseFloat(data.price);
    if (isNaN(numericPrice) || numericPrice < 0) {
      const error = new Error('Price must be a valid non-negative number.');
      error.statusCode = 400;
      throw error;
    }
    updates.push('price = ?');
    params.push(numericPrice);
  }

  if (data.stock_quantity !== undefined) {
    const numericStock = parseInt(data.stock_quantity, 10);
    if (isNaN(numericStock) || numericStock < 0) {
      const error = new Error('Stock quantity cannot be negative.');
      error.statusCode = 400;
      throw error;
    }
    updates.push('stock_quantity = ?');
    params.push(numericStock);
  }

  if (data.sku !== undefined) {
    const [existingSku] = await pool.query(
      'SELECT id FROM products WHERE sku = ? AND id != ?',
      [data.sku.trim().toUpperCase(), id]
    );
    if (existingSku.length > 0) {
      const error = new Error('Another product with this SKU already exists.');
      error.statusCode = 409;
      throw error;
    }
    updates.push('sku = ?');
    params.push(data.sku.trim().toUpperCase());
  }

  if (data.image_url !== undefined) {
    updates.push('image_url = ?');
    params.push(data.image_url);
  }

  if (data.status !== undefined) {
    updates.push('status = ?');
    params.push(data.status);
  }

  if (updates.length > 0) {
    params.push(id);
    await pool.query(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`, params);
  }

  return getProductById(id);
};

/**
 * Delete a product (Admin)
 */
const deleteProduct = async (id) => {
  await getProductById(id);

  // Check if product is part of any orders
  const [orderItems] = await pool.query('SELECT COUNT(*) AS count FROM order_items WHERE product_id = ?', [id]);
  if (orderItems[0].count > 0) {
    // If referenced in orders, we perform soft-delete/deactivate rather than breaking historical constraints
    await pool.query("UPDATE products SET status = 'inactive' WHERE id = ?", [id]);
    return { id: Number(id), message: 'Product is referenced in existing orders, so it was set to inactive.' };
  }

  await pool.query('DELETE FROM products WHERE id = ?', [id]);
  return { id: Number(id), deleted: true };
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};
