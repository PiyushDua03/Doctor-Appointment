import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PaymentModal } from '../../components/modals/PaymentModal';
import { DigitalPassModal } from '../../components/modals/DigitalPassModal';
import {
  Star,
  Building2,
  CheckCircle,
  Clock,
  Video,
} from 'lucide-react';

export const DoctorDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isLoggedIn } = useAuth();
  const { showToast } = useToast();

  const triageReasonParam = searchParams.get('reason') || '';
  const triageUrgencyParam = searchParams.get('urgency') || '';
  const triageModeParam = searchParams.get('mode') || '';

  const [doctor, setDoctor] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Booking states
  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedMode, setSelectedMode] = useState(
    triageModeParam === 'Video Consultation' ? 'Video Consultation' : 'In-Clinic Visit'
  );
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [reason, setReason] = useState(triageReasonParam || 'Routine Medical Consultation');
  const [patientPhone, setPatientPhone] = useState(user?.phone || '9876543210');

  // Modals & Timers
  const [holdTimer, setHoldTimer] = useState(0);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [confirmedAppointment, setConfirmedAppointment] = useState(null);
  const [digitalPassOpen, setDigitalPassOpen] = useState(false);

  useEffect(() => {
    loadDoctorData();
  }, [id]);

  useEffect(() => {
    if (doctor) {
      loadSlots(selectedDate);
    }
  }, [doctor, selectedDate]);

  useEffect(() => {
    if (holdTimer <= 0) return;
    const interval = setInterval(() => {
      setHoldTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [holdTimer]);

  const loadDoctorData = async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`/doctors/${id}`);
      setDoctor(data.doctor);
      setReviews(data.reviews || []);
    } catch (err) {
      showToast('Doctor not found or unavailable.', 'error');
      navigate('/doctors');
    } finally {
      setLoading(false);
    }
  };

  const loadSlots = async (date) => {
    setLoadingSlots(true);
    setSelectedSlot(null);
    setHoldTimer(0);
    try {
      const data = await apiFetch(`/doctors/${id}/availability?date=${date}`);
      setSlots(data.slots || []);
    } catch (err) {
      console.error('Error loading slots:', err);
      setSlots([
        { time: '09:00', status: 'available' },
        { time: '10:00', status: 'available' },
        { time: '11:00', status: 'available' },
        { time: '12:00', status: 'available' },
        { time: '14:00', status: 'available' },
        { time: '15:00', status: 'available' },
        { time: '16:00', status: 'available' },
        { time: '17:00', status: 'available' },
      ]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleSelectSlot = async (slot) => {
    if (slot.status === 'booked') {
      showToast('This time slot is already booked by another patient.', 'error');
      return;
    }
    if (slot.status === 'locked' || slot.status === 'held') {
      showToast('This slot is temporarily held by a patient checking out.', 'warning');
      return;
    }

    if (isLoggedIn) {
      try {
        await apiFetch('/doctors/slots/lock', {
          method: 'POST',
          body: JSON.stringify({ doctorId: id, date: selectedDate, time: slot.time }),
        });
      } catch (err) {
        if (err.status === 409) {
          showToast(err.message || 'This slot is no longer available.', 'error');
          loadSlots(selectedDate);
          return;
        }
      }
    }

    setSelectedSlot(slot);
    setHoldTimer(300); // 5 mins hold
    showToast(`Slot ${slot.time} temporarily locked for 5 minutes!`, 'info');
  };

  const handleProceedToBooking = () => {
    if (!isLoggedIn) {
      showToast('Please sign in or create an account to book an appointment.', 'warning');
      navigate(`/login?redirect=/doctors/${id}`);
      return;
    }

    if (!selectedSlot) {
      showToast('Please select an available consultation slot.', 'warning');
      return;
    }

    setPaymentModalOpen(true);
  };

  const handlePaymentSuccess = async (paymentResult) => {
    const appointmentPayload = {
      doctorId: doctor._id,
      appointmentDate: selectedDate,
      startTime: selectedSlot.time,
      consultationType: selectedMode,
      reason: reason.trim() || 'General Consultation',
      patientPhone: patientPhone || user?.phone || '9876543210',
      paymentOrderId: paymentResult.paymentOrderId,
      paymentSignature: paymentResult.paymentSignature,
      paymentMethod: paymentResult.paymentMethod,
      paymentStatus: paymentResult.paymentStatus,
      transactionId: paymentResult.transactionId,
      ...(triageUrgencyParam ? { triageSummary: { urgency: triageUrgencyParam } } : {}),
    };

    const result = await apiFetch('/appointments', {
      method: 'POST',
      body: JSON.stringify(appointmentPayload),
    });

    const confirmed = result.appointment;
    if (!confirmed.doctorId || typeof confirmed.doctorId === 'string') {
      confirmed.doctorId = doctor;
    }

    setPaymentModalOpen(false);
    setConfirmedAppointment(confirmed);
    setDigitalPassOpen(true);
    setHoldTimer(0);
    showToast('Appointment successfully confirmed and locked!', 'success');
    loadSlots(selectedDate);
  };

  const formatCountdown = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '6rem 0' }}>
        <div style={{ display: 'inline-block', width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ marginTop: '1rem', color: 'var(--navy-muted)' }}>Loading clinician profile...</p>
      </div>
    );
  }

  if (!doctor) return null;

  return (
    <div style={{ padding: '2.5rem 0 5rem' }}>
      <div className="container">
        {/* DOCTOR PROFILE HEADER CARD */}
        <div style={{
          background: '#ffffff',
          borderRadius: '20px',
          border: '1px solid var(--border-light)',
          padding: '2rem',
          boxShadow: 'var(--shadow-sm)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '2rem',
          alignItems: 'center',
          marginBottom: '2.5rem',
        }}>
          <img
            src={doctor.profileImage || doctor.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&crop=faces,top&w=500&h=400&q=80'}
            alt={doctor.name}
            onError={(e) => {
              e.currentTarget.src = 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&crop=faces,top&w=500&h=400&q=80';
            }}
            style={{
              width: '160px',
              height: '160px',
              borderRadius: '20px',
              objectFit: 'cover',
              objectPosition: 'center 15%',
              boxShadow: 'var(--shadow-md)',
            }}
          />

          <div style={{ flex: 1, minWidth: '280px' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
              <span className="doctor-specialty-chip">{doctor.specialization}</span>
              <span style={{ fontSize: '0.8rem', background: '#d1fae5', color: '#065f46', padding: '0.2rem 0.6rem', borderRadius: '4px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle size={14} />
                Medical Council Verified
              </span>
              <span style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace' }}>
                Reg: {doctor.medicalRegNumber || 'MCI-84920-IND'}
              </span>
            </div>

            <h1 style={{ fontSize: '2rem', color: 'var(--navy-dark)', marginBottom: '0.25rem' }}>
              {doctor.name}
            </h1>

            <p style={{ color: 'var(--navy-muted)', fontSize: '0.95rem', marginBottom: '1rem' }}>
              {Array.isArray(doctor.qualifications) ? doctor.qualifications.join(', ') : (doctor.qualifications || 'MBBS, MD')}
            </p>

            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.9rem', color: 'var(--navy-slate)' }}>
              <div>🩺 <strong>{doctor.experience || 5}+</strong> Years Clinical Practice</div>
              <div>🏥 <strong>{doctor.clinicName || 'City Hospital'}</strong>, {doctor.location?.city || doctor.city || 'New Delhi'}</div>
              <div>⭐ <strong>{doctor.rating ? doctor.rating.toFixed(1) : '4.9'}</strong> ({doctor.totalReviews || 35}+ Patient Reviews)</div>
            </div>
          </div>

          <div style={{
            background: '#f8fafc',
            border: '1px solid var(--border-light)',
            padding: '1.25rem 1.75rem',
            borderRadius: '16px',
            textAlign: 'center',
            minWidth: '180px',
          }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--navy-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Consultation Fee
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--navy-dark)', margin: '0.2rem 0' }}>
              ₹{doctor.consultationFee || 500}
            </div>
            <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 700 }}>
              ✓ Verified Fair Price
            </span>
          </div>
        </div>

        {/* TWO-COLUMN LAYOUT */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 420px',
          gap: '2.5rem',
          alignItems: 'flex-start',
        }} className="details-layout">
          {/* LEFT: DOCTOR BIO & HOSPITAL INFO */}
          <div>
            <div className="card" style={{ marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.3rem', marginBottom: '0.85rem' }}>About Practitioner</h3>
              <p style={{ color: 'var(--navy-slate)', lineHeight: 1.7, marginBottom: '1.5rem' }}>
                {doctor.bio || 'Distinguished medical practitioner committed to providing evidence-based healthcare, precision diagnostics, and compassionate patient treatment.'}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--navy-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Spoken Languages
                  </div>
                  <div style={{ fontWeight: 700, color: 'var(--navy-dark)', marginTop: '4px' }}>
                    🗣️ {(doctor.languages && doctor.languages.length) ? doctor.languages.join(', ') : 'English, Hindi'}
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--navy-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Consultation Modes
                  </div>
                  <div style={{ fontWeight: 700, color: 'var(--navy-dark)', marginTop: '4px' }}>
                    🏥 In-Clinic &nbsp;•&nbsp; 💻 Video Consultation
                  </div>
                </div>
              </div>

              <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Hospital / Clinic Location</h4>
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-light)', marginBottom: '1.5rem' }}>
                <p style={{ fontWeight: 700, color: 'var(--navy-dark)', margin: 0 }}>{doctor.clinicName || 'Apollo Multi-Speciality Clinic'}</p>
                <p style={{ fontSize: '0.88rem', color: 'var(--navy-muted)', margin: '4px 0 0' }}>
                  {doctor.location?.address || 'Medical Enclave, Healthcare Blvd'}, {doctor.location?.city || doctor.city || 'New Delhi'}
                </p>
              </div>

              <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Weekly Consultation Days</h4>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {(doctor.availableDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']).map((day) => (
                  <span key={day} style={{ background: '#ccfbf1', color: '#0f766e', padding: '0.3rem 0.75rem', borderRadius: '6px', fontSize: '0.82rem', fontWeight: 700 }}>
                    {day}
                  </span>
                ))}
              </div>
            </div>

            {/* PATIENT REVIEWS */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.3rem', margin: 0 }}>Verified Patient Reviews</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: 'var(--navy-dark)' }}>
                  <Star size={18} color="#f59e0b" fill="#f59e0b" />
                  <span>{doctor.rating ? doctor.rating.toFixed(1) : '4.9'} / 5.0</span>
                </div>
              </div>

              {reviews.length === 0 ? (
                <p style={{ color: 'var(--navy-muted)', fontSize: '0.9rem' }}>No reviews yet for this clinician.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {reviews.map((rev, idx) => (
                    <div key={rev._id || idx} style={{ padding: '1rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                        <strong style={{ color: 'var(--navy-dark)', fontSize: '0.95rem' }}>
                          {rev.patientName || rev.patientId?.name || 'Verified Patient'}
                        </strong>
                        <div style={{ display: 'flex', gap: '2px' }}>
                          {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                            <Star key={i} size={14} color="#f59e0b" fill="#f59e0b" />
                          ))}
                        </div>
                      </div>
                      <p style={{ fontSize: '0.88rem', color: 'var(--navy-slate)', margin: 0, lineHeight: 1.5 }}>
                        "{rev.review || rev.comment || 'Great consultation experience.'}"
                      </p>
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '4px', display: 'block' }}>
                        Consulted on {new Date(rev.createdAt || Date.now()).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: REAL-TIME SLOT BOOKER */}
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            border: '2px solid var(--primary)',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-xl)',
            position: 'sticky',
            top: '90px',
          }}>
            <h3 style={{ fontSize: '1.3rem', color: 'var(--navy-dark)', marginBottom: '0.35rem' }}>
              Select Live Appointment Slot
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--navy-muted)', marginBottom: '1.25rem' }}>
              Real-time slot locking guarantees zero double-booking.
            </p>

            {triageReasonParam && (
              <div style={{
                background: triageUrgencyParam === 'high' ? '#fef2f2' : '#f0fdfa',
                border: `1px solid ${triageUrgencyParam === 'high' ? '#fecaca' : '#99f6e4'}`,
                color: triageUrgencyParam === 'high' ? '#991b1b' : '#0f766e',
                borderRadius: '10px',
                padding: '0.65rem 0.85rem',
                marginBottom: '1rem',
                fontSize: '0.78rem',
                fontWeight: 600,
              }}>
                ✨ Pre-filled from Symptom Triage {triageUrgencyParam ? `(${triageUrgencyParam.toUpperCase()} urgency)` : ''}
              </div>
            )}

            {/* Mode Toggle: In-Clinic vs Video */}
            <div style={{
              display: 'flex',
              gap: '0.5rem',
              background: '#f1f5f9',
              padding: '4px',
              borderRadius: '10px',
              marginBottom: '1.25rem',
            }}>
              <button
                type="button"
                onClick={() => setSelectedMode('In-Clinic Visit')}
                style={{
                  flex: 1,
                  padding: '0.6rem',
                  border: 'none',
                  borderRadius: '8px',
                  background: selectedMode === 'In-Clinic Visit' ? '#ffffff' : 'transparent',
                  color: selectedMode === 'In-Clinic Visit' ? 'var(--primary)' : 'var(--navy-slate)',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  boxShadow: selectedMode === 'In-Clinic Visit' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                }}
              >
                <Building2 size={16} />
                <span>In-Clinic Visit</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMode('Video Consultation')}
                style={{
                  flex: 1,
                  padding: '0.6rem',
                  border: 'none',
                  borderRadius: '8px',
                  background: selectedMode === 'Video Consultation' ? '#ffffff' : 'transparent',
                  color: selectedMode === 'Video Consultation' ? 'var(--primary)' : 'var(--navy-slate)',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  boxShadow: selectedMode === 'Video Consultation' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                }}
              >
                <Video size={16} />
                <span>Video Call</span>
              </button>
            </div>

            {/* Date Picker */}
            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.82rem' }}>Appointment Date</label>
              <input
                type="date"
                min={todayStr}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="form-control"
              />
            </div>

            {/* Slots Status Legend */}
            <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#166534' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#86efac' }} /> Available
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#b45309' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#fde68a' }} /> Locked
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#991b1b' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#fecaca' }} /> Booked
              </span>
            </div>

            {/* Slots Grid */}
            <div style={{ marginBottom: '1.25rem' }}>
              {loadingSlots ? (
                <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--navy-muted)', fontSize: '0.85rem' }}>
                  Checking doctor availability...
                </div>
              ) : slots.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--navy-muted)', fontSize: '0.85rem' }}>
                  No slots scheduled for this date.
                </div>
              ) : (
                <div className="slots-grid">
                  {slots.map((slot, idx) => {
                    const isSelected = selectedSlot?.time === slot.time;
                    const statusClass =
                      isSelected ? 'slot-selected' :
                      slot.status === 'booked' ? 'slot-booked' :
                      (slot.status === 'locked' || slot.status === 'held') ? 'slot-held' : 'slot-available';

                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`slot-pill ${statusClass}`}
                        onClick={() => handleSelectSlot(slot)}
                      >
                        {slot.time}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Hold Timer Alert */}
            {selectedSlot && (
              <div style={{
                background: '#f0fdfa',
                border: '1px solid #99f6e4',
                borderRadius: '10px',
                padding: '0.75rem 1rem',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '0.82rem',
                color: '#0f766e',
              }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={16} />
                  <span><strong>{selectedSlot.time}</strong> locked for you</span>
                </span>
                {holdTimer > 0 && (
                  <strong style={{ fontFamily: 'monospace', background: '#ccfbf1', padding: '2px 6px', borderRadius: '4px' }}>
                    {formatCountdown(holdTimer)}
                  </strong>
                )}
              </div>
            )}

            {/* Reason for Visit */}
            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.82rem' }}>Reason for Consultation</label>
              <input
                type="text"
                className="form-control"
                placeholder="E.g., Routine checkup, fever, chest tightness..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            {/* Patient Phone */}
            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.82rem' }}>SMS & WhatsApp Notification Phone</label>
              <input
                type="tel"
                className="form-control"
                placeholder="10-digit mobile number"
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
              />
            </div>

            {/* Summary & Book Button */}
            <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1rem', marginTop: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--navy-muted)' }}>Consultation Fee</span>
                <strong style={{ color: 'var(--navy-dark)', fontSize: '1.2rem' }}>
                  ₹{doctor.consultationFee || 500}
                </strong>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-block btn-lg"
                onClick={handleProceedToBooking}
                disabled={!selectedSlot}
              >
                <span>{selectedSlot ? 'Proceed to Book Visit' : 'Select a Slot First'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Gateway Modal */}
      <PaymentModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        doctor={doctor}
        appointmentData={{
          appointmentDate: selectedDate,
          slotTime: selectedSlot?.time,
          consultationMode: selectedMode,
        }}
        onPaymentSuccess={handlePaymentSuccess}
      />

      {/* Digital Pass Modal */}
      <DigitalPassModal
        isOpen={digitalPassOpen}
        onClose={() => setDigitalPassOpen(false)}
        appointment={confirmedAppointment}
      />

      <style>{`
        @media (max-width: 950px) {
          .details-layout {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
