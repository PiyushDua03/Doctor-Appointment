const crypto = require('crypto');
const Appointment = require('../models/Appointment');
const DoctorProfile = require('../models/DoctorProfile');
const Slot = require('../models/Slot');
const { createNotification } = require('../utils/notificationHelper');
const { ensureOpdTokensForDate } = require('../utils/opdHelper');

const PLATFORM_FEE = 49;
const pendingPaymentOrders = new Map();

function getPaymentSecret() {
  return process.env.RAZORPAY_KEY_SECRET || process.env.JWT_SECRET || 'doctorp_payment_secret_2026';
}

function signPaymentPayload(orderId, paymentId, userId, totalAmount) {
  return crypto
    .createHmac('sha256', getPaymentSecret())
    .update(`${orderId}|${paymentId}|${userId}|${totalAmount}`)
    .digest('hex');
}

function purgeExpiredOrders() {
  const now = Date.now();
  for (const [id, order] of pendingPaymentOrders.entries()) {
    if (order.expiresAt < now) {
      pendingPaymentOrders.delete(id);
    }
  }
}

// @desc    Create a server-verified payment order before checkout
// @route   POST /api/appointments/payment/create-order
// @access  Protected
const createPaymentOrder = async (req, res, next) => {
  try {
    purgeExpiredOrders();
    const { doctorId, appointmentDate, startTime, paymentMode = 'online' } = req.body;

    if (!doctorId || !appointmentDate || !startTime) {
      return res.status(400).json({
        success: false,
        message: 'Doctor ID, appointment date, and time slot are required to initiate payment.',
      });
    }

    const appointmentDateTime = new Date(`${appointmentDate}T${startTime}:00`);
    const now = new Date();
    if (appointmentDateTime < new Date(now.getTime() - 10 * 60 * 1000)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot initiate payment for a past date or time slot.',
      });
    }

    const doctor = await DoctorProfile.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found.' });
    }

    const existingConflict = await Appointment.findOne({
      doctorId,
      appointmentDate,
      startTime,
      status: { $in: ['pending', 'confirmed'] },
    });

    if (existingConflict) {
      return res.status(409).json({
        success: false,
        message: 'This slot has already been booked. Please choose another time slot.',
      });
    }

    const consultationFee = Number(doctor.consultationFee) || 500;
    const platformFee = paymentMode === 'clinic' ? 0 : PLATFORM_FEE;
    const totalAmount = consultationFee + platformFee;
    const orderId = `order_DRP_${Date.now().toString(36).toUpperCase()}_${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const expiresAt = Date.now() + 15 * 60 * 1000;

    pendingPaymentOrders.set(orderId, {
      orderId,
      userId: req.user._id.toString(),
      doctorId: doctor._id.toString(),
      appointmentDate,
      startTime,
      consultationFee,
      platformFee,
      totalAmount,
      verified: false,
      expiresAt,
    });

    res.status(201).json({
      success: true,
      order: {
        orderId,
        consultationFee,
        platformFee,
        totalAmount,
        currency: 'INR',
        expiresAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Validate payment method & issue cryptographic verification signature
// @route   POST /api/appointments/payment/verify
// @access  Protected
const verifyPayment = async (req, res, next) => {
  try {
    purgeExpiredOrders();
    const { orderId, method = 'upi', upiId, card, bank } = req.body;

    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Payment order ID is required.' });
    }

    const order = pendingPaymentOrders.get(orderId);
    if (!order || order.userId !== req.user._id.toString()) {
      return res.status(404).json({
        success: false,
        message: 'Payment session expired or invalid. Please reopen checkout.',
      });
    }

    if (order.expiresAt < Date.now()) {
      pendingPaymentOrders.delete(orderId);
      return res.status(400).json({
        success: false,
        message: 'Payment session timed out. Please try again.',
      });
    }

    let paymentMethodLabel = 'UPI / Online';
    let paymentStatus = 'paid';
    let finalPlatformFee = PLATFORM_FEE;

    if (method === 'upi') {
      const cleanUpi = (upiId || '').trim();
      if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(cleanUpi)) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid UPI ID (e.g., name@okhdfcbank).',
        });
      }
      paymentMethodLabel = `UPI (${cleanUpi})`;
    } else if (method === 'card') {
      const digits = (card?.number || '').replace(/\s+/g, '');
      const expiry = (card?.expiry || '').trim();
      const cvv = (card?.cvv || '').trim();
      const holder = (card?.name || '').trim();

      if (!/^\d{16}$/.test(digits)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid 16-digit card number.' });
      }
      const expMatch = /^(\d{2})\/(\d{2})$/.exec(expiry);
      if (!expMatch || Number(expMatch[1]) < 1 || Number(expMatch[1]) > 12) {
        return res.status(400).json({ success: false, message: 'Please enter a valid expiry date (MM/YY).' });
      }
      const expYear = 2000 + Number(expMatch[2]);
      const expMonth = Number(expMatch[1]);
      const now = new Date();
      if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
        return res.status(400).json({ success: false, message: 'Card expiry date cannot be in the past.' });
      }
      if (!/^\d{3,4}$/.test(cvv)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid 3-digit CVV.' });
      }
      if (holder.length < 2) {
        return res.status(400).json({ success: false, message: 'Please enter the cardholder name.' });
      }
      paymentMethodLabel = `Card (•••• ${digits.slice(-4)})`;
    } else if (method === 'netbanking') {
      if (!bank || !bank.trim()) {
        return res.status(400).json({ success: false, message: 'Please select a bank for NetBanking.' });
      }
      paymentMethodLabel = `NetBanking (${bank.trim()})`;
    } else if (method === 'clinic') {
      paymentMethodLabel = 'Pay at Clinic';
      paymentStatus = 'pay_at_clinic';
      finalPlatformFee = 0;
    } else {
      return res.status(400).json({ success: false, message: 'Unsupported payment method.' });
    }

    const totalAmount = order.consultationFee + finalPlatformFee;
    const paymentId =
      method === 'clinic'
        ? `CLINIC-${Date.now().toString(36).toUpperCase()}`
        : `pay_DRP_${Date.now().toString(36).toUpperCase()}_${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const signature = signPaymentPayload(orderId, paymentId, req.user._id.toString(), totalAmount);

    order.platformFee = finalPlatformFee;
    order.totalAmount = totalAmount;
    order.paymentId = paymentId;
    order.paymentMethod = paymentMethodLabel;
    order.paymentStatus = paymentStatus;
    order.signature = signature;
    order.verified = true;

    res.status(200).json({
      success: true,
      message: paymentStatus === 'pay_at_clinic' ? 'Pay at Clinic confirmed' : 'Payment verified successfully',
      verification: {
        orderId,
        paymentId,
        signature,
        paymentMethod: paymentMethodLabel,
        paymentStatus,
        consultationFee: order.consultationFee,
        platformFee: finalPlatformFee,
        totalAmount,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Book a new appointment with concurrency & conflict protection
// @route   POST /api/appointments
// @access  Protected (Patient, Doctor, Admin)
const createAppointment = async (req, res, next) => {
  try {
    const {
      doctorId,
      appointmentDate,
      date,
      startTime,
      time,
      reason,
      notes,
      consultationType,
      paymentMethod,
      paymentStatus,
      transactionId,
      paymentOrderId,
      paymentSignature,
      triageSummary,
    } = req.body;
    const patientId = req.user._id;

    const aptDate = appointmentDate || date;
    const aptTime = startTime || time;

    if (!doctorId || !aptDate || !aptTime) {
      return res.status(400).json({
        success: false,
        message: 'Doctor ID, appointment date, and time slot are required.',
      });
    }

    // Server-side validation: Reject past bookings
    const appointmentDateTime = new Date(`${aptDate}T${aptTime}:00`);
    const now = new Date();
    if (appointmentDateTime < new Date(now.getTime() - 10 * 60 * 1000)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot book appointments for a past date or time.',
      });
    }

    // Verify doctor exists
    const doctor = await DoctorProfile.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found.' });
    }

    // Check server-side booking conflict: Active appointment for this doctor, date, and time
    const existingConflict = await Appointment.findOne({
      doctorId,
      appointmentDate: aptDate,
      startTime: aptTime,
      status: { $in: ['pending', 'confirmed'] },
    });

    if (existingConflict) {
      return res.status(409).json({
        success: false,
        message: 'Conflict: This appointment time slot has already been booked. Please choose another slot.',
      });
    }

    // Resolve server-authoritative payment fields
    let finalFee = doctor.consultationFee || 500;
    let finalPlatformFee = 0;
    let finalPaymentStatus = paymentStatus === 'pay_at_clinic' ? 'pay_at_clinic' : 'paid';
    let finalPaymentMethod = paymentMethod || 'UPI / Online';
    let finalTransactionId =
      transactionId || `TXN-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    let finalOrderId = '';

    if (paymentOrderId) {
      const order = pendingPaymentOrders.get(paymentOrderId);
      if (!order || !order.verified || order.userId !== patientId.toString()) {
        return res.status(400).json({
          success: false,
          message: 'Payment verification failed or expired. Please complete payment again.',
        });
      }

      const expectedSignature = signPaymentPayload(
        order.orderId,
        order.paymentId,
        patientId.toString(),
        order.totalAmount
      );
      if (paymentSignature !== expectedSignature) {
        return res.status(400).json({
          success: false,
          message: 'Invalid payment signature. Transaction could not be verified.',
        });
      }

      finalFee = order.totalAmount;
      finalPlatformFee = order.platformFee;
      finalPaymentStatus = order.paymentStatus;
      finalPaymentMethod = order.paymentMethod;
      finalTransactionId = order.paymentId;
      finalOrderId = order.orderId;
      pendingPaymentOrders.delete(paymentOrderId);
    }

    // Create the appointment atomically
    const appointment = await Appointment.create({
      doctorId,
      patientId,
      appointmentDate: aptDate,
      startTime: aptTime,
      consultationType: consultationType || 'In-Clinic Visit',
      reason: reason || 'General Healthcare Consultation',
      notes: notes || '',
      fee: finalFee,
      platformFee: finalPlatformFee,
      paymentStatus: finalPaymentStatus,
      paymentMethod: finalPaymentMethod,
      paymentOrderId: finalOrderId,
      transactionId: finalTransactionId,
      status: finalPaymentStatus === 'pay_at_clinic' ? 'pending' : 'confirmed',
      ...(triageSummary ? { triageSummary } : {}),
    });

    // Update or mark slot as booked
    await Slot.findOneAndUpdate(
      { doctorId, date: aptDate, time: aptTime },
      {
        $set: {
          status: 'booked',
          bookedBy: patientId,
          lockedBy: null,
          lockedUntil: null,
        },
      },
      { upsert: true }
    );

    if (appointment.status === 'confirmed' && appointment.consultationType === 'In-Clinic Visit') {
      await ensureOpdTokensForDate(doctorId, aptDate);
    }

    const populatedAppointment = await Appointment.findById(appointment._id)
      .populate('doctorId', 'name specialization clinicName location profileImage consultationFee userId')
      .populate('patientId', 'name email phone avatar');

    await Promise.all([
      createNotification({
        userId: doctor.userId,
        title: 'New Appointment Booked',
        message: `${req.user.name || 'A patient'} booked ${appointment.consultationType} for ${aptDate} at ${aptTime}.`,
        type: 'appointment',
        link: '/doctor-dashboard',
        metadata: { appointmentId: appointment._id },
      }),
      createNotification({
        userId: patientId,
        title: appointment.status === 'confirmed' ? 'Booking Confirmed' : 'Booking Request Sent',
        message: `Your ${appointment.consultationType} with ${doctor.name} on ${aptDate} at ${aptTime} is ${appointment.status}.`,
        type: 'appointment',
        link: '/my-appointments',
        metadata: { appointmentId: appointment._id },
      }),
    ]);

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully!',
      appointment: populatedAppointment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get appointments for the logged-in user (patient or doctor)
// @route   GET /api/appointments/my
// @access  Protected
const getMyAppointments = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    let query = {};

    if (req.user.role === 'patient') {
      query.patientId = req.user._id;
    } else if (req.user.role === 'doctor') {
      const doctorProfile = await DoctorProfile.findOne({ userId: req.user._id });
      if (!doctorProfile) {
        return res.status(200).json({ success: true, count: 0, appointments: [] });
      }
      query.doctorId = doctorProfile._id;
    } else if (req.user.role === 'admin') {
      // Admin can see all via /my or query param
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const total = await Appointment.countDocuments(query);
    const appointments = await Appointment.find(query)
      .sort({ appointmentDate: -1, startTime: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('doctorId', 'name specialization clinicName location profileImage consultationFee rating')
      .populate('patientId', 'name email phone avatar gender age');

    res.status(200).json({
      success: true,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      appointments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single appointment details
// @route   GET /api/appointments/:id
// @access  Protected
const getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('doctorId', 'name specialization clinicName location profileImage consultationFee rating')
      .populate('patientId', 'name email phone avatar gender age');

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    // Authorization check: patient owns it OR doctor owns it OR admin
    const isPatient = appointment.patientId && appointment.patientId._id.toString() === req.user._id.toString();
    const isDoctor = req.user.role === 'doctor'; // Further check below
    const isAdmin = req.user.role === 'admin';

    if (!isPatient && !isAdmin) {
      if (isDoctor) {
        const doctorProfile = await DoctorProfile.findOne({ userId: req.user._id });
        if (!doctorProfile || appointment.doctorId._id.toString() !== doctorProfile._id.toString()) {
          return res.status(403).json({ success: false, message: 'Not authorized to view this appointment.' });
        }
      } else {
        return res.status(403).json({ success: false, message: 'Not authorized to view this appointment.' });
      }
    }

    res.status(200).json({ success: true, appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel an appointment
// @route   PATCH /api/appointments/:id/cancel
// @access  Protected
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    // Authorization check
    if (req.user.role === 'patient' && appointment.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this appointment.' });
    }
    if (req.user.role === 'doctor') {
      const doctor = await DoctorProfile.findOne({ userId: req.user._id });
      if (!doctor || appointment.doctorId.toString() !== doctor._id.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized to cancel this appointment.' });
      }
    }

    if (appointment.status === 'completed') {
      return res.status(400).json({ success: false, message: 'Cannot cancel an already completed appointment.' });
    }

    appointment.status = 'cancelled';
    if (appointment.paymentStatus === 'paid') {
      appointment.paymentStatus = 'refunded';
    }
    if (req.body.reason) {
      appointment.notes = `Cancelled: ${req.body.reason}`;
    }
    await appointment.save();

    // Release the slot
    await Slot.findOneAndUpdate(
      { doctorId: appointment.doctorId, date: appointment.appointmentDate, time: appointment.startTime },
      { $set: { status: 'available', bookedBy: null, lockedBy: null, lockedUntil: null } }
    );

    const doctor = await DoctorProfile.findById(appointment.doctorId);
    if (req.user.role === 'patient' && doctor?.userId) {
      await createNotification({
        userId: doctor.userId,
        title: 'Appointment Cancelled by Patient',
        message: `Consultation on ${appointment.appointmentDate} at ${appointment.startTime} was cancelled.`,
        type: 'appointment',
        link: '/doctor-dashboard',
        metadata: { appointmentId: appointment._id },
      });
    } else {
      await createNotification({
        userId: appointment.patientId,
        title: appointment.paymentStatus === 'refunded' ? 'Appointment Cancelled & Refund Initiated' : 'Appointment Cancelled',
        message: `Your visit with ${doctor?.name || 'Doctor'} on ${appointment.appointmentDate} at ${appointment.startTime} was cancelled.${appointment.paymentStatus === 'refunded' ? ' Refund initiated.' : ''}`,
        type: appointment.paymentStatus === 'refunded' ? 'payment' : 'appointment',
        link: '/my-appointments',
        metadata: { appointmentId: appointment._id },
      });
    }

    res.status(200).json({
      success: true,
      message:
        appointment.paymentStatus === 'refunded'
          ? 'Appointment cancelled and refund initiated to your original payment method.'
          : 'Appointment cancelled successfully.',
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update appointment status (confirm, complete, reject)
// @route   PATCH /api/appointments/:id/status
// @access  Protected (Doctor, Admin)
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    const validStatuses = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    // Role check: Doctor can only update their own appointments
    if (req.user.role === 'doctor') {
      const doctor = await DoctorProfile.findOne({ userId: req.user._id });
      if (!doctor || appointment.doctorId.toString() !== doctor._id.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized to modify this appointment.' });
      }
    }

    appointment.status = status;
    if (notes) appointment.notes = notes;
    if (req.body.prescription) appointment.prescription = req.body.prescription;
    await appointment.save();

    // If rejected or cancelled, free up the slot
    if (status === 'rejected' || status === 'cancelled') {
      await Slot.findOneAndUpdate(
        { doctorId: appointment.doctorId, date: appointment.appointmentDate, time: appointment.startTime },
        { $set: { status: 'available', bookedBy: null, lockedBy: null, lockedUntil: null } }
      );
    }

    if (status === 'confirmed' && appointment.consultationType === 'In-Clinic Visit') {
      await ensureOpdTokensForDate(appointment.doctorId, appointment.appointmentDate);
      const updated = await Appointment.findById(appointment._id);
      if (updated?.tokenNumber) {
        appointment.tokenNumber = updated.tokenNumber;
      }
    }

    const docProfile = await DoctorProfile.findById(appointment.doctorId);
    const statusNotifMap = {
      confirmed: {
        title: 'Appointment Confirmed',
        message: `${docProfile?.name || 'Your doctor'} confirmed your ${appointment.consultationType} for ${appointment.appointmentDate} at ${appointment.startTime}.`,
        type: 'appointment',
        link: '/my-appointments',
      },
      rejected: {
        title: 'Appointment Request Declined',
        message: `${docProfile?.name || 'The clinic'} could not accept your ${appointment.appointmentDate} (${appointment.startTime}) slot. Please choose another time.`,
        type: 'appointment',
        link: '/doctors',
      },
      completed: {
        title: appointment.prescription ? 'Digital Prescription Ready' : 'Consultation Completed',
        message: appointment.prescription
          ? `${docProfile?.name || 'Your doctor'} issued your digital prescription for ${appointment.appointmentDate}.`
          : `Your consultation with ${docProfile?.name || 'your doctor'} on ${appointment.appointmentDate} is marked completed.`,
        type: appointment.prescription ? 'prescription' : 'appointment',
        link: '/patient-dashboard',
      },
    };
    if (statusNotifMap[status]) {
      await createNotification({
        userId: appointment.patientId,
        ...statusNotifMap[status],
        metadata: { appointmentId: appointment._id },
      });
    }

    res.status(200).json({
      success: true,
      message: `Appointment status updated to ${status}.`,
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reschedule an existing appointment to a new date/time slot
// @route   PATCH /api/appointments/:id/reschedule
// @access  Protected (Owning Patient, Owning Doctor, Admin)
const rescheduleAppointment = async (req, res, next) => {
  try {
    const newDate = (req.body.appointmentDate || req.body.date || '').trim();
    const newTime = (req.body.startTime || req.body.time || '').trim();

    if (!newDate || !newTime) {
      return res.status(400).json({
        success: false,
        message: 'New appointment date and time slot are required.',
      });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    const doctor = await DoctorProfile.findById(appointment.doctorId);

    if (req.user.role === 'patient' && appointment.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to reschedule this appointment.' });
    }
    if (req.user.role === 'doctor') {
      if (!doctor || doctor.userId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized to reschedule this appointment.' });
      }
    }

    if (['completed', 'cancelled', 'rejected'].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot reschedule an appointment that is already ${appointment.status}.`,
      });
    }

    if (appointment.appointmentDate === newDate && appointment.startTime === newTime) {
      return res.status(400).json({
        success: false,
        message: 'Please select a different date or time slot.',
      });
    }

    const targetDateTime = new Date(`${newDate}T${newTime}:00`);
    if (Number.isNaN(targetDateTime.getTime()) || targetDateTime < new Date(Date.now() - 10 * 60 * 1000)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot reschedule to a past date or time slot.',
      });
    }

    const conflict = await Appointment.findOne({
      _id: { $ne: appointment._id },
      doctorId: appointment.doctorId,
      appointmentDate: newDate,
      startTime: newTime,
      status: { $in: ['pending', 'confirmed'] },
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: 'Selected slot is already booked. Please choose another available slot.',
      });
    }

    const heldSlot = await Slot.findOne({
      doctorId: appointment.doctorId,
      date: newDate,
      time: newTime,
    });
    if (
      heldSlot &&
      heldSlot.status === 'locked' &&
      heldSlot.lockedUntil > new Date() &&
      heldSlot.lockedBy?.toString() !== req.user._id.toString()
    ) {
      return res.status(409).json({
        success: false,
        message: 'This slot is currently held by another patient.',
      });
    }

    const oldDate = appointment.appointmentDate;
    const oldTime = appointment.startTime;

    await Slot.findOneAndUpdate(
      { doctorId: appointment.doctorId, date: oldDate, time: oldTime },
      { $set: { status: 'available', bookedBy: null, lockedBy: null, lockedUntil: null } }
    );

    await Slot.findOneAndUpdate(
      { doctorId: appointment.doctorId, date: newDate, time: newTime },
      { $set: { status: 'booked', bookedBy: appointment.patientId, lockedBy: null, lockedUntil: null } },
      { upsert: true }
    );

    appointment.previousSchedule = { date: oldDate, startTime: oldTime };
    appointment.appointmentDate = newDate;
    appointment.startTime = newTime;
    appointment.rescheduledCount = (appointment.rescheduledCount || 0) + 1;
    if (oldDate !== newDate) {
      appointment.tokenNumber = null;
      appointment.opdStatus = 'waiting';
    }
    await appointment.save();

    if (appointment.status === 'confirmed' && appointment.consultationType === 'In-Clinic Visit') {
      await ensureOpdTokensForDate(appointment.doctorId, newDate);
    }

    const populated = await Appointment.findById(appointment._id)
      .populate('doctorId', 'name specialization clinicName location profileImage consultationFee userId')
      .populate('patientId', 'name email phone avatar gender age');

    await Promise.all([
      createNotification({
        userId: appointment.patientId,
        title: 'Appointment Rescheduled',
        message: `Your visit with ${doctor?.name || 'Doctor'} moved from ${oldDate} (${oldTime}) to ${newDate} at ${newTime}.`,
        type: 'appointment',
        link: '/my-appointments',
        metadata: { appointmentId: appointment._id },
      }),
      doctor?.userId
        ? createNotification({
            userId: doctor.userId,
            title: 'Patient Rescheduled Slot',
            message: `${populated.patientId?.name || 'Patient'} moved consultation from ${oldDate} (${oldTime}) to ${newDate} at ${newTime}.`,
            type: 'appointment',
            link: '/doctor-dashboard',
            metadata: { appointmentId: appointment._id },
          })
        : Promise.resolve(),
    ]);

    res.status(200).json({
      success: true,
      message: `Appointment rescheduled to ${newDate} at ${newTime}.`,
      appointment: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all appointments (Admin)
// @route   GET /api/appointments
// @access  Protected (Admin)
const getAllAppointments = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const total = await Appointment.countDocuments(query);
    const appointments = await Appointment.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('doctorId', 'name specialization clinicName')
      .populate('patientId', 'name email phone');

    res.status(200).json({
      success: true,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      appointments,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  createAppointment,
  getMyAppointments,
  getAppointmentById,
  cancelAppointment,
  rescheduleAppointment,
  updateAppointmentStatus,
  getAllAppointments,
};
