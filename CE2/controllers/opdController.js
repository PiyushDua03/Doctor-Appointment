const Appointment = require('../models/Appointment');
const DoctorProfile = require('../models/DoctorProfile');
const OpdQueue = require('../models/OpdQueue');
const { ensureOpdTokensForDate } = require('../utils/opdHelper');
const { createNotification } = require('../utils/notificationHelper');

// @desc    Get live OPD queue state for a doctor on a given date
// @route   GET /api/opd/doctor/:doctorId?date=YYYY-MM-DD
// @access  Protected
const getDoctorOpdQueue = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const date = (req.query.date || new Date().toISOString().slice(0, 10)).trim();

    const doctor = await DoctorProfile.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found.' });
    }

    const tokens = await ensureOpdTokensForDate(doctorId, date);
    const queueDoc = await OpdQueue.findOne({ doctorId, date });

    const isDoctorOwner =
      req.user.role === 'admin' || doctor.userId.toString() === req.user._id.toString();

    const currentToken = queueDoc?.currentToken || 0;
    const currentApt =
      tokens.find((a) => a.opdStatus === 'in_consultation') ||
      (currentToken > 0 ? tokens.find((a) => a.tokenNumber === currentToken) : null) ||
      null;
    const nextApt =
      tokens.find(
        (a) => a.opdStatus === 'waiting' && (!currentApt || a.tokenNumber > currentApt.tokenNumber)
      ) || null;

    const serializeItem = (apt) => {
      if (!apt) return null;
      const isSelf = apt.patientId?._id?.toString() === req.user._id.toString();
      return {
        appointmentId: apt._id,
        bookingCode: apt.appointmentId,
        tokenNumber: apt.tokenNumber,
        startTime: apt.startTime,
        opdStatus: apt.opdStatus || 'waiting',
        patientName: isDoctorOwner || isSelf ? apt.patientId?.name || 'Patient' : `Patient #${apt.tokenNumber}`,
        isSelf,
      };
    };

    res.status(200).json({
      success: true,
      date,
      doctorId,
      currentToken,
      totalTokens: tokens.length,
      waitingCount: tokens.filter((a) => (a.opdStatus || 'waiting') === 'waiting').length,
      servedCount: tokens.filter((a) => a.opdStatus === 'served').length,
      estimatedMinutesPerPatient: queueDoc?.estimatedMinutesPerPatient || 10,
      lastCalledAt: queueDoc?.lastCalledAt || null,
      currentAppointment: serializeItem(currentApt),
      nextAppointment: serializeItem(nextApt),
      queue: tokens.map(serializeItem),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get live OPD queue summaries for logged-in patient's confirmed In-Clinic visits
// @route   GET /api/opd/my-queues
// @access  Protected
const getMyOpdQueues = async (req, res, next) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const myClinicApts = await Appointment.find({
      patientId: req.user._id,
      consultationType: 'In-Clinic Visit',
      status: 'confirmed',
      appointmentDate: { $gte: today },
    })
      .sort({ appointmentDate: 1, startTime: 1 })
      .populate('doctorId', 'name specialization clinicName location');

    const seenKeys = new Set();
    const queueMap = new Map();

    for (const apt of myClinicApts) {
      if (!apt.doctorId?._id) continue;
      const key = `${apt.doctorId._id.toString()}|${apt.appointmentDate}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const tokens = await ensureOpdTokensForDate(apt.doctorId._id, apt.appointmentDate);
      const queueDoc = await OpdQueue.findOne({
        doctorId: apt.doctorId._id,
        date: apt.appointmentDate,
      });
      queueMap.set(key, { tokens, queueDoc });
    }

    const queues = [];
    for (const apt of myClinicApts) {
      if (!apt.doctorId?._id) continue;
      const key = `${apt.doctorId._id.toString()}|${apt.appointmentDate}`;
      const entry = queueMap.get(key);
      if (!entry) continue;

      const freshApt = entry.tokens.find((t) => t._id.toString() === apt._id.toString()) || apt;
      const currentToken = entry.queueDoc?.currentToken || 0;
      const yourToken = freshApt.tokenNumber || 1;
      const opdStatus = freshApt.opdStatus || 'waiting';
      const isYourTurn = opdStatus === 'in_consultation' || (currentToken > 0 && currentToken === yourToken);

      const patientsAhead =
        isYourTurn || opdStatus === 'served'
          ? 0
          : entry.tokens.filter(
              (t) =>
                t.tokenNumber < yourToken &&
                (t.opdStatus || 'waiting') === 'waiting'
            ).length;

      const minsPerPatient = entry.queueDoc?.estimatedMinutesPerPatient || 10;

      queues.push({
        appointmentId: freshApt._id,
        bookingCode: freshApt.appointmentId,
        doctorId: apt.doctorId._id,
        doctorName: apt.doctorId.name,
        specialization: apt.doctorId.specialization,
        clinicName: apt.doctorId.clinicName,
        appointmentDate: freshApt.appointmentDate,
        startTime: freshApt.startTime,
        yourToken,
        currentToken,
        opdStatus,
        isYourTurn,
        patientsAhead,
        estimatedWaitMinutes: patientsAhead * minsPerPatient,
        totalTokens: entry.tokens.length,
        lastCalledAt: entry.queueDoc?.lastCalledAt || null,
      });
    }

    res.status(200).json({ success: true, queues });
  } catch (error) {
    next(error);
  }
};

// @desc    Advance OPD queue to next waiting patient (or specified appointmentId)
// @route   POST /api/opd/call-next
// @access  Protected (Doctor)
const callNextOpdToken = async (req, res, next) => {
  try {
    const doctor = await DoctorProfile.findOne({ userId: req.user._id });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found.' });
    }

    const today = new Date().toISOString().slice(0, 10);
    let date = (req.body.date || '').trim();

    if (!date) {
      const todayCount = await Appointment.countDocuments({
        doctorId: doctor._id,
        appointmentDate: today,
        consultationType: 'In-Clinic Visit',
        status: 'confirmed',
      });
      if (todayCount > 0) {
        date = today;
      } else {
        const nextUpcoming = await Appointment.findOne({
          doctorId: doctor._id,
          consultationType: 'In-Clinic Visit',
          status: 'confirmed',
          appointmentDate: { $gte: today },
        }).sort({ appointmentDate: 1, startTime: 1 });
        date = nextUpcoming?.appointmentDate || today;
      }
    }

    const tokens = await ensureOpdTokensForDate(doctor._id, date);
    if (tokens.length === 0) {
      return res.status(200).json({
        success: true,
        empty: true,
        date,
        message: `No confirmed In-Clinic visits scheduled for ${date}.`,
      });
    }

    let queueDoc = await OpdQueue.findOne({ doctorId: doctor._id, date });

    // Mark currently active in_consultation token as served before moving on
    const currentlyActive = tokens.find((a) => a.opdStatus === 'in_consultation');
    if (currentlyActive) {
      currentlyActive.opdStatus = 'served';
      await currentlyActive.save();
    }

    let targetApt = null;
    if (req.body.appointmentId) {
      targetApt = tokens.find((a) => a._id.toString() === String(req.body.appointmentId));
    }
    if (!targetApt) {
      targetApt =
        tokens.find(
          (a) =>
            (a.opdStatus || 'waiting') === 'waiting' &&
            (!queueDoc?.currentToken || a.tokenNumber > queueDoc.currentToken)
        ) || tokens.find((a) => (a.opdStatus || 'waiting') === 'waiting');
    }

    if (!targetApt) {
      // Reset cycle only if doctor explicitly asks, otherwise inform all tokens served
      if (req.body.restart) {
        await Appointment.updateMany(
          {
            doctorId: doctor._id,
            appointmentDate: date,
            consultationType: 'In-Clinic Visit',
            status: 'confirmed',
          },
          { $set: { opdStatus: 'waiting' } }
        );
        const refreshed = await ensureOpdTokensForDate(doctor._id, date);
        targetApt = refreshed[0];
      } else {
        return res.status(200).json({
          success: true,
          finished: true,
          date,
          currentToken: queueDoc?.currentToken || 0,
          message: `All ${tokens.length} OPD tokens for ${date} have been called.`,
        });
      }
    }

    targetApt.opdStatus = 'in_consultation';
    await targetApt.save();

    queueDoc = await OpdQueue.findOneAndUpdate(
      { doctorId: doctor._id, date },
      {
        $set: {
          currentToken: targetApt.tokenNumber,
          activeAppointmentId: targetApt._id,
          lastCalledAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    const tokenLabel = `#${String(targetApt.tokenNumber).padStart(2, '0')}`;
    const nextInLine = tokens.find(
      (a) =>
        a._id.toString() !== targetApt._id.toString() &&
        a.tokenNumber > targetApt.tokenNumber &&
        (a.opdStatus || 'waiting') === 'waiting'
    );

    await Promise.all([
      createNotification({
        userId: targetApt.patientId?._id || targetApt.patientId,
        title: `Your Turn — OPD Token ${tokenLabel}`,
        message: `${doctor.name} (${doctor.clinicName}) is calling Token ${tokenLabel} (${targetApt.startTime}). Please proceed to the cabin.`,
        type: 'opd',
        link: '/patient-dashboard',
        metadata: { appointmentId: targetApt._id, tokenNumber: targetApt.tokenNumber },
      }),
      nextInLine
        ? createNotification({
            userId: nextInLine.patientId?._id || nextInLine.patientId,
            title: `Get Ready — Token #${String(nextInLine.tokenNumber).padStart(2, '0')} Next`,
            message: `Token ${tokenLabel} is now in consultation with ${doctor.name}. You are next in line.`,
            type: 'opd',
            link: '/patient-dashboard',
            metadata: { appointmentId: nextInLine._id, tokenNumber: nextInLine.tokenNumber },
          })
        : Promise.resolve(),
    ]);

    res.status(200).json({
      success: true,
      date,
      currentToken: targetApt.tokenNumber,
      message: `Calling Token ${tokenLabel}: ${targetApt.patientId?.name || 'Patient'} (${targetApt.startTime})`,
      currentAppointment: {
        appointmentId: targetApt._id,
        tokenNumber: targetApt.tokenNumber,
        patientName: targetApt.patientId?.name || 'Patient',
        startTime: targetApt.startTime,
      },
      nextAppointment: nextInLine
        ? {
            appointmentId: nextInLine._id,
            tokenNumber: nextInLine.tokenNumber,
            patientName: nextInLine.patientId?.name || 'Patient',
            startTime: nextInLine.startTime,
          }
        : null,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDoctorOpdQueue,
  getMyOpdQueues,
  callNextOpdToken,
};
