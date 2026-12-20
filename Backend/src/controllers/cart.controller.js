const cartService = require('../services/cart.service');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

const getCart = asyncHandler(async (req, res) => {
  if (!req.user.customerId) {
    return sendError(res, 400, 'Customer profile required to access shopping cart.');
  }
  const cart = await cartService.getCart(req.user.customerId);
  return sendSuccess(res, 200, 'Cart retrieved successfully', cart);
});

const addToCart = asyncHandler(async (req, res) => {
  if (!req.user.customerId) {
    return sendError(res, 400, 'Customer profile required to access shopping cart.');
  }
  try {
    const cart = await cartService.addToCart(req.user.customerId, req.body);
    return sendSuccess(res, 200, 'Item added to cart', cart);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const updateCartItem = asyncHandler(async (req, res) => {
  if (!req.user.customerId) {
    return sendError(res, 400, 'Customer profile required to access shopping cart.');
  }
  const { quantity } = req.body;
  try {
    const cart = await cartService.updateCartItemQuantity(req.user.customerId, req.params.id, quantity);
    return sendSuccess(res, 200, 'Cart item updated', cart);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const removeCartItem = asyncHandler(async (req, res) => {
  if (!req.user.customerId) {
    return sendError(res, 400, 'Customer profile required to access shopping cart.');
  }
  try {
    const cart = await cartService.removeCartItem(req.user.customerId, req.params.id);
    return sendSuccess(res, 200, 'Item removed from cart', cart);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const clearCart = asyncHandler(async (req, res) => {
  if (!req.user.customerId) {
    return sendError(res, 400, 'Customer profile required to access shopping cart.');
  }
  try {
    const cart = await cartService.clearCart(req.user.customerId);
    return sendSuccess(res, 200, 'Cart cleared successfully', cart);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart
};
