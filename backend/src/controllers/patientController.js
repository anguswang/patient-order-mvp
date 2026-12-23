const patientService = require('../services/patientService');

async function listPatients(req, res, next) {
  try {
    const patients = await patientService.getAllPatients();
    res.json({ data: patients });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPatients,
};
