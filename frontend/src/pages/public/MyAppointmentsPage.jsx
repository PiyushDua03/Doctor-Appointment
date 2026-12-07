import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DigitalPassModal } from '../../components/modals/DigitalPassModal';
import { PrescriptionViewerModal } from '../../components/modals/PrescriptionViewerModal';
import { RescheduleModal } from '../../components/modals/RescheduleModal';
import { LiveOpdQueueCard } from '../../components/opd/LiveOpdQueueCard';
import { TelehealthRoom } from '../../components/telehealth/TelehealthRoom';
import { IncomingCallListener } from '../../components/telehealth/IncomingCallListener';
import { Search, Calendar, CalendarClock, Video, FileText, CheckCircle, Lock } from 'lucide-react';

export const MyAppointmentsPage = () => {
  const { user, isLoggedIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterTab, setFilterTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [activeApt, setActiveApt] = useState(null);
  const [digitalPassOpen, setDigitalPassOpen] = useState(false);
  const [rxModalOpen, setRxModalOpen] = useState(false);
  const [telehealthOpen, setTelehealthOpen] = useState(false);
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [opdRefreshKey, setOpdRefreshKey] = useState(0);

  useEffect(() => {
    if (user?.role === 'doctor') {
      navigate('/doctor-dashboard', { replace: true });
      return;
    }
    if (user?.role === 'admin') {
      navigate('/admin-dashboard', { replace: true });
      return;
    }
    if (isLoggedIn) {
      loadAppointments();
    }
  }, [isLoggedIn, user]);

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/appointments/my');
      setAppointments(data.appointments || []);
    } catch (err) {
      showToast(err.message || 'Unable to load appointments.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (aptId) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    try {
      await apiFetch(`/appointments/${aptId}/cancel`, { method: 'PATCH' });
      showToast('Appointment cancelled successfully.', 'info');
      loadAppointments();
    } catch (err) {
      showToast(err.message || 'Failed to cancel appointment.', 'error');
    }
  };

  const upcomingCount = appointments.filter((a) => a.status === 'confirmed' || a.status === 'pending').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;

  const filteredAppointments = appointments.filter((apt) => {
    if (filterTab === 'upcoming' && apt.status !== 'confirmed' && apt.status !== 'pending') return false;
    if (filterTab === 'completed' && apt.status !== 'completed') return false;
    if (filterTab === 'cancelled' && apt.status !== 'cancelled') return false;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const docName = (apt.doctorId?.name || '').toLowerCase();
      const clinic = (apt.doctorId?.clinicName || '').toLowerCase();
      const spec = (apt.doctorId?.specialization || '').toLowerCase();
      const id = (apt.appointmentId || apt._id || '').toLowerCase();
      return docName.includes(q) || clinic.includes(q) || spec.includes(q) || id.includes(q);
    }
    return true;
  });

  if (!isLoggedIn) {
    return (
      <div style={{ padding: '4rem 1.5rem', minHeight: '75vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ maxWidth: '520px', width: '100%', textAlign: 'center', padding: '2.5rem' }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '14px',
            background: '#ccfbf1',
            color: '#0d9488',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1rem',
          }}>
            <Lock size={28} />
          </div>
          <h2 style={{ fontSize: '1.6rem', color: 'var(--navy-dark)', marginBottom: '0.5rem' }}>
            Sign In to View Your Appointments
          </h2>
          <p style={{ color: 'var(--navy-muted)', fontSize: '0.92rem', marginBottom: '1.75rem' }}>
            For patient privacy and HIPAA-aligned data protection, booking records, digital check-in passes, and prescriptions require authentication.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/login?redirect=/my-appointments" className="btn btn-primary">
              Sign In (1-Click Demo Available)
            </Link>
            <Link to="/doctors" className="btn btn-secondary">
              Browse Doctors
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '3rem 0 5rem', minHeight: '80vh' }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '2.2rem', color: 'var(--navy-dark)', marginBottom: '0.35rem' }}>
              My Appointments
            </h1>
            <p style={{ color: 'var(--navy-muted)', margin: 0 }}>
              Real-time status of your hospital visits, digital check-in passes, and clinical prescriptions.
            </p>
          </div>
          <Link to="/doctors" className="btn btn-primary">
            + Book Consultation
          </Link>
        </div>

        {/* Summary Metrics */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Calendar size={22} />
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{upcomingCount}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>Upcoming Visits</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={22} />
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{completedCount}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>Completed Visits</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#ccfbf1', color: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={22} />
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{appointments.length}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>Total Bookings</div>
            </div>
          </div>
        </div>

        {/* Live OPD Queue Tracker */}
        <LiveOpdQueueCard refreshTrigger={opdRefreshKey} />

        {/* Filter & Search Card */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '4px', background: '#f1f5f9', padding: '4px', borderRadius: '10px', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: `All (${appointments.length})` },
                { id: 'upcoming', label: `Upcoming (${upcomingCount})` },
                { id: 'completed', label: `Completed (${completedCount})` },
                { id: 'cancelled', label: `Cancelled (${cancelledCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  style={{
                    padding: '0.5rem 0.9rem',
                    border: 'none',
                    borderRadius: '8px',
                    background: filterTab === tab.id ? '#ffffff' : 'transparent',
                    color: filterTab === tab.id ? 'var(--primary)' : 'var(--navy-slate)',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    boxShadow: filterTab === tab.id ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ position: 'relative', minWidth: '250px', flex: '0 1 340px' }}>
              <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                className="form-control"
                placeholder="Search doctor, clinic, or Booking ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: '2.1rem', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem 0' }}>
              <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <p style={{ marginTop: '0.75rem', color: 'var(--navy-muted)' }}>Loading your appointments...</p>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--navy-muted)' }}>
              No appointments found matching your filter.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Doctor & Clinic</th>
                    <th>Schedule</th>
                    <th>Mode</th>
                    <th>Fee</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.map((apt) => {
                    const isVideo = apt.consultationType === 'Video Consultation' || apt.consultationType === 'Video';
                    const isUpcoming = apt.status === 'confirmed' || apt.status === 'pending';
                    const isCompleted = apt.status === 'completed';

                    return (
                      <tr key={apt._id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--primary)' }}>
                          {apt.appointmentId || apt._id?.slice(-6)}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--navy-dark)' }}>
                            {apt.doctorId?.name || 'Dr. Specialist'}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--navy-muted)' }}>
                            {apt.doctorId?.specialization || 'Medical'} • {apt.doctorId?.clinicName || 'Clinic'}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{apt.appointmentDate}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--navy-muted)' }}>{apt.startTime}</div>
                        </td>
                        <td>{apt.consultationType || 'In-Clinic Visit'}</td>
                        <td>
                          <strong>₹{apt.fee || 500}</strong>
                          <div style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            color: apt.paymentStatus === 'paid' ? '#059669' : apt.paymentStatus === 'refunded' ? '#0284c7' : '#d97706',
                          }}>
                            {apt.paymentStatus === 'paid'
                              ? 'Paid'
                              : apt.paymentStatus === 'refunded'
                                ? 'Refunded'
                                : 'Pay at Clinic'}
                          </div>
                        </td>
                        <td>
                          <span className={`badge badge-${apt.status}`}>{apt.status}</span>
                          {!isVideo && apt.status === 'confirmed' && apt.tokenNumber && (
                            <div style={{ marginTop: '4px', fontSize: '0.7rem', fontWeight: 800, color: '#0f766e', fontFamily: 'monospace' }}>
                              OPD Token #{String(apt.tokenNumber).padStart(2, '0')}
                            </div>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            {isVideo && isUpcoming && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ background: '#0284c7', borderColor: '#0284c7' }}
                                onClick={() => {
                                  setActiveApt(apt);
                                  setTelehealthOpen(true);
                                }}
                              >
                                <Video size={14} />
                                <span>Join Call</span>
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setActiveApt(apt);
                                setDigitalPassOpen(true);
                              }}
                            >
                              Pass
                            </button>
                            {isUpcoming && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => {
                                  setActiveApt(apt);
                                  setRescheduleModalOpen(true);
                                }}
                                title="Reschedule Slot"
                              >
                                <CalendarClock size={14} />
                                <span>Reschedule</span>
                              </button>
                            )}
                            {isCompleted && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => {
                                  setActiveApt(apt);
                                  setRxModalOpen(true);
                                }}
                              >
                                📋 Rx
                              </button>
                            )}
                            {isUpcoming && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleCancel(apt._id)}
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <DigitalPassModal
        isOpen={digitalPassOpen}
        onClose={() => setDigitalPassOpen(false)}
        appointment={activeApt}
      />

      <PrescriptionViewerModal
        isOpen={rxModalOpen}
        onClose={() => setRxModalOpen(false)}
        appointment={activeApt}
      />

      <TelehealthRoom
        isOpen={telehealthOpen}
        onClose={() => setTelehealthOpen(false)}
        appointment={activeApt}
        currentUserRole="patient"
      />

      <RescheduleModal
        isOpen={rescheduleModalOpen}
        onClose={() => setRescheduleModalOpen(false)}
        appointment={activeApt}
        onRescheduled={() => {
          loadAppointments();
          setOpdRefreshKey((k) => k + 1);
        }}
      />

      <IncomingCallListener
        appointments={appointments}
        currentUserRole="patient"
        isCallOpen={telehealthOpen}
        onAcceptCall={(apt) => {
          setActiveApt(apt);
          setTelehealthOpen(true);
        }}
      />
    </div>
  );
};
