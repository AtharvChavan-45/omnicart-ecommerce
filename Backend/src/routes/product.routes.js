const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

// Public endpoints
router.get('/', productController.getProducts);
router.get('/:id', productController.getProduct);

// Admin-only endpoints
router.post('/', authenticateToken, authorizeRole('admin'), productController.createProduct);
router.put('/:id', authenticateToken, authorizeRole('admin'), productController.updateProduct);
router.delete('/:id', authenticateToken, authorizeRole('admin'), productController.deleteProduct);

module.exports = router;
