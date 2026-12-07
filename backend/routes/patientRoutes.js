const express = require('express');
const router = express.Router();
const {
  getPatientProfile,
  updatePatientProfile,
  getPatientStats,
  getPatientRecords,
  createPatientRecord,
  getRecordFile,
  deletePatientRecord,
  getRecordsForDoctor,
} = require('../controllers/patientController');
const { protect, protectQueryOrHeader } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Stream attached medical report PDF/image (accepts Bearer header or ?token= for img/iframe embeds)
router.get('/records/:id/file', protectQueryOrHeader, getRecordFile);

router.use(protect);

router.get('/profile', getPatientProfile);
router.patch('/profile', updatePatientProfile);
router.get('/stats', getPatientStats);

// Medical Records & Lab Vault
router.get('/records', getPatientRecords);
router.post('/records', createPatientRecord);
router.delete('/records/:id', deletePatientRecord);
router.get('/:patientId/records', authorize('doctor', 'admin'), getRecordsForDoctor);

module.exports = router;
