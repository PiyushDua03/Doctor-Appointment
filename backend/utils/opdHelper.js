const Appointment = require('../models/Appointment');

/**
 * Ensures all confirmed In-Clinic appointments for a doctor on a given date
 * have deterministic sequential OPD token numbers (1, 2, 3...) without altering
 * previously assigned token numbers.
 */
async function ensureOpdTokensForDate(doctorId, date) {
  if (!doctorId || !date) return [];

  const clinicApts = await Appointment.find({
    doctorId,
    appointmentDate: date,
    consultationType: 'In-Clinic Visit',
    status: 'confirmed',
  }).sort({ startTime: 1, createdAt: 1 });

  let maxToken = clinicApts.reduce(
    (max, apt) => (apt.tokenNumber && apt.tokenNumber > max ? apt.tokenNumber : max),
    0
  );

  for (const apt of clinicApts) {
    if (!apt.tokenNumber) {
      maxToken += 1;
      apt.tokenNumber = maxToken;
      if (!apt.opdStatus) apt.opdStatus = 'waiting';
      await apt.save();
    }
  }

  return Appointment.find({
    doctorId,
    appointmentDate: date,
    consultationType: 'In-Clinic Visit',
    status: 'confirmed',
  })
    .sort({ tokenNumber: 1, startTime: 1 })
    .populate('patientId', 'name email phone avatar gender age');
}

module.exports = { ensureOpdTokensForDate };
