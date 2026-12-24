const db = require('./database');

async function findAllPatients(executor = db) {
  return executor.query('SELECT id, name FROM patients ORDER BY id ASC');
}

async function findPatientById(patientId, executor = db) {
  const rows = await executor.query(
    'SELECT id, name FROM patients WHERE id = $1',
    [patientId]
  );
  return rows[0] || null;
}

module.exports = {
  findAllPatients,
  findPatientById,
};
