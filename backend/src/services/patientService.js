const patientRepository = require('../db/patientRepository');

async function getAllPatients() {
  return patientRepository.findAllPatients();
}

async function getPatientById(patientId) {
  return patientRepository.findPatientById(patientId);
}

module.exports = {
  getAllPatients,
  getPatientById,
};
