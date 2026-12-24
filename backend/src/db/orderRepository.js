const db = require('./database');

async function findOrdersByPatientId(patientId, executor = db) {
  // 走複合索引 idx_orders_patient_created_at (patient_id, created_at DESC)
  return executor.query(
    `SELECT id, patient_id, message, created_at, updated_at
     FROM orders
     WHERE patient_id = $1
     ORDER BY created_at DESC`,
    [patientId]
  );
}

async function createOrder(patientId, message, executor = db) {
  const rows = await executor.query(
    `INSERT INTO orders (patient_id, message)
     VALUES ($1, $2)
     RETURNING id, patient_id, message, created_at, updated_at`,
    [patientId, message]
  );
  return rows[0];
}

async function updateOrder(orderId, message, executor = db) {
  const rows = await executor.query(
    `UPDATE orders
     SET message = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING id, patient_id, message, created_at, updated_at`,
    [message, orderId]
  );
  return rows[0] || null;
}

module.exports = {
  findOrdersByPatientId,
  createOrder,
  updateOrder,
};
