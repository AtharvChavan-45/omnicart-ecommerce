const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

// Public tracking endpoint (accessible with Order ID)
router.get('/track/:orderId', orderController.trackOrder);

router.use(authenticateToken);

// Customer place order
router.post('/', orderController.createOrder);

// Customer list own orders / Admin list all orders
router.get('/', orderController.getOrders);

// View order details
router.get('/:id', orderController.getOrder);

// Admin update order status
router.put('/:id/status', authorizeRole('admin'), orderController.updateStatus);

module.exports = router;
