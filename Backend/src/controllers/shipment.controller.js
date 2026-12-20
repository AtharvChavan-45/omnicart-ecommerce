const shipmentService = require('../services/shipment.service');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

const getShipments = asyncHandler(async (req, res) => {
  const shipments = await shipmentService.getAllShipments(req.query);
  return sendSuccess(res, 200, 'Shipments retrieved', shipments);
});

const getShipment = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const customerId = isAdmin ? null : req.user.customerId;
  try {
    const shipment = await shipmentService.getShipmentByOrderId(req.params.orderId, customerId);
    return sendSuccess(res, 200, 'Shipment retrieved', shipment);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const createShipment = asyncHandler(async (req, res) => {
  try {
    const shipment = await shipmentService.createShipment(req.body);
    return sendSuccess(res, 201, 'Shipment created successfully', shipment);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

const updateShipment = asyncHandler(async (req, res) => {
  try {
    const shipment = await shipmentService.updateShipment(req.params.id, req.body);
    return sendSuccess(res, 200, 'Shipment updated successfully', shipment);
  } catch (error) {
    return sendError(res, error.statusCode || 500, error.message);
  }
});

module.exports = {
  getShipments,
  getShipment,
  createShipment,
  updateShipment
};
