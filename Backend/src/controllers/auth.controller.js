const authService = require('../services/auth.service');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

/**
 * Register Customer Controller
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!name || !email || !password) {
    return sendError(res, 400, 'Name, email, and password are required fields.');
  }

  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return sendError(res, 400, 'Please provide a valid email address.');
  }

  if (password.length < 6) {
    return sendError(res, 400, 'Password must be at least 6 characters long.');
  }

  try {
    const result = await authService.registerUser({ name, email, password, phone });
    return sendSuccess(res, 201, 'Registration successful', result);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

/**
 * Login User Controller
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return sendError(res, 400, 'Email and password are required.');
  }

  try {
    const result = await authService.loginUser({ email, password });
    return sendSuccess(res, 200, 'Login successful', result);
  } catch (error) {
    return sendError(res, error.statusCode || 401, error.message);
  }
});

/**
 * Get Current Logged-in User Controller
 */
const getMe = asyncHandler(async (req, res) => {
  try {
    const user = await authService.getCurrentUserProfile(req.user.id);
    return sendSuccess(res, 200, 'User profile fetched successfully', user);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

module.exports = {
  register,
  login,
  getMe
};
