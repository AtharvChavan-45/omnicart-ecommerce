const jwt = require('jsonwebtoken');
const { pool } = require('../db/connection');
const { sendError } = require('../utils/responseHandler');

/**
 * Authentication Middleware: Validates JWT and attaches user info to req.user
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') 
      ? authHeader.split(' ')[1] 
      : null;

    if (!token) {
      return sendError(res, 401, 'Access denied. No authorization token provided.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_jwt_secret');

    // Fetch user from DB to verify user exists and is active
    const [users] = await pool.query(
      'SELECT id, name, email, phone, role, is_active FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (users.length === 0 || !users[0].is_active) {
      return sendError(res, 401, 'Invalid token or account has been deactivated.');
    }

    const user = users[0];
    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role
    };

    // If user is a customer, fetch customer_id from customers table
    if (user.role === 'customer') {
      const [customers] = await pool.query(
        'SELECT id FROM customers WHERE user_id = ?',
        [user.id]
      );
      if (customers.length > 0) {
        req.user.customerId = customers[0].id;
      }
    }

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return sendError(res, 401, 'Token has expired. Please login again.');
    }
    return sendError(res, 401, 'Invalid or malformed token.');
  }
};

/**
 * Authorization Middleware: Checks if authenticated user has one of the allowed roles
 */
const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, 'User not authenticated.');
    }

    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res, 
        403, 
        `Access forbidden. Required role: [${allowedRoles.join(', ')}], your role: [${req.user.role}].`
      );
    }

    next();
  };
};

module.exports = {
  authenticateToken,
  authorizeRole
};
