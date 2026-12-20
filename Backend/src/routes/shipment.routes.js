const express = require('express');
const router = express.Router();
const shipmentController = require('../controllers/shipment.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

router.use(authenticateToken);

// Customer or Admin can get shipment by orderId
router.get('/:orderId', shipmentController.getShipment);

// Admin-only endpoints
router.get('/', authorizeRole('admin'), shipmentController.getShipments);
router.post('/', authorizeRole('admin'), shipmentController.createShipment);
router.put('/:id', authorizeRole('admin'), shipmentController.updateShipment);

module.exports = router;
