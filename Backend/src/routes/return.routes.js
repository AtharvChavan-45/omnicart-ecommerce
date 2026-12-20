const express = require('express');
const router = express.Router();
const returnController = require('../controllers/return.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

router.use(authenticateToken);

// Customer request return
router.post('/', returnController.requestReturn);

// Customer list own returns / Admin list all returns
router.get('/', returnController.getReturns);

// View return details
router.get('/:id', returnController.getReturn);

// Admin update return status (Approve, reject, refund)
router.put('/:id/status', authorizeRole('admin'), returnController.updateStatus);

module.exports = router;
