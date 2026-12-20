const returnService = require('../services/return.service');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

const requestReturn = asyncHandler(async (req, res) => {
  if (!req.user.customerId) {
    return sendError(res, 400, 'Customer account required.');
  }

  const { order_id, reason, items } = req.body;
  try {
    const returnRecord = await returnService.requestReturn(req.user.customerId, { order_id, reason, items });
    return sendSuccess(res, 201, 'Return requested successfully', returnRecord);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const getReturns = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const customerId = isAdmin ? null : req.user.customerId;
  const { status } = req.query;

  const returns = await returnService.getReturns({ customerId, status });
  return sendSuccess(res, 200, 'Returns retrieved', returns);
});

const getReturn = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const customerId = isAdmin ? null : req.user.customerId;

  try {
    const returnRecord = await returnService.getReturnById(req.params.id, customerId);
    return sendSuccess(res, 200, 'Return details retrieved', returnRecord);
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
    const updated = await returnService.updateReturnStatus(req.params.id, status);
    return sendSuccess(res, 200, 'Return status updated', updated);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

module.exports = {
  requestReturn,
  getReturns,
  getReturn,
  updateStatus
};
