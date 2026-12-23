const express = require('express');
const patientController = require('../controllers/patientController');
const orderController = require('../controllers/orderController');
const { requirePermission } = require('../middlewares/rbacMiddleware');

const router = express.Router();

// GET /api/patients — 取得所有住民列表
router.get(
  '/',
  requirePermission('patient:read'),
  patientController.listPatients
);

// GET /api/patients/:patientId/orders — 取得指定住民的所有醫囑（依 created_at DESC 排序）
router.get(
  '/:patientId/orders',
  requirePermission('order:read'),
  orderController.listPatientOrders
);

// POST /api/patients/:patientId/orders — 為指定住民新增一筆醫囑
router.post(
  '/:patientId/orders',
  requirePermission('order:create'),
  orderController.createPatientOrder
);

module.exports = router;
