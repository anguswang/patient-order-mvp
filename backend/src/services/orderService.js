const orderRepository = require('../db/orderRepository');
const patientService = require('./patientService');

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.expose = true;
  return err;
}

async function getOrdersByPatientId(patientId) {
  const patient = await patientService.getPatientById(patientId);
  if (!patient) {
    throw createHttpError(404, `找不到住民（ID: ${patientId}）`);
  }

  return orderRepository.findOrdersByPatientId(patientId);
}

async function createOrder(patientId, message) {
  const patient = await patientService.getPatientById(patientId);
  if (!patient) {
    throw createHttpError(404, `找不到住民（ID: ${patientId}）`);
  }

  return orderRepository.createOrder(patientId, message);
}

async function updateOrder(orderId, message) {
  const updated = await orderRepository.updateOrder(orderId, message);
  if (!updated) {
    throw createHttpError(404, `找不到醫囑（ID: ${orderId}）`);
  }

  return updated;
}

module.exports = {
  getOrdersByPatientId,
  createOrder,
  updateOrder,
};
