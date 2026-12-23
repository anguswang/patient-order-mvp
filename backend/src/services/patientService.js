const pool = require('../db/pool');

async function getAllPatients() {
  const result = await pool.query(
    'SELECT id, name FROM patients ORDER BY id ASC'
  );
  return result.rows;
}

async function getPatientById(patientId) {
  const result = await pool.query(
    'SELECT id, name FROM patients WHERE id = $1',
    [patientId]
  );
  return result.rows[0] || null;
}

module.exports = {
  getAllPatients,
  getPatientById,
};
