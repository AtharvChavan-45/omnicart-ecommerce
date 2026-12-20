const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

// Public endpoints
router.get('/', categoryController.getCategories);
router.get('/:id', categoryController.getCategory);

// Admin-only endpoints
router.post('/', authenticateToken, authorizeRole('admin'), categoryController.createCategory);
router.put('/:id', authenticateToken, authorizeRole('admin'), categoryController.updateCategory);
router.delete('/:id', authenticateToken, authorizeRole('admin'), categoryController.deleteCategory);

module.exports = router;
