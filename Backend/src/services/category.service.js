const { pool } = require('../db/connection');

/**
 * Fetch all categories with optional hierarchy info
 */
const getAllCategories = async () => {
  const [categories] = await pool.query(`
    SELECT c.*, p.name AS parent_name,
      (SELECT COUNT(*) FROM products prod WHERE prod.category_id = c.id) AS product_count
    FROM categories c
    LEFT JOIN categories p ON c.parent_id = p.id
    ORDER BY c.name ASC
  `);
  return categories;
};

/**
 * Fetch single category by ID
 */
const getCategoryById = async (id) => {
  const [categories] = await pool.query(`
    SELECT c.*, p.name AS parent_name
    FROM categories c
    LEFT JOIN categories p ON c.parent_id = p.id
    WHERE c.id = ?
  `, [id]);

  if (categories.length === 0) {
    const error = new Error('Category not found.');
    error.statusCode = 404;
    throw error;
  }
  return categories[0];
};

/**
 * Create a new category (Admin)
 */
const createCategory = async ({ name, description, image_url, parent_id, is_active = 1 }) => {
  if (!name || name.trim() === '') {
    const error = new Error('Category name is required.');
    error.statusCode = 400;
    throw error;
  }

  const [result] = await pool.query(
    'INSERT INTO categories (name, description, image_url, parent_id, is_active) VALUES (?, ?, ?, ?, ?)',
    [name.trim(), description || null, image_url || null, parent_id || null, is_active ? 1 : 0]
  );

  return getCategoryById(result.insertId);
};

/**
 * Update an existing category (Admin)
 */
const updateCategory = async (id, { name, description, image_url, parent_id, is_active }) => {
  await getCategoryById(id); // Ensure exists

  const updates = [];
  const params = [];

  if (name !== undefined) {
    updates.push('name = ?');
    params.push(name.trim());
  }
  if (description !== undefined) {
    updates.push('description = ?');
    params.push(description);
  }
  if (image_url !== undefined) {
    updates.push('image_url = ?');
    params.push(image_url);
  }
  if (parent_id !== undefined) {
    updates.push('parent_id = ?');
    params.push(parent_id || null);
  }
  if (is_active !== undefined) {
    updates.push('is_active = ?');
    params.push(is_active ? 1 : 0);
  }

  if (updates.length > 0) {
    params.push(id);
    await pool.query(`UPDATE categories SET ${updates.join(', ')} WHERE id = ?`, params);
  }

  return getCategoryById(id);
};

/**
 * Delete a category (Admin)
 */
const deleteCategory = async (id) => {
  await getCategoryById(id);

  // Check if any products reference this category
  const [products] = await pool.query('SELECT COUNT(*) AS count FROM products WHERE category_id = ?', [id]);
  if (products[0].count > 0) {
    const error = new Error(`Cannot delete category because it has ${products[0].count} product(s) associated with it.`);
    error.statusCode = 400;
    throw error;
  }

  // Check if child categories exist
  const [children] = await pool.query('SELECT COUNT(*) AS count FROM categories WHERE parent_id = ?', [id]);
  if (children[0].count > 0) {
    const error = new Error('Cannot delete category because it has subcategories. Remove or reassign subcategories first.');
    error.statusCode = 400;
    throw error;
  }

  await pool.query('DELETE FROM categories WHERE id = ?', [id]);
  return { id: Number(id), deleted: true };
};

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
};
