const paymentService = require('../services/payment.service');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

const getPayment = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const customerId = isAdmin ? null : req.user.customerId;
  try {
    const payment = await paymentService.getPaymentByOrderId(req.params.orderId, customerId);
    return sendSuccess(res, 200, 'Payment retrieved', payment);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const updateStatus = asyncHandler(async (req, res) => {
  const { payment_status, transaction_reference } = req.body;
  if (!payment_status) {
    return sendError(res, 400, 'payment_status is required.');
  }

  try {
    const payment = await paymentService.updatePaymentStatus(req.params.id, { payment_status, transaction_reference });
    return sendSuccess(res, 200, 'Payment status updated', payment);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const mockPay = asyncHandler(async (req, res) => {
  const { order_id, payment_method } = req.body;
  if (!order_id) {
    return sendError(res, 400, 'order_id is required.');
  }
  const isAdmin = req.user.role === 'admin';
  const customerId = isAdmin ? null : req.user.customerId;
  try {
    const payment = await paymentService.processMockPayment(order_id, { payment_method }, customerId);
    return sendSuccess(res, 200, 'Payment simulated successfully (Demo Mock)', payment);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

module.exports = {
  getPayment,
  updateStatus,
  mockPay
};
