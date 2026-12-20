const customerService = require('../services/customer.service');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

const getProfile = asyncHandler(async (req, res) => {
  try {
    const profile = await customerService.getCustomerProfile(req.user.id);
    return sendSuccess(res, 200, 'Customer profile retrieved', profile);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const updateProfile = asyncHandler(async (req, res) => {
  try {
    const profile = await customerService.updateCustomerProfile(req.user.id, req.body);
    return sendSuccess(res, 200, 'Customer profile updated successfully', profile);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const getAddresses = asyncHandler(async (req, res) => {
  if (!req.user.customerId) {
    return sendError(res, 400, 'Customer account required');
  }
  const addresses = await customerService.getCustomerAddresses(req.user.customerId);
  return sendSuccess(res, 200, 'Addresses retrieved', addresses);
});

const addAddress = asyncHandler(async (req, res) => {
  if (!req.user.customerId) {
    return sendError(res, 400, 'Customer account required');
  }
  try {
    const address = await customerService.addAddress(req.user.customerId, req.body);
    return sendSuccess(res, 201, 'Address added successfully', address);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const updateAddress = asyncHandler(async (req, res) => {
  if (!req.user.customerId) {
    return sendError(res, 400, 'Customer account required');
  }
  try {
    const address = await customerService.updateAddress(req.params.id, req.user.customerId, req.body);
    return sendSuccess(res, 200, 'Address updated successfully', address);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const deleteAddress = asyncHandler(async (req, res) => {
  if (!req.user.customerId) {
    return sendError(res, 400, 'Customer account required');
  }
  try {
    const result = await customerService.deleteAddress(req.params.id, req.user.customerId);
    return sendSuccess(res, 200, 'Address deleted successfully', result);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

module.exports = {
  getProfile,
  updateProfile,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress
};
