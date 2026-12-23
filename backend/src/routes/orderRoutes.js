const express = require('express');
const orderController = require('../controllers/orderController');
const { requirePermission } = require('../middlewares/rbacMiddleware');

const router = express.Router();

// PUT /api/orders/:orderId — 編輯指定醫囑內容並更新 updated_at
router.put(
  '/:orderId',
  requirePermission('order:edit'),
  orderController.updateOrder
);

module.exports = router;
