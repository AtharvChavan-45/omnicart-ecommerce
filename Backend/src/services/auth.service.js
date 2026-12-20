const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db/connection');

/**
 * Register a new customer
 */
const registerUser = async ({ name, email, password, phone }) => {
  const normalizedEmail = email.toLowerCase().trim();

  // Check if user with same email exists
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (existing.length > 0) {
    const error = new Error('An account with this email address already exists.');
    error.statusCode = 409;
    throw error;
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Split name into first and last name for customers table
  const nameParts = name.trim().split(' ');
  const firstName = nameParts[0] || '';
  const lastName = nameParts.slice(1).join(' ') || '';

  // Use a transaction for user + customer + cart creation
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Insert into users
    const [userResult] = await connection.query(
      'INSERT INTO users (name, email, password, phone, role, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [name.trim(), email.toLowerCase().trim(), hashedPassword, phone ? phone.trim() : null, 'customer', 1]
    );
    const userId = userResult.insertId;

    // 2. Insert into customers
    const [customerResult] = await connection.query(
      'INSERT INTO customers (user_id, first_name, last_name) VALUES (?, ?, ?)',
      [userId, firstName, lastName]
    );
    const customerId = customerResult.insertId;

    // 3. Create initial empty shopping cart for the customer
    await connection.query(
      'INSERT INTO cart (customer_id) VALUES (?)',
      [customerId]
    );

    await connection.commit();

    // Generate JWT token
    const token = jwt.sign(
      { userId, role: 'customer' },
      process.env.JWT_SECRET || 'default_jwt_secret',
      { expiresIn: '7d' }
    );

    return {
      token,
      user: {
        id: userId,
        customerId,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        phone: phone || null,
        role: 'customer'
      }
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
};

/**
 * Login user (customer or admin)
 */
const loginUser = async ({ email, password }) => {
  const [users] = await pool.query(
    'SELECT id, name, email, password, phone, role, is_active FROM users WHERE email = ?',
    [email.toLowerCase().trim()]
  );

  if (users.length === 0) {
    const error = new Error('Invalid email or password.');
    error.statusCode = 401;
    throw error;
  }

  const user = users[0];

  if (!user.is_active) {
    const error = new Error('Your account has been deactivated. Please contact support.');
    error.statusCode = 403;
    throw error;
  }

  // Compare passwords
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    const error = new Error('Invalid email or password.');
    error.statusCode = 401;
    throw error;
  }

  // Get customer id if user is customer
  let customerId = null;
  if (user.role === 'customer') {
    const [customers] = await pool.query(
      'SELECT id FROM customers WHERE user_id = ?',
      [user.id]
    );
    if (customers.length > 0) {
      customerId = customers[0].id;
    }
  }

  // Generate JWT token
  const token = jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET || 'default_jwt_secret',
    { expiresIn: '7d' }
  );

  return {
    token,
    user: {
      id: user.id,
      customerId,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role
    }
  };
};

/**
 * Fetch current logged-in user profile
 */
const getCurrentUserProfile = async (userId) => {
  const [users] = await pool.query(
    'SELECT id, name, email, phone, role, is_active, created_at FROM users WHERE id = ?',
    [userId]
  );

  if (users.length === 0) {
    const error = new Error('User not found.');
    error.statusCode = 404;
    throw error;
  }

  const user = users[0];
  let profile = { ...user };

  if (user.role === 'customer') {
    const [customers] = await pool.query(
      'SELECT id, first_name, last_name, date_of_birth, gender FROM customers WHERE user_id = ?',
      [user.id]
    );
    if (customers.length > 0) {
      profile.customer = customers[0];
      profile.customerId = customers[0].id;
    }
  }

  return profile;
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUserProfile
};
