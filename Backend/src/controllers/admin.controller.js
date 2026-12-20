const adminService = require('../services/admin.service');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

const getDashboard = asyncHandler(async (req, res) => {
  const stats = await adminService.getDashboardStats();
  return sendSuccess(res, 200, 'Admin dashboard statistics retrieved', stats);
});

const getCustomers = asyncHandler(async (req, res) => {
  const { search, page, limit } = req.query;
  const customers = await adminService.getCustomers({ search, page, limit });
  return sendSuccess(res, 200, 'Customer list retrieved', customers);
});

module.exports = {
  getDashboard,
  getCustomers
};
