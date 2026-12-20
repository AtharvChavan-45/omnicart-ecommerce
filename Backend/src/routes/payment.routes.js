const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

router.use(authenticateToken);

// Customer or Admin can view payment for order
router.get('/:orderId', paymentController.getPayment);

// Customer mock payment demo action
router.post('/mock-pay', paymentController.mockPay);

// Admin update payment status
router.put('/:id/status', authorizeRole('admin'), paymentController.updateStatus);

module.exports = router;
