const fulfillmentService = require('../services/fulfillment.service');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

const getFulfillments = asyncHandler(async (req, res) => {
  const fulfillments = await fulfillmentService.getAllFulfillments(req.query);
  return sendSuccess(res, 200, 'Fulfillments retrieved', fulfillments);
});

const getFulfillment = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const customerId = isAdmin ? null : req.user.customerId;
  try {
    const fulfillment = await fulfillmentService.getFulfillmentByOrderId(req.params.orderId, customerId);
    return sendSuccess(res, 200, 'Fulfillment details retrieved', fulfillment);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!status) {
    return sendError(res, 400, 'Status is required.');
  }

  try {
    const updated = await fulfillmentService.updateFulfillmentStatus(req.params.id, status);
    return sendSuccess(res, 200, 'Fulfillment status updated', updated);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

module.exports = {
  getFulfillments,
  getFulfillment,
  updateStatus
};
