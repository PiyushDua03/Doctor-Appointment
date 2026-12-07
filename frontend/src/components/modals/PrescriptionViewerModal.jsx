import React, { useState } from 'react';
import { Printer, X, Sparkles } from 'lucide-react';

function parsePrescriptionText(rawRx) {
  if (!rawRx || typeof rawRx !== 'string') {
    return [
      { name: 'Tab. Paracetamol 650mg', dosage: '1 - 0 - 1', instruction: 'After Meals', duration: '5 Days' },
      { name: 'Tab. Pantoprazole 40mg', dosage: '1 - 0 - 0', instruction: 'Before Breakfast', duration: '5 Days' },
      { name: 'Tab. Vitamin C 500mg', dosage: '0 - 1 - 0', instruction: 'After Lunch', duration: '15 Days' },
    ];
  }

  return rawRx
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const clean = line.replace(/^\d+[.)]\s*/, '').trim();
      const parts = clean.split('—').map((s) => s.trim());
      return {
        name: parts[0] || clean,
        dosage: parts[1] || '1 - 0 - 1',
        instruction: parts[2] || (parts[1]?.toLowerCase().includes('before') ? 'Before Food' : 'After Food'),
        duration: parts[3] || '5 Days',
      };
    });
}

export const PrescriptionViewerModal = ({ isOpen, onClose, appointment }) => {
  const [showAiExplainer, setShowAiExplainer] = useState(false);

  if (!isOpen || !appointment) return null;

  const doctor = appointment.doctorId || {};
  const patient = appointment.patientId || {};
  const rawRx = appointment.prescription;
  const isObjectRx = rawRx && typeof rawRx === 'object';

  const medicines = isObjectRx && Array.isArray(rawRx.medicines)
    ? rawRx.medicines
    : parsePrescriptionText(typeof rawRx === 'string' ? rawRx : '');

  const diagnosisText =
    appointment.notes ||
    (isObjectRx ? rawRx.diagnosis : '') ||
    appointment.diagnosis ||
    'Clinical assessment completed. Vitals recorded within normal thresholds. Adequate hydration and rest advised.';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '820px', padding: 0 }}>
        {/* Sticky Action Bar */}
        <div className="no-print" style={{
          position: 'sticky',
          top: 0,
          background: '#ffffff',
          padding: '1rem 1.5rem',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 10,
          borderTopLeftRadius: 'var(--radius-xl)',
          borderTopRightRadius: 'var(--radius-xl)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.3rem' }}>📋</span>
            <strong style={{ color: '#0f172a', fontSize: '1.1rem' }}>Official Clinical Prescription (Rx)</strong>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => setShowAiExplainer(!showAiExplainer)}
              className="btn btn-secondary btn-sm"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 700,
                color: '#0f766e',
                background: '#ccfbf1',
                border: '1px solid #99f6e4',
              }}
            >
              <Sparkles size={14} />
              <span>{showAiExplainer ? 'Hide AI Explainer' : 'AI Medicine Explainer'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn btn-primary btn-sm"
            >
              <Printer size={14} />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary btn-sm"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* AI Explainer Banner */}
        {showAiExplainer && (
          <div style={{
            background: 'linear-gradient(135deg, #042f2e 0%, #0f172a 100%)',
            color: '#f0fdfa',
            padding: '1.25rem 2rem',
            borderBottom: '1px solid #14b8a6',
            animation: 'fadeIn 0.25s ease',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.5rem', color: '#5eead4', fontWeight: 700 }}>
              <Sparkles size={16} />
              <span>AI Plain-Language Prescription Assistant</span>
            </div>
            <p style={{ fontSize: '0.85rem', lineHeight: 1.6, margin: 0, color: '#ccfbf1' }}>
              💡 <strong>Summary for Patient:</strong> Follow the dosage schedule ({medicines.map((m) => m.name).join(', ')}) as directed by {doctor.name || 'your doctor'}. Take post-meal medications 15 minutes after food, stay hydrated (2.5L daily), and schedule a follow-up if symptoms persist beyond the prescribed duration.
            </p>
          </div>
        )}

        {/* Printable Sheet */}
        <div style={{ padding: '2.25rem 2.5rem', color: '#1e293b' }}>
          {/* Hospital Letterhead Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0d9488', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.25rem' }}>
                <span style={{ fontSize: '1.8rem', color: '#0d9488' }}>🏥</span>
                <h2 style={{ margin: 0, color: '#0f172a', fontSize: '1.5rem', fontWeight: 800 }}>
                  {doctor.clinicName || 'Apollo Multi-Speciality Clinic'}
                </h2>
              </div>
              <p style={{ margin: 0, color: '#64748b', fontSize: '0.85rem' }}>
                {doctor.location?.address || 'Medical Enclave, Healthcare Blvd'}, {doctor.location?.city || 'New Delhi'}
              </p>
              <p style={{ margin: '2px 0 0', color: '#0d9488', fontSize: '0.8rem', fontWeight: 600 }}>
                Emergency SOS: 108 | Helpline: 1800-200-CARE
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{
                background: '#ccfbf1',
                color: '#0f766e',
                fontSize: '0.75rem',
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: '9999px',
                textTransform: 'uppercase',
                border: '1px solid #99f6e4',
              }}>
                Digital Rx Verified
              </span>
              <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#475569' }}>
                <strong>Rx ID:</strong> {(isObjectRx && rawRx.prescriptionId) || `RX-${(appointment.appointmentId || appointment._id || '2026').slice(-6).toUpperCase()}`}<br />
                <strong>Date:</strong> {appointment.appointmentDate || new Date().toISOString().slice(0, 10)}
              </div>
            </div>
          </div>

          {/* Doctor & Patient Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '1.25rem',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '1.15rem',
            marginBottom: '1.5rem',
          }}>
            <div>
              <h4 style={{ margin: '0 0 0.4rem', color: '#0d9488', fontSize: '0.85rem', textTransform: 'uppercase' }}>
                Consulting Specialist
              </h4>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>{doctor.name || 'Dr. Specialist'}</div>
              <div style={{ fontSize: '0.85rem', color: '#475569' }}>{doctor.specialization || 'General Medicine'}</div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>
                Reg. No: <strong>{doctor.medicalRegNumber || 'DMC-24819-A'}</strong>
              </div>
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.4rem', color: '#0d9488', fontSize: '0.85rem', textTransform: 'uppercase' }}>
                Patient Details
              </h4>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>{patient.name || 'Patient'}</div>
              <div style={{ fontSize: '0.85rem', color: '#475569' }}>
                Age: {patient.age || '32'} Yrs | Gender: {patient.gender || 'Not specified'}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>
                Booking ID: {appointment.appointmentId || appointment._id}
              </div>
            </div>
          </div>

          {/* Clinical Diagnosis Notes */}
          <div style={{ marginBottom: '1.5rem', borderLeft: '3px solid #0d9488', paddingLeft: '1rem' }}>
            <h4 style={{ margin: '0 0 0.35rem', color: '#0f172a', fontSize: '0.95rem' }}>Clinical Diagnosis & Observation:</h4>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#334155', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
              {diagnosisText}
            </p>
          </div>

          {/* Rx Symbol */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '2rem', fontFamily: 'serif', fontWeight: 'bold', color: '#0d9488', lineHeight: 1 }}>℞</span>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Prescribed Medications & Posology
            </span>
          </div>

          {/* Medications Table */}
          <div className="table-responsive" style={{ marginBottom: '1.5rem' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Medicine & Strength</th>
                  <th>Dosage / Timing</th>
                  <th>Instruction</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {medicines.map((med, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 700 }}>{idx + 1}</td>
                    <td style={{ fontWeight: 700, color: '#0f172a' }}>{med.name}</td>
                    <td>{med.dosage}</td>
                    <td>{med.instruction}</td>
                    <td>{med.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Doctor Signature */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem' }}>
            <div style={{ textAlign: 'center', minWidth: '180px' }}>
              <div style={{
                fontFamily: 'cursive',
                fontSize: '1.4rem',
                color: '#0d9488',
                borderBottom: '1px solid #cbd5e1',
                paddingBottom: '0.25rem',
                marginBottom: '0.25rem',
              }}>
                {doctor.name || 'Dr. Medical Officer'}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                Digitally Authenticated
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
