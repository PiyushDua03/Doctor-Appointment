const express = require('express');
const router = express.Router();
const {
  createPaymentOrder,
  verifyPayment,
  createAppointment,
  getMyAppointments,
  getAppointmentById,
  cancelAppointment,
  rescheduleAppointment,
  updateAppointmentStatus,
  getAllAppointments,
} = require('../controllers/appointmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Payment order & signature verification
router.post('/payment/create-order', protect, createPaymentOrder);
router.post('/payment/verify', protect, verifyPayment);

// Book appointment
router.post('/', protect, createAppointment);

// Logged-in user's appointments
router.get('/my', protect, getMyAppointments);

// Admin-level all appointments
router.get('/', protect, authorize('admin'), getAllAppointments);

// Specific appointment
router.get('/:id', protect, getAppointmentById);

// Cancel appointment
router.patch('/:id/cancel', protect, cancelAppointment);

// Reschedule appointment
router.patch('/:id/reschedule', protect, rescheduleAppointment);

// Status update (Doctor or Admin)
router.patch('/:id/status', protect, authorize('doctor', 'admin'), updateAppointmentStatus);

module.exports = router;
