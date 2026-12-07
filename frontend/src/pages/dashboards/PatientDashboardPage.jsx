import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch } from '../../services/api';
import { DigitalPassModal } from '../../components/modals/DigitalPassModal';
import { PrescriptionViewerModal } from '../../components/modals/PrescriptionViewerModal';
import { ReviewModal } from '../../components/modals/ReviewModal';
import { RescheduleModal } from '../../components/modals/RescheduleModal';
import { MedicalRecordPreviewModal } from '../../components/modals/MedicalRecordPreviewModal';
import { LiveOpdQueueCard } from '../../components/opd/LiveOpdQueueCard';
import { TelehealthRoom } from '../../components/telehealth/TelehealthRoom';
import { IncomingCallListener } from '../../components/telehealth/IncomingCallListener';
import {
  Calendar,
  CalendarClock,
  Video,
  FileText,
  Star,
  Activity,
  Heart,
  Upload,
  Search,
  CheckCircle,
  Edit2,
  Trash2,
  Eye,
  Paperclip,
} from 'lucide-react';

export const PatientDashboardPage = () => {
  const { user, isLoggedIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState({ upcoming: 0, completed: 0, total: 0 });
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState('all');
  const [searchKeyword, setSearchKeyword] = useState('');

  // Modals state
  const [activeAppointment, setActiveAppointment] = useState(null);
  const [digitalPassOpen, setDigitalPassOpen] = useState(false);
  const [rxModalOpen, setRxModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [telehealthOpen, setTelehealthOpen] = useState(false);
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [previewRecord, setPreviewRecord] = useState(null);
  const [opdRefreshKey, setOpdRefreshKey] = useState(0);

  // Health Vitals State
  const [vitals, setVitals] = useState(() => {
    try {
      const saved = localStorage.getItem('doctorp_patient_vitals');
      return saved ? JSON.parse(saved) : { bloodGroup: 'O+', bp: '120/80', pulse: '72', sugar: '98 mg/dL', allergies: 'None Known' };
    } catch {
      return { bloodGroup: 'O+', bp: '120/80', pulse: '72', sugar: '98 mg/dL', allergies: 'None Known' };
    }
  });
  const [vitalsModalOpen, setVitalsModalOpen] = useState(false);
  const [editVitalsForm, setEditVitalsForm] = useState(vitals);

  // Medical Records State (persisted via /api/patients/records)
  const [records, setRecords] = useState([]);
  const [recordForm, setRecordForm] = useState({
    title: '',
    recordType: 'Lab Report',
    doctorOrLab: '',
    summary: '',
    fileData: '',
    fileName: '',
  });
  const [addingRecord, setAddingRecord] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login?redirect=/patient-dashboard');
      return;
    }
    if (user?.role === 'doctor') {
      navigate('/doctor-dashboard', { replace: true });
      return;
    }
    if (user?.role === 'admin') {
      navigate('/admin-dashboard', { replace: true });
      return;
    }
    loadDashboardData();
  }, [isLoggedIn, user]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, aptRes, recRes] = await Promise.all([
        apiFetch('/patients/stats').catch(() => ({ stats: {} })),
        apiFetch('/appointments/my').catch(() => ({ appointments: [] })),
        apiFetch('/patients/records').catch(() => ({ records: [] })),
      ]);

      const apts = aptRes.appointments || [];
      setAppointments(apts);
      setRecords(recRes.records || []);

      const upcomingCount = apts.filter((a) => a.status === 'confirmed' || a.status === 'pending').length;
      const completedCount = apts.filter((a) => a.status === 'completed').length;
      setStats({
        upcoming: statsRes.stats?.upcoming ?? upcomingCount,
        completed: statsRes.stats?.completed ?? completedCount,
        total: statsRes.stats?.total ?? apts.length,
      });
    } catch (err) {
      console.error('Failed to load patient dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async (aptId) => {
    if (!window.confirm('Are you sure you want to cancel this scheduled consultation?')) return;

    try {
      await apiFetch(`/appointments/${aptId}/cancel`, { method: 'PATCH' });
      showToast('Appointment successfully cancelled.', 'info');
      loadDashboardData();
    } catch (err) {
      showToast(err.message || 'Failed to cancel appointment.', 'error');
    }
  };

  const handleSaveVitals = (e) => {
    e.preventDefault();
    setVitals(editVitalsForm);
    localStorage.setItem('doctorp_patient_vitals', JSON.stringify(editVitalsForm));
    setVitalsModalOpen(false);
    showToast('Health vitals updated successfully!', 'success');
  };

  const handleRecordFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('File must be under 5 MB (PDF, PNG, JPG, or WEBP).', 'warning');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setRecordForm((prev) => ({
        ...prev,
        title: prev.title || file.name.replace(/\.[^/.]+$/, ''),
        fileData: typeof reader.result === 'string' ? reader.result : '',
        fileName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleAddRecord = async (e) => {
    e.preventDefault();
    if (!recordForm.title.trim()) {
      showToast('Please provide a medical record title.', 'warning');
      return;
    }

    setAddingRecord(true);
    try {
      const res = await apiFetch('/patients/records', {
        method: 'POST',
        body: JSON.stringify({
          title: recordForm.title.trim(),
          recordType: recordForm.recordType,
          doctorOrLab: recordForm.doctorOrLab.trim() || 'Apollo Diagnostics',
          summary: recordForm.summary.trim() || 'Patient uploaded clinical report.',
          ...(recordForm.fileData ? { fileData: recordForm.fileData, fileName: recordForm.fileName } : {}),
        }),
      });
      if (res.record) {
        setRecords((prev) => [res.record, ...prev]);
      }
      setRecordForm({
        title: '',
        recordType: 'Lab Report',
        doctorOrLab: '',
        summary: '',
        fileData: '',
        fileName: '',
      });
      showToast('Medical record saved to your encrypted vault!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save medical record.', 'error');
    } finally {
      setAddingRecord(false);
    }
  };

  const handleDeleteRecord = async (recordId) => {
    if (!window.confirm('Remove this medical record from your vault?')) return;
    try {
      await apiFetch(`/patients/records/${recordId}`, { method: 'DELETE' });
      setRecords((prev) => prev.filter((r) => r._id !== recordId));
      showToast('Medical record removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to remove record.', 'error');
    }
  };

  // Filter list
  const filteredAppointments = appointments.filter((apt) => {
    if (filterTab === 'upcoming' && apt.status !== 'confirmed' && apt.status !== 'pending') return false;
    if (filterTab === 'completed' && apt.status !== 'completed') return false;
    if (filterTab === 'cancelled' && apt.status !== 'cancelled') return false;

    if (searchKeyword.trim()) {
      const q = searchKeyword.toLowerCase();
      const docName = (apt.doctorId?.name || '').toLowerCase();
      const spec = (apt.doctorId?.specialization || '').toLowerCase();
      const aptId = (apt.appointmentId || apt._id || '').toLowerCase();
      return docName.includes(q) || spec.includes(q) || aptId.includes(q);
    }

    return true;
  });

  return (
    <div style={{ padding: '2.5rem 0 5rem', minHeight: '85vh' }}>
      <div className="container">
        {/* Welcome Banner */}
        <div style={{
          background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
          color: '#ffffff',
          borderRadius: '20px',
          padding: '2rem 2.5rem',
          boxShadow: 'var(--shadow-md)',
          marginBottom: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.5rem',
        }}>
          <div>
            <span style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.9, fontWeight: 700 }}>
              Patient Healthcare Portal
            </span>
            <h1 style={{ fontSize: '2rem', color: '#ffffff', margin: '0.25rem 0 0.5rem' }}>
              Welcome Back, {user?.name || 'Patient'}
            </h1>
            <p style={{ margin: 0, opacity: 0.9, fontSize: '0.95rem', color: '#f0fdfa' }}>
              Manage your upcoming hospital visits, telehealth calls, health vitals, and verified prescriptions.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => navigate('/doctors')}
              className="btn btn-secondary"
              style={{ fontWeight: 700, background: '#ffffff', color: '#0d9488', border: 'none' }}
            >
              + Book New Doctor
            </button>
          </div>
        </div>

        {/* METRICS ROW */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.25rem',
          marginBottom: '2rem',
        }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ width: '52px', height: '52px', borderRadius: '12px', background: '#ccfbf1', color: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Calendar size={26} />
            </div>
            <div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{stats.upcoming}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--navy-muted)' }}>Upcoming Visits</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ width: '52px', height: '52px', borderRadius: '12px', background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={26} />
            </div>
            <div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{stats.completed}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--navy-muted)' }}>Completed Consultations</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ width: '52px', height: '52px', borderRadius: '12px', background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity size={26} />
            </div>
            <div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{stats.total}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--navy-muted)' }}>Total Records</div>
            </div>
          </div>
        </div>

        {/* HEALTH VITALS & MEDICAL RECORDS WIDGETS */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2.5rem',
        }}>
          {/* Health Vitals Card */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: 'var(--navy-dark)' }}>
                <Heart size={20} color="#ef4444" fill="#ef4444" />
                <span>Personal Health Vitals</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditVitalsForm(vitals);
                  setVitalsModalOpen(true);
                }}
                className="btn btn-secondary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem' }}
              >
                <Edit2 size={12} />
                <span>Edit Vitals</span>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', textAlign: 'center' }}>
              <div style={{ background: '#f8fafc', padding: '0.85rem 0.5rem', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--navy-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Blood Group</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ef4444', marginTop: '4px' }}>{vitals.bloodGroup}</div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.85rem 0.5rem', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--navy-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Blood Pressure</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--navy-dark)', marginTop: '4px' }}>{vitals.bp}</div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.85rem 0.5rem', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--navy-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Pulse Rate</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#10b981', marginTop: '4px' }}>{vitals.pulse} bpm</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
              <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--navy-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Fasting Sugar</div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--navy-dark)', marginTop: '2px' }}>{vitals.sugar}</div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--navy-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Allergies</div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#d97706', marginTop: '2px' }}>{vitals.allergies}</div>
              </div>
            </div>
          </div>

          {/* Medical Records Vault Card */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: 'var(--navy-dark)' }}>
                <FileText size={20} color="var(--primary)" />
                <span>Medical Records Vault</span>
              </div>
              <span style={{ fontSize: '0.78rem', color: 'var(--navy-muted)' }}>{records.length} Documents</span>
            </div>

            <form onSubmit={handleAddRecord} style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '0.9rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.45rem' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Report Title (e.g., CBC Blood Panel)"
                  value={recordForm.title}
                  onChange={(e) => setRecordForm({ ...recordForm, title: e.target.value })}
                  style={{ padding: '0.45rem 0.7rem', fontSize: '0.84rem' }}
                />
                <select
                  className="form-select"
                  value={recordForm.recordType}
                  onChange={(e) => setRecordForm({ ...recordForm, recordType: e.target.value })}
                  style={{ padding: '0.45rem 0.6rem', fontSize: '0.8rem', minWidth: '125px' }}
                >
                  <option value="Lab Report">Lab Report</option>
                  <option value="Prescription">Prescription</option>
                  <option value="Radiology / Scan">Radiology / Scan</option>
                  <option value="Discharge Summary">Discharge</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '0.45rem', alignItems: 'center' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Diagnostics Lab / Findings note..."
                  value={recordForm.doctorOrLab}
                  onChange={(e) => setRecordForm({ ...recordForm, doctorOrLab: e.target.value })}
                  style={{ padding: '0.42rem 0.7rem', fontSize: '0.8rem' }}
                />
                <label
                  className="btn btn-secondary btn-sm"
                  style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', margin: 0, fontSize: '0.76rem' }}
                  title="Attach PDF or Image (max 5 MB)"
                >
                  <Paperclip size={13} />
                  <span>{recordForm.fileName ? recordForm.fileName.slice(0, 14) : 'Attach PDF/Img'}</span>
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/webp"
                    onChange={handleRecordFileChange}
                    style={{ display: 'none' }}
                  />
                </label>
                <button type="submit" disabled={addingRecord} className="btn btn-primary btn-sm" style={{ padding: '0.45rem 0.85rem' }}>
                  <Upload size={14} />
                  <span>{addingRecord ? 'Uploading...' : 'Save'}</span>
                </button>
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '190px', overflowY: 'auto' }}>
              {records.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '1rem', fontSize: '0.85rem', color: 'var(--navy-muted)' }}>
                  No medical reports added yet.
                </div>
              ) : records.map((rec) => (
                <div
                  key={rec._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.65rem 0.85rem',
                    background: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid var(--border-light)',
                    fontSize: '0.82rem',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700, color: 'var(--navy-dark)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {rec.title}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--navy-muted)' }}>
                      {rec.recordDate || 'Recent'} • {rec.doctorOrLab || 'Diagnostics'}
                      {rec.originalFileName ? ` • 📎 ${rec.originalFileName}` : ''}
                    </div>
                  </div>
                  <span style={{ background: '#e2e8f0', color: '#475569', padding: '2px 6px', borderRadius: '4px', fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                    {rec.recordType || 'Lab Report'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewRecord(rec)}
                    style={{ background: '#e0f2fe', border: 'none', color: '#0284c7', cursor: 'pointer', padding: '4px 6px', borderRadius: '6px' }}
                    title="Preview Attached Report"
                  >
                    <Eye size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRecord(rec._id)}
                    style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '2px' }}
                    title="Delete Record"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* LIVE OPD QUEUE TRACKER */}
        <LiveOpdQueueCard refreshTrigger={opdRefreshKey} />

        {/* APPOINTMENTS TABLE SECTION */}
        <div className="card" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            {/* Filter Tabs */}
            <div style={{
              display: 'flex',
              gap: '4px',
              background: '#f1f5f9',
              padding: '4px',
              borderRadius: '10px',
              flexWrap: 'wrap',
            }}>
              {[
                { id: 'all', label: `All (${appointments.length})` },
                { id: 'upcoming', label: `Upcoming (${stats.upcoming})` },
                { id: 'completed', label: `Completed (${stats.completed})` },
                { id: 'cancelled', label: 'Cancelled' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  style={{
                    padding: '0.5rem 0.95rem',
                    border: 'none',
                    borderRadius: '8px',
                    background: filterTab === tab.id ? '#ffffff' : 'transparent',
                    color: filterTab === tab.id ? 'var(--primary)' : 'var(--navy-slate)',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    boxShadow: filterTab === tab.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Keyword Search */}
            <div style={{ position: 'relative', width: '260px' }}>
              <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search appointments..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="form-control"
                style={{ paddingLeft: '2.1rem', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem 0' }}>
              <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <p style={{ marginTop: '0.75rem', color: 'var(--navy-muted)' }}>Loading appointments...</p>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--navy-muted)' }}>
              <Calendar size={42} color="#cbd5e1" style={{ margin: '0 auto 0.75rem' }} />
              <h4>No appointments found in this view.</h4>
              <button
                type="button"
                onClick={() => navigate('/doctors')}
                className="btn btn-primary btn-sm"
                style={{ marginTop: '0.75rem' }}
              >
                Book a Consultation
              </button>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Doctor & Hospital</th>
                    <th>Date & Time</th>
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
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--navy-dark)' }}>
                            {apt.doctorId?.name || 'Dr. Medical Specialist'}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--primary)' }}>
                            {apt.doctorId?.specialization || 'General Medicine'}
                          </div>
                        </td>

                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--navy-dark)' }}>{apt.appointmentDate}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--navy-muted)' }}>{apt.startTime || '10:00'}</div>
                        </td>

                        <td>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: isVideo ? '#0284c7' : 'var(--navy-slate)',
                          }}>
                            {isVideo ? <Video size={14} /> : '🏥'}
                            <span>{apt.consultationType || 'In-Clinic Visit'}</span>
                          </span>
                        </td>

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
                          <span className={`badge badge-${apt.status}`}>
                            {apt.status}
                          </span>
                          {!isVideo && apt.status === 'confirmed' && apt.tokenNumber && (
                            <div style={{ marginTop: '4px', fontSize: '0.7rem', fontWeight: 800, color: '#0f766e', fontFamily: 'monospace' }}>
                              OPD Token #{String(apt.tokenNumber).padStart(2, '0')}
                            </div>
                          )}
                        </td>

                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
                            {isVideo && isUpcoming && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ background: '#0284c7', borderColor: '#0284c7' }}
                                onClick={() => {
                                  setActiveAppointment(apt);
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
                                setActiveAppointment(apt);
                                setDigitalPassOpen(true);
                              }}
                            >
                              <FileText size={14} />
                              <span>Pass</span>
                            </button>

                            {isUpcoming && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => {
                                  setActiveAppointment(apt);
                                  setRescheduleModalOpen(true);
                                }}
                                title="Reschedule Slot"
                              >
                                <CalendarClock size={14} />
                              </button>
                            )}

                            {isCompleted && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => {
                                  setActiveAppointment(apt);
                                  setRxModalOpen(true);
                                }}
                              >
                                📋 Rx
                              </button>
                            )}

                            {isCompleted && !apt.isReviewed && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  setActiveAppointment(apt);
                                  setReviewModalOpen(true);
                                }}
                                title="Rate Doctor"
                              >
                                <Star size={14} color="#f59e0b" fill="#f59e0b" />
                              </button>
                            )}

                            {isUpcoming && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleCancelAppointment(apt._id)}
                                title="Cancel Visit"
                              >
                                ✕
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

      {/* Edit Vitals Modal */}
      {vitalsModalOpen && (
        <div className="modal-overlay" onClick={() => setVitalsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--navy-dark)' }}>Update Health Vitals</h3>
              <button type="button" onClick={() => setVitalsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>
            <form onSubmit={handleSaveVitals} className="modal-body">
              <div className="form-group">
                <label className="form-label">Blood Group</label>
                <select
                  className="form-select"
                  value={editVitalsForm.bloodGroup}
                  onChange={(e) => setEditVitalsForm({ ...editVitalsForm, bloodGroup: e.target.value })}
                >
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Blood Pressure (mmHg)</label>
                <input
                  type="text"
                  className="form-control"
                  value={editVitalsForm.bp}
                  onChange={(e) => setEditVitalsForm({ ...editVitalsForm, bp: e.target.value })}
                  placeholder="120/80"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Resting Pulse (bpm)</label>
                <input
                  type="number"
                  className="form-control"
                  value={editVitalsForm.pulse}
                  onChange={(e) => setEditVitalsForm({ ...editVitalsForm, pulse: e.target.value })}
                  placeholder="72"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Blood Sugar (mg/dL)</label>
                <input
                  type="text"
                  className="form-control"
                  value={editVitalsForm.sugar}
                  onChange={(e) => setEditVitalsForm({ ...editVitalsForm, sugar: e.target.value })}
                  placeholder="98 mg/dL"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Known Allergies</label>
                <input
                  type="text"
                  className="form-control"
                  value={editVitalsForm.allergies}
                  onChange={(e) => setEditVitalsForm({ ...editVitalsForm, allergies: e.target.value })}
                  placeholder="Penicillin, Peanuts, None..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" onClick={() => setVitalsModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Vitals
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Digital Pass Modal */}
      <DigitalPassModal
        isOpen={digitalPassOpen}
        onClose={() => setDigitalPassOpen(false)}
        appointment={activeAppointment}
      />

      {/* Prescription Viewer Modal */}
      <PrescriptionViewerModal
        isOpen={rxModalOpen}
        onClose={() => setRxModalOpen(false)}
        appointment={activeAppointment}
      />

      {/* Review Modal */}
      <ReviewModal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        appointment={activeAppointment}
        onReviewSubmitted={loadDashboardData}
      />

      {/* Telehealth Room */}
      <TelehealthRoom
        isOpen={telehealthOpen}
        onClose={() => setTelehealthOpen(false)}
        appointment={activeAppointment}
        currentUserRole="patient"
      />

      {/* Reschedule Appointment Modal */}
      <RescheduleModal
        isOpen={rescheduleModalOpen}
        onClose={() => setRescheduleModalOpen(false)}
        appointment={activeAppointment}
        onRescheduled={() => {
          loadDashboardData();
          setOpdRefreshKey((k) => k + 1);
        }}
      />

      {/* Medical Report Preview Modal */}
      <MedicalRecordPreviewModal
        isOpen={Boolean(previewRecord)}
        onClose={() => setPreviewRecord(null)}
        record={previewRecord}
      />

      {/* Incoming Video Call Listener */}
      <IncomingCallListener
        appointments={appointments}
        currentUserRole="patient"
        isCallOpen={telehealthOpen}
        onAcceptCall={(apt) => {
          setActiveAppointment(apt);
          setTelehealthOpen(true);
        }}
      />
    </div>
  );
};
