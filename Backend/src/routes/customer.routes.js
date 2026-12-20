const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customer.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

// All customer routes require authentication
router.use(authenticateToken);

// Customer profile
router.get('/profile', customerController.getProfile);
router.put('/profile', customerController.updateProfile);

// Customer addresses
router.get('/addresses', customerController.getAddresses);
router.post('/addresses', customerController.addAddress);
router.put('/addresses/:id', customerController.updateAddress);
router.delete('/addresses/:id', customerController.deleteAddress);

module.exports = router;
