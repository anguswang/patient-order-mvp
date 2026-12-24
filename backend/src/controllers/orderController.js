const orderService = require('../services/orderService');
const {
  parsePositiveInt4,
  parseOrderMessage,
} = require('../validators/orderValidators');

async function listPatientOrders(req, res, next) {
  try {
    const patientId = parsePositiveInt4(req.params.patientId, 'patientId');
    const orders = await orderService.getOrdersByPatientId(patientId);
    res.json({ data: orders });
  } catch (err) {
    next(err);
  }
}

async function createPatientOrder(req, res, next) {
  try {
    const patientId = parsePositiveInt4(req.params.patientId, 'patientId');
    const message = parseOrderMessage(req.body?.message);
    const created = await orderService.createOrder(patientId, message);
    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
}

async function updateOrder(req, res, next) {
  try {
    const orderId = parsePositiveInt4(req.params.orderId, 'orderId');
    const message = parseOrderMessage(req.body?.message);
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
