import React from 'react';
import { Calendar, Download, Printer, CheckCircle, MapPin, Clock, Stethoscope, X } from 'lucide-react';

export const DigitalPassModal = ({ isOpen, onClose, appointment }) => {
  if (!isOpen || !appointment) return null;

  const doctor = appointment.doctorId || {};
  const docName = doctor.name || 'Medical Specialist';
  const clinicName = doctor.clinicName || 'Apollo Multi-Speciality Clinic';
  const locationText = doctor.location?.city ? `${clinicName}, ${doctor.location.city}` : clinicName;
  const aptId = appointment.appointmentId || appointment._id || `APT-${Date.now()}`;

  // Download universal .ICS Calendar File
  const handleDownloadIcs = () => {
    const startHour = appointment.startTime ? appointment.startTime.split(':')[0] : '10';
    const startMin = appointment.startTime ? appointment.startTime.split(':')[1] : '00';
    const dateStr = (appointment.appointmentDate || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
    const startIso = `${dateStr}T${startHour.padStart(2, '0')}${startMin.padStart(2, '0')}00Z`;
    const endIso = `${dateStr}T${(Number(startHour) + 1).toString().padStart(2, '0')}${startMin.padStart(2, '0')}00Z`;
    const nowIso = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//DoctorP Healthcare Platform//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${aptId}@doctorp.com`,
      `DTSTAMP:${nowIso}`,
      `DTSTART:${startIso}`,
      `DTEND:${endIso}`,
      `SUMMARY:Doctor Consultation: ${docName}`,
      `DESCRIPTION:Doctor Consultation with ${docName}. Mode: ${appointment.consultationType || 'In-Clinic'}. Booking ID: ${aptId}.`,
      `LOCATION:${locationText}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', `doctorp-appointment-${aptId}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Google Calendar Web Intent
  const handleGoogleCalendar = () => {
    const title = encodeURIComponent(`Doctor Consultation: ${docName}`);
    const details = encodeURIComponent(
      `Consultation with ${docName} (${doctor.specialization || 'Specialist'}).\nBooking ID: ${aptId}\nMode: ${appointment.consultationType || 'In-Clinic'}`
    );
    const location = encodeURIComponent(locationText);
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}`;
    window.open(url, '_blank');
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px', padding: 0 }}>
        {/* Pass Header */}
        <div style={{
          background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
          color: '#ffffff',
          padding: '1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.35rem' }}>
              <span style={{ fontSize: '1.4rem' }}>🏥</span>
              <strong style={{ fontSize: '1.25rem' }}>DoctorP Digital Appointment Pass</strong>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '4px', fontSize: '0.78rem' }}>
              <CheckCircle size={14} />
              <span>Confirmed & Verified Visit</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Pass Body */}
        <div style={{ padding: '1.75rem' }}>
          {/* Booking Reference Pill */}
          <div style={{
            background: '#f8fafc',
            border: '1px dashed #cbd5e1',
            borderRadius: '12px',
            padding: '1rem',
            textAlign: 'center',
            marginBottom: '1.5rem',
          }}>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>
              Official Booking Tracking Reference ID
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0d9488', fontFamily: 'monospace', letterSpacing: '1px', marginTop: '2px' }}>
              {aptId}
            </div>
          </div>

          {/* Details Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Consulting Clinician</div>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '1rem', marginTop: '2px' }}>{docName}</div>
              <div style={{ fontSize: '0.82rem', color: '#0d9488' }}>{doctor.specialization || 'Specialist'}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Consultation Mode</div>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '1rem', marginTop: '2px' }}>
                {appointment.consultationType || 'In-Clinic Visit'}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>Status: {appointment.status || 'Confirmed'}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Appointment Schedule</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>
                <Clock size={14} color="#0d9488" />
                <span>{appointment.startTime || '10:00 AM'} — {appointment.appointmentDate}</span>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Clinic Location</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: '#0f172a', marginTop: '2px' }}>
                <MapPin size={14} color="#0d9488" />
                <span>{locationText}</span>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Payment Status</div>
              <div style={{ fontWeight: 700, color: appointment.paymentStatus === 'paid' ? '#059669' : '#d97706', fontSize: '0.95rem', marginTop: '2px' }}>
                ₹{appointment.fee || doctor.consultationFee || 500} •{' '}
                {appointment.paymentStatus === 'paid'
                  ? 'Paid Online'
                  : appointment.paymentStatus === 'refunded'
                    ? 'Refunded'
                    : 'Pay at Clinic'}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{appointment.paymentMethod || 'UPI / Online'}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Transaction ID</div>
              <div style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: '#0f172a', fontWeight: 700, marginTop: '2px' }}>
                {appointment.transactionId || 'VERIFIED'}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleGoogleCalendar}
              style={{ fontSize: '0.85rem', padding: '0.65rem' }}
            >
              <Calendar size={16} />
              <span>Google Calendar</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleDownloadIcs}
              style={{ fontSize: '0.85rem', padding: '0.65rem' }}
            >
              <Download size={16} />
              <span>Save .ICS File</span>
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => window.print()}
          >
            <Printer size={16} />
            <span>Print Appointment Pass</span>
          </button>
        </div>
      </div>
    </div>
  );
};
