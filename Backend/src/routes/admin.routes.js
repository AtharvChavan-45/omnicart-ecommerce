const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

// Protect all admin routes with authentication and admin role check
router.use(authenticateToken, authorizeRole('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/customers', adminController.getCustomers);

module.exports = router;
