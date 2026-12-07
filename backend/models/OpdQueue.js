const mongoose = require('mongoose');

const opdQueueSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DoctorProfile',
      required: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
    },
    currentToken: {
      type: Number,
      default: 0,
    },
    activeAppointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      default: null,
    },
    estimatedMinutesPerPatient: {
      type: Number,
      default: 10,
    },
    lastCalledAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

opdQueueSchema.index({ doctorId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('OpdQueue', opdQueueSchema);
