const orderService = require('../services/order.service');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

/**
 * Place Order (Customer)
 */
const createOrder = asyncHandler(async (req, res) => {
  if (!req.user.customerId) {
    return sendError(res, 400, 'Customer profile required to place orders.');
  }

  const { address_id, payment_method, notes } = req.body;
  try {
    const order = await orderService.createOrder(req.user.customerId, { address_id, payment_method, notes });
    return sendSuccess(res, 201, 'Order placed successfully', order);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

/**
 * Get Orders (Customer sees own orders, Admin sees all)
 */
const getOrders = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const customerId = isAdmin ? (req.query.customerId || null) : req.user.customerId;
  const { status, page, limit } = req.query;

  const result = await orderService.getOrders({
    customerId,
    status,
    page,
    limit
  });

  return sendSuccess(res, 200, 'Orders retrieved successfully', result);
});

/**
 * Get Order Details
 */
const getOrder = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const customerId = isAdmin ? null : req.user.customerId;

  try {
    const order = await orderService.getOrderDetails(req.params.id, customerId);
    return sendSuccess(res, 200, 'Order details retrieved', order);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

/**
 * Update Order Status (Admin)
 */
const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!status) {
    return sendError(res, 400, 'Status is required.');
  }

  try {
    const updated = await orderService.updateOrderStatus(req.params.id, status);
    return sendSuccess(res, 200, 'Order status updated successfully', updated);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const trackOrder = asyncHandler(async (req, res) => {
  try {
    const order = await orderService.trackOrderPublic(req.params.orderId);
    return sendSuccess(res, 200, 'Order tracking details retrieved', order);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

module.exports = {
  createOrder,
  getOrders,
  getOrder,
  updateStatus,
  trackOrder
};
