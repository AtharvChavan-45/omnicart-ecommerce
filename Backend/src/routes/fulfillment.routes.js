const express = require('express');
const router = express.Router();
const fulfillmentController = require('../controllers/fulfillment.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

router.use(authenticateToken);

// Customer or Admin can view fulfillment for order
router.get('/:orderId', fulfillmentController.getFulfillment);

// Admin-only endpoints
router.get('/', authorizeRole('admin'), fulfillmentController.getFulfillments);
router.put('/:id/status', authorizeRole('admin'), fulfillmentController.updateStatus);

module.exports = router;
