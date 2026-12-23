const orderService = require('../services/orderService');

function parsePositiveInt(rawValue, fieldName) {
  if (typeof rawValue !== 'string' || !/^\d+$/.test(rawValue)) {
    const err = new Error(`無效的 ${fieldName}`);
    err.statusCode = 400;
    throw err;
  }
  const parsed = Number(rawValue);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    const err = new Error(`無效的 ${fieldName}`);
    err.statusCode = 400;
    throw err;
  }
  return parsed;
}

function parseNonEmptyMessage(rawMessage) {
  if (typeof rawMessage !== 'string' || rawMessage.trim().length === 0) {
    const err = new Error('醫囑內容（message）不可為空白');
    err.statusCode = 400;
    throw err;
  }
  return rawMessage.trim();
}

async function listPatientOrders(req, res, next) {
  try {
    const patientId = parsePositiveInt(req.params.patientId, 'patientId');
    const orders = await orderService.getOrdersByPatientId(patientId);
    res.json({ data: orders });
  } catch (err) {
    next(err);
  }
}

async function createPatientOrder(req, res, next) {
  try {
    const patientId = parsePositiveInt(req.params.patientId, 'patientId');
    const message = parseNonEmptyMessage(req.body?.message);
    const created = await orderService.createOrder(patientId, message);
    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
}

async function updateOrder(req, res, next) {
  try {
    const orderId = parsePositiveInt(req.params.orderId, 'orderId');
    const message = parseNonEmptyMessage(req.body?.message);
    const updated = await orderService.updateOrder(orderId, message);
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPatientOrders,
  createPatientOrder,
  updateOrder,
};
