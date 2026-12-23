const pool = require('../db/pool');
const patientService = require('./patientService');

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function getOrdersByPatientId(patientId) {
  const patient = await patientService.getPatientById(patientId);
  if (!patient) {
    throw createHttpError(404, `找不到住民（ID: ${patientId}）`);
  }

  // 走複合索引 idx_orders_patient_created_at (patient_id, created_at DESC)
  const result = await pool.query(
    `SELECT id, patient_id, message, created_at, updated_at
     FROM orders
     WHERE patient_id = $1
     ORDER BY created_at DESC`,
    [patientId]
  );
  return result.rows;
}

async function createOrder(patientId, message) {
  const patient = await patientService.getPatientById(patientId);
  if (!patient) {
    throw createHttpError(404, `找不到住民（ID: ${patientId}）`);
  }

  const result = await pool.query(
    `INSERT INTO orders (patient_id, message)
     VALUES ($1, $2)
     RETURNING id, patient_id, message, created_at, updated_at`,
    [patientId, message]
  );
  return result.rows[0];
}

async function updateOrder(orderId, message) {
  const result = await pool.query(
    `UPDATE orders
     SET message = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING id, patient_id, message, created_at, updated_at`,
    [message, orderId]
  );

  if (result.rows.length === 0) {
    throw createHttpError(404, `找不到醫囑（ID: ${orderId}）`);
  }

  return result.rows[0];
}

module.exports = {
  getOrdersByPatientId,
  createOrder,
  updateOrder,
};
