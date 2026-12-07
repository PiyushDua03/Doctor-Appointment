import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch } from '../../services/api';
import { TelehealthRoom } from '../../components/telehealth/TelehealthRoom';
import { IncomingCallListener } from '../../components/telehealth/IncomingCallListener';
import { PrescriptionViewerModal } from '../../components/modals/PrescriptionViewerModal';
import { MedicalRecordPreviewModal } from '../../components/modals/MedicalRecordPreviewModal';
import {
  Users,
  Calendar,
  Clock,
  Video,
  FileText,
  DollarSign,
  CheckCircle,
  Plus,
  Trash2,
  Settings,
  Save,
  Download,
  BellRing,
  FolderOpen,
  Eye,
  X,
} from 'lucide-react';

const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const DoctorDashboardPage = () => {
  const { user, isLoggedIn, doctorProfile, updateDoctorProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get('tab');
  const validDoctorTabs = ['appointments', 'slots', 'settings'];
  const activeTab = validDoctorTabs.includes(tabParam) ? tabParam : 'appointments';
  const setActiveTab = (tab) => setSearchParams({ tab }, { replace: true });
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  // Telehealth, Prescription & Patient Records Modals
  const [telehealthOpen, setTelehealthOpen] = useState(false);
  const [activeAppointmentForCall, setActiveAppointmentForCall] = useState(null);
  const [rxModalOpen, setRxModalOpen] = useState(false);
  const [viewRxOpen, setViewRxOpen] = useState(false);
  const [activeAppointmentForRx, setActiveAppointmentForRx] = useState(null);

  const [patientRecordsModalOpen, setPatientRecordsModalOpen] = useState(false);
  const [patientRecordsTarget, setPatientRecordsTarget] = useState({ name: '', records: [], loading: false });
  const [previewRecord, setPreviewRecord] = useState(null);

  // Prescription Form
  const [rxDiagnosis, setRxDiagnosis] = useState('');
  const [rxMedicines, setRxMedicines] = useState([
    { name: 'Tab. Paracetamol 650mg', dosage: '1 - 0 - 1', instruction: 'After Meals', duration: '5 Days' },
  ]);
  const [submittingRx, setSubmittingRx] = useState(false);

  // Slot Manager & Batch Wizard State
  const todayStr = new Date().toISOString().slice(0, 10);
  const nextTwoWeeksStr = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

  const [slotDate, setSlotDate] = useState(todayStr);
  const [scheduledSlots, setScheduledSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(nextTwoWeeksStr);
  const [selectedDays, setSelectedDays] = useState(
    doctorProfile?.availableDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  );
  const [shiftStart, setShiftStart] = useState('09:00');
  const [shiftEnd, setShiftEnd] = useState('14:00');
  const [slotDuration, setSlotDuration] = useState(30);
  const [customSlotsText, setCustomSlotsText] = useState(
    (doctorProfile?.timeSlots || ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00']).join(', ')
  );

  // Profile Settings State
  const [profileForm, setProfileForm] = useState({
    clinicName: doctorProfile?.clinicName || 'Apollo Multi-Speciality Clinic',
    city: doctorProfile?.location?.city || 'New Delhi',
    consultationFee: doctorProfile?.consultationFee || 600,
    experience: doctorProfile?.experience || 8,
    bio: doctorProfile?.bio || '',
  });

  // Live OPD Queue State (synced with backend /api/opd)
  const [opdQueueData, setOpdQueueData] = useState(null);
  const [callingNextOpd, setCallingNextOpd] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login?redirect=/doctor-dashboard');
      return;
    }
    if (user?.role === 'patient') {
      navigate('/patient-dashboard', { replace: true });
      return;
    }
    if (user?.role === 'admin') {
      navigate('/admin-dashboard', { replace: true });
      return;
    }
    loadAppointments();
  }, [isLoggedIn, user, statusFilter]);

  useEffect(() => {
    if (activeTab === 'slots' && doctorProfile?._id) {
      loadScheduledSlots(slotDate);
    }
  }, [activeTab, slotDate, doctorProfile]);

  useEffect(() => {
    if (doctorProfile?._id && appointments.length > 0) {
      loadOpdQueue(appointments);
    }
  }, [doctorProfile?._id, appointments.length]);

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const query = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const data = await apiFetch(`/appointments/my${query}`);
      const list = data.appointments || [];
      setAppointments(list);
      loadOpdQueue(list);
    } catch (err) {
      console.error('Error fetching doctor appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadOpdQueue = async (aptsList = appointments) => {
    if (!doctorProfile?._id) return;
    const clinicConfirmed = (aptsList || [])
      .filter((a) => a.status === 'confirmed' && (a.consultationType === 'In-Clinic Visit' || !a.consultationType) && a.appointmentDate >= todayStr)
      .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate));
    const targetDate =
      clinicConfirmed.find((a) => a.appointmentDate === todayStr)?.appointmentDate ||
      clinicConfirmed[0]?.appointmentDate ||
      todayStr;

    try {
      const qRes = await apiFetch(`/opd/doctor/${doctorProfile._id}?date=${targetDate}`);
      setOpdQueueData(qRes);
    } catch {
      // Ignore silent queue refresh failure
    }
  };

  const loadScheduledSlots = async (date) => {
    if (!doctorProfile?._id) return;
    setLoadingSlots(true);
    try {
      const data = await apiFetch(`/doctors/${doctorProfile._id}/availability?date=${date}`);
      setScheduledSlots(data.slots || []);
    } catch (err) {
      console.error('Error fetching slots:', err);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleUpdateStatus = async (aptId, newStatus, extraData = {}) => {
    try {
      await apiFetch(`/appointments/${aptId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus, ...extraData }),
      });
      showToast(`Appointment status updated to ${newStatus.toUpperCase()}`, 'success');
      loadAppointments();
    } catch (err) {
      showToast(err.message || 'Failed to update appointment status.', 'error');
    }
  };

  const handleOpenRxModal = (apt) => {
    setActiveAppointmentForRx(apt);
    setRxDiagnosis(apt.notes || 'Clinical assessment completed. Vitals stable.');
    if (apt.prescription && typeof apt.prescription === 'string') {
      const parsed = apt.prescription
        .split('\n')
        .filter((l) => l.trim())
        .map((line) => {
          const clean = line.replace(/^\d+[.)]\s*/, '').trim();
          const parts = clean.split('—').map((s) => s.trim());
          return {
            name: parts[0] || clean,
            dosage: parts[1] || '1 - 0 - 1',
            instruction: parts[2] || 'After Food',
            duration: parts[3] || '5 Days',
          };
        });
      setRxMedicines(parsed.length ? parsed : [{ name: '', dosage: '', instruction: '', duration: '' }]);
    } else {
      setRxMedicines([
        { name: 'Tab. Paracetamol 650mg', dosage: '1 - 0 - 1', instruction: 'After Meals', duration: '5 Days' },
        { name: 'Cap. Amoxicillin 500mg', dosage: '1 - 0 - 1', instruction: 'After Food', duration: '5 Days' },
      ]);
    }
    setRxModalOpen(true);
  };

  const handleAddMedicineRow = () => {
    setRxMedicines((prev) => [...prev, { name: '', dosage: '', instruction: '', duration: '' }]);
  };

  const handleRemoveMedicineRow = (index) => {
    setRxMedicines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMedicineChange = (index, field, value) => {
    setRxMedicines((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleSavePrescription = async (e) => {
    e.preventDefault();
    if (!activeAppointmentForRx) return;

    const validMeds = rxMedicines.filter((m) => m.name.trim() !== '');
    const formattedRx = validMeds
      .map(
        (m, idx) =>
          `${idx + 1}. ${m.name.trim()} — ${m.dosage.trim() || '1 - 0 - 1'} — ${m.instruction.trim() || 'After Meals'} — ${m.duration.trim() || '5 Days'}`
      )
      .join('\n');

    setSubmittingRx(true);
    try {
      await apiFetch(`/appointments/${activeAppointmentForRx._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'completed',
          notes: rxDiagnosis.trim() || 'General Clinical Observation',
          prescription: formattedRx,
        }),
      });

      showToast('Consultation completed & digital prescription saved!', 'success');
      setRxModalOpen(false);
      loadAppointments();
    } catch (err) {
      showToast(err.message || 'Failed to save prescription.', 'error');
    } finally {
      setSubmittingRx(false);
    }
  };

  const handleViewPatientRecords = async (patientId, patientName) => {
    setPatientRecordsTarget({ name: patientName, records: [], loading: true });
    setPatientRecordsModalOpen(true);
    try {
      const data = await apiFetch(`/patients/${patientId}/records`);
      setPatientRecordsTarget({ name: patientName, records: data.records || [], loading: false });
    } catch (err) {
      showToast(err.message || 'Could not load patient records.', 'error');
      setPatientRecordsTarget({ name: patientName, records: [], loading: false });
    }
  };

  const handleCreateSlotBatch = async (e) => {
    e.preventDefault();
    try {
      const data = await apiFetch('/doctors/slots/batch-generate', {
        method: 'POST',
        body: JSON.stringify({
          startDate,
          endDate,
          daysOfWeek: selectedDays,
          shifts: [{ start: shiftStart, end: shiftEnd }],
          slotDuration: Number(slotDuration),
        }),
      });
      if (data.uniqueDailySlots?.length) {
        setCustomSlotsText(data.uniqueDailySlots.join(', '));
      }
      showToast(data.message || 'Slots batch generated successfully!', 'success');
      loadScheduledSlots(slotDate);
    } catch (err) {
      showToast(err.message || 'Failed to generate availability slots.', 'error');
    }
  };

  const handleUpdateQuickAvailability = async (e) => {
    e.preventDefault();
    const timeSlots = customSlotsText.split(',').map((s) => s.trim()).filter(Boolean);
    try {
      await apiFetch('/doctors/availability', {
        method: 'PUT',
        body: JSON.stringify({ availableDays: selectedDays, timeSlots }),
      });
      showToast('Weekly availability & time slots updated!', 'success');
      loadScheduledSlots(slotDate);
    } catch (err) {
      showToast(err.message || 'Failed to update availability.', 'error');
    }
  };

  const handleSaveProfileSettings = async (e) => {
    e.preventDefault();
    try {
      const data = await apiFetch('/doctors/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          clinicName: profileForm.clinicName.trim(),
          consultationFee: Number(profileForm.consultationFee),
          experience: Number(profileForm.experience),
          location: { city: profileForm.city.trim() },
          bio: profileForm.bio.trim(),
        }),
      });
      if (data.doctor) {
        updateDoctorProfile(data.doctor);
      }
      showToast('Clinic & profile settings successfully updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    }
  };

  const handleExportCsv = () => {
    if (appointments.length === 0) {
      showToast('No consultations available to export.', 'warning');
      return;
    }
    const headers = ['Booking ID', 'Patient Name', 'Date', 'Time', 'Mode', 'Fee (INR)', 'Status', 'Notes'];
    const rows = appointments.map((apt) => [
      `"${apt.appointmentId || apt._id}"`,
      `"${apt.patientId?.name || 'Patient'}"`,
      `"${apt.appointmentDate || ''}"`,
      `"${apt.startTime || ''}"`,
      `"${apt.consultationType || 'In-Clinic Visit'}"`,
      `"${apt.fee || 0}"`,
      `"${apt.status || ''}"`,
      `"${(apt.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `DoctorP_Consultations_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Consultations CSV exported!', 'success');
  };

  const handleCallNextOpdToken = async (restart = false) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const playTone = (freq, start, duration) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
          gain.gain.setValueAtTime(0, ctx.currentTime + start);
          gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + start + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + start);
          osc.stop(ctx.currentTime + start + duration);
        };
        playTone(659.25, 0, 0.4);
        playTone(523.25, 0.3, 0.65);
      }
    } catch {
      // Ignore audio block if browser prevents autoplay
    }

    setCallingNextOpd(true);
    try {
      const res = await apiFetch('/opd/call-next', {
        method: 'POST',
        body: JSON.stringify({
          date: opdQueueData?.date,
          restart: Boolean(restart),
        }),
      });
      showToast(res.message || 'OPD queue updated!', res.finished || res.empty ? 'info' : 'success');
      await loadAppointments();
    } catch (err) {
      showToast(err.message || 'Could not advance OPD queue.', 'error');
    } finally {
      setCallingNextOpd(false);
    }
  };

  const toggleDay = (day) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const confirmedCount = appointments.filter((a) => a.status === 'confirmed').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const totalRevenue = appointments
    .filter((a) => a.status === 'completed')
    .reduce((acc, curr) => acc + (curr.fee || 0), 0);

  const hasClinicQueue = (opdQueueData?.totalTokens || 0) > 0;
  const currentOpdItem = opdQueueData?.currentAppointment;
  const nextOpdItem = opdQueueData?.nextAppointment;

  return (
    <div style={{ padding: '2.5rem 0 5rem', minHeight: '85vh' }}>
      <div className="container">
        {/* Banner */}
        <div style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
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
            <span style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.9, color: '#5eead4', fontWeight: 700 }}>
              Physician Consultation Workspace
            </span>
            <h1 style={{ fontSize: '2rem', color: '#ffffff', margin: '0.25rem 0 0.5rem' }}>
              Welcome, {user?.name || 'Dr. Specialist'}
            </h1>
            <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.95rem' }}>
              Manage incoming patient visits, launch WebRTC video consults, issue prescriptions, and adjust clinic schedule.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleExportCsv}
              className="btn btn-secondary"
              style={{ fontWeight: 700 }}
            >
              <Download size={16} />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('slots')}
              className="btn btn-primary"
              style={{ fontWeight: 700 }}
            >
              <Calendar size={16} />
              <span>Configure Slots</span>
            </button>
          </div>
        </div>

        {/* METRICS ROW */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1.25rem',
          marginBottom: '2rem',
        }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={24} />
            </div>
            <div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{pendingCount}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>Pending Requests</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#ccfbf1', color: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={24} />
            </div>
            <div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{confirmedCount}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>Confirmed Visits</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={24} />
            </div>
            <div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{completedCount}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>Consultations Done</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DollarSign size={24} />
            </div>
            <div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>₹{totalRevenue}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>Earned Consultation Fee</div>
            </div>
          </div>
        </div>

        {/* LIVE OPD QUEUE TICKER */}
        {hasClinicQueue && (
          <div style={{
            background: '#ffffff',
            border: '2px solid #0d9488',
            borderRadius: '16px',
            padding: '1.25rem 1.75rem',
            marginBottom: '2rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10b981', animation: 'pulse 1.5s infinite' }} />
              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--navy-muted)', fontWeight: 700 }}>
                  Live Clinic OPD Queue ({opdQueueData?.date}) • {opdQueueData?.waitingCount || 0} Waiting / {opdQueueData?.totalTokens || 0} Total
                </span>
                <div style={{ fontWeight: 800, color: 'var(--navy-dark)', fontSize: '1.1rem' }}>
                  {currentOpdItem
                    ? `Current Token #${String(currentOpdItem.tokenNumber).padStart(2, '0')}: ${currentOpdItem.patientName} (${currentOpdItem.startTime})`
                    : `OPD Queue Ready (${opdQueueData?.totalTokens} Confirmed Clinic Patients)`}
                </div>
                {nextOpdItem && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>
                    Next in Line: <strong>Token #{String(nextOpdItem.tokenNumber).padStart(2, '0')} — {nextOpdItem.patientName} ({nextOpdItem.startTime})</strong>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                disabled={callingNextOpd}
                onClick={() => handleCallNextOpdToken(false)}
                className="btn btn-primary btn-sm"
              >
                <BellRing size={15} />
                <span>{callingNextOpd ? 'Calling...' : currentOpdItem ? 'Call Next Token' : 'Start OPD (#01)'}</span>
              </button>
              {opdQueueData?.waitingCount === 0 && (opdQueueData?.totalTokens || 0) > 0 && (
                <button
                  type="button"
                  disabled={callingNextOpd}
                  onClick={() => handleCallNextOpdToken(true)}
                  className="btn btn-secondary btn-sm"
                >
                  Restart Queue
                </button>
              )}
            </div>
          </div>
        )}

        {/* WORKSPACE NAVIGATION TABS */}
        <div style={{
          display: 'flex',
          gap: '8px',
          background: '#ffffff',
          padding: '6px',
          borderRadius: '14px',
          border: '1px solid var(--border-light)',
          marginBottom: '2rem',
          flexWrap: 'wrap',
          width: 'fit-content',
        }}>
          <button
            type="button"
            onClick={() => setActiveTab('appointments')}
            style={{
              padding: '0.65rem 1.25rem',
              border: 'none',
              borderRadius: '10px',
              background: activeTab === 'appointments' ? 'var(--primary)' : 'transparent',
              color: activeTab === 'appointments' ? '#ffffff' : 'var(--navy-slate)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Calendar size={16} />
            <span>Consultations Workflow</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('slots')}
            style={{
              padding: '0.65rem 1.25rem',
              border: 'none',
              borderRadius: '10px',
              background: activeTab === 'slots' ? 'var(--primary)' : 'transparent',
              color: activeTab === 'slots' ? '#ffffff' : 'var(--navy-slate)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Clock size={16} />
            <span>Clinic Slots Manager</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            style={{
              padding: '0.65rem 1.25rem',
              border: 'none',
              borderRadius: '10px',
              background: activeTab === 'settings' ? 'var(--primary)' : 'transparent',
              color: activeTab === 'settings' ? '#ffffff' : 'var(--navy-slate)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Settings size={16} />
            <span>Clinic & Profile Settings</span>
          </button>
        </div>

        {/* TAB 1: APPOINTMENTS WORKFLOW */}
        {activeTab === 'appointments' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <h3 style={{ fontSize: '1.25rem', margin: 0 }}>Incoming Patient Visits</h3>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {['all', 'pending', 'confirmed', 'completed'].map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setStatusFilter(filter)}
                    className={`btn btn-sm ${statusFilter === filter ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ textTransform: 'capitalize', fontWeight: 700 }}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '3rem 0' }}>
                <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                <p style={{ marginTop: '0.75rem', color: 'var(--navy-muted)' }}>Loading consultations...</p>
              </div>
            ) : appointments.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--navy-muted)' }}>
                No appointments found for this filter.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Date & Slot</th>
                      <th>Mode</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Workflow Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((apt) => {
                      const isVideo = apt.consultationType === 'Video Consultation' || apt.consultationType === 'Video';
                      const isPending = apt.status === 'pending';
                      const isConfirmed = apt.status === 'confirmed';
                      const isCompleted = apt.status === 'completed';
                      const patientId = apt.patientId?._id || (typeof apt.patientId === 'string' ? apt.patientId : '');

                      return (
                        <tr key={apt._id}>
                          <td>
                            <div style={{ fontWeight: 700, color: 'var(--navy-dark)' }}>
                              {apt.patientId?.name || 'Patient'}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--navy-muted)' }}>
                              Phone: {apt.patientPhone || apt.patientId?.phone || 'N/A'}
                            </div>
                          </td>

                          <td>
                            <div style={{ fontWeight: 600 }}>{apt.appointmentDate}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--primary)' }}>{apt.startTime || '10:00'}</div>
                          </td>

                          <td>
                            <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                              {isVideo ? '💻 Video Call' : '🏥 In-Clinic'}
                            </span>
                          </td>

                          <td style={{ maxWidth: '180px', fontSize: '0.85rem' }}>
                            {apt.reason || 'Routine Consultation'}
                          </td>

                          <td>
                            <span className={`badge badge-${apt.status}`}>
                              {apt.status}
                            </span>
                            {!isVideo && apt.status === 'confirmed' && apt.tokenNumber && (
                              <div style={{
                                marginTop: '4px',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                fontFamily: 'monospace',
                                color: apt.opdStatus === 'in_consultation' ? '#059669' : '#0f766e',
                              }}>
                                Token #{String(apt.tokenNumber).padStart(2, '0')}
                                {apt.opdStatus === 'in_consultation' ? ' • IN CABIN' : apt.opdStatus === 'served' ? ' • SERVED' : ''}
                              </div>
                            )}
                          </td>

                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                              {patientId && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleViewPatientRecords(patientId, apt.patientId?.name || 'Patient')}
                                  title="View Patient Medical Records"
                                >
                                  <FolderOpen size={14} />
                                  <span>Records</span>
                                </button>
                              )}

                              {isPending && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-success btn-sm"
                                    onClick={() => handleUpdateStatus(apt._id, 'confirmed')}
                                  >
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={() => handleUpdateStatus(apt._id, 'rejected')}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}

                              {isConfirmed && (
                                <>
                                  {isVideo && (
                                    <button
                                      type="button"
                                      className="btn btn-primary btn-sm"
                                      style={{ background: '#0284c7', borderColor: '#0284c7' }}
                                      onClick={() => {
                                        setActiveAppointmentForCall(apt);
                                        setTelehealthOpen(true);
                                      }}
                                    >
                                      <Video size={14} />
                                      <span>Call</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    className="btn btn-success btn-sm"
                                    onClick={() => handleOpenRxModal(apt)}
                                  >
                                    Complete & Rx
                                  </button>

                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => handleUpdateStatus(apt._id, 'cancelled')}
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}

                              {isCompleted && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={() => {
                                      setActiveAppointmentForRx(apt);
                                      setViewRxOpen(true);
                                    }}
                                  >
                                    <FileText size={14} />
                                    <span>View Rx</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => handleOpenRxModal(apt)}
                                  >
                                    Edit Rx
                                  </button>
                                </>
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
        )}

        {/* TAB 2: CLINIC SLOTS MANAGER */}
        {activeTab === 'slots' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', alignItems: 'flex-start' }}>
            {/* Slot Batch Generator + Quick Availability */}
            <div className="card">
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Recurring Batch Slot Generator</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--navy-muted)', marginBottom: '1.25rem' }}>
                Generate interval time blocks across multiple days for patients to book.
              </p>

              <form onSubmit={handleCreateSlotBatch}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label" style={{ fontSize: '0.82rem' }}>Start Date</label>
                    <input
                      type="date"
                      min={todayStr}
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="form-control"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" style={{ fontSize: '0.82rem' }}>End Date</label>
                    <input
                      type="date"
                      min={startDate}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="form-control"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.82rem' }}>Active Days</label>
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {ALL_DAYS.map((day) => {
                      const active = selectedDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          style={{
                            padding: '0.3rem 0.6rem',
                            borderRadius: '6px',
                            border: active ? '1px solid var(--primary)' : '1px solid var(--border-light)',
                            background: active ? 'var(--primary-light)' : '#f8fafc',
                            color: active ? 'var(--primary-hover)' : 'var(--navy-muted)',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {day.slice(0, 3)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label" style={{ fontSize: '0.82rem' }}>Shift Start</label>
                    <input
                      type="time"
                      value={shiftStart}
                      onChange={(e) => setShiftStart(e.target.value)}
                      className="form-control"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" style={{ fontSize: '0.82rem' }}>Shift End</label>
                    <input
                      type="time"
                      value={shiftEnd}
                      onChange={(e) => setShiftEnd(e.target.value)}
                      className="form-control"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.82rem' }}>Slot Interval (Minutes)</label>
                  <select
                    className="form-select"
                    value={slotDuration}
                    onChange={(e) => setSlotDuration(e.target.value)}
                  >
                    <option value={15}>15 Minutes</option>
                    <option value={20}>20 Minutes</option>
                    <option value={30}>30 Minutes (Standard)</option>
                    <option value={45}>45 Minutes</option>
                    <option value={60}>60 Minutes</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-primary btn-block" style={{ marginBottom: '1.5rem' }}>
                  <Plus size={16} />
                  <span>Generate Slots Batch</span>
                </button>
              </form>

              <hr style={{ border: 'none', borderTop: '1px solid var(--border-light)', marginBottom: '1.25rem' }} />

              <form onSubmit={handleUpdateQuickAvailability}>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.82rem' }}>Quick Daily Slots (Comma-separated HH:mm)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={customSlotsText}
                    onChange={(e) => setCustomSlotsText(e.target.value)}
                    placeholder="09:00, 10:00, 11:00, 14:00, 15:00"
                  />
                </div>
                <button type="submit" className="btn btn-outline btn-block btn-sm">
                  Save Daily Slots List
                </button>
              </form>
            </div>

            {/* Existing Slots Viewer */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ fontSize: '1.2rem', margin: 0 }}>
                  Live Slots for {slotDate}
                </h3>
                <input
                  type="date"
                  value={slotDate}
                  onChange={(e) => setSlotDate(e.target.value)}
                  className="form-control"
                  style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.85rem' }}
                />
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--navy-muted)', marginBottom: '1.25rem' }}>
                Green = Available, Red = Booked by Patient, Yellow = Locked.
              </p>

              {loadingSlots ? (
                <div style={{ textAlign: 'center', padding: '2rem 0' }}>
                  <div style={{ display: 'inline-block', width: '28px', height: '28px', border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                </div>
              ) : scheduledSlots.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--navy-muted)' }}>
                  No slots currently scheduled for this date. Generate a batch using the form.
                </div>
              ) : (
                <div className="slots-grid">
                  {scheduledSlots.map((slot, idx) => {
                    const statusClass =
                      slot.status === 'booked' ? 'slot-booked' :
                      (slot.status === 'locked' || slot.status === 'held') ? 'slot-held' : 'slot-available';

                    return (
                      <div key={idx} className={`slot-pill ${statusClass}`}>
                        <div>{slot.time}</div>
                        <span style={{ fontSize: '0.7rem', textTransform: 'capitalize', opacity: 0.85 }}>
                          {slot.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CLINIC & PROFILE SETTINGS */}
        {activeTab === 'settings' && (
          <div className="card" style={{ maxWidth: '680px' }}>
            <h3 style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>Hospital & Clinical Practice Settings</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--navy-muted)', marginBottom: '1.5rem' }}>
              Update your consultation fee, clinic location, bio, and clinical experience.
            </p>

            <form onSubmit={handleSaveProfileSettings}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Hospital / Clinic Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.clinicName}
                    onChange={(e) => setProfileForm({ ...profileForm, clinicName: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Consultation Fee (₹)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={profileForm.consultationFee}
                    onChange={(e) => setProfileForm({ ...profileForm, consultationFee: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Clinical Experience (Years)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={profileForm.experience}
                    onChange={(e) => setProfileForm({ ...profileForm, experience: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Professional Clinical Bio</label>
                <textarea
                  className="form-control"
                  rows={4}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                />
              </div>

              <button type="submit" className="btn btn-primary">
                <Save size={16} />
                <span>Save Profile Settings</span>
              </button>
            </form>
          </div>
        )}
      </div>

      {/* WRITE PRESCRIPTION (Rx) MODAL */}
      {rxModalOpen && (
        <div className="modal-overlay" onClick={() => setRxModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '780px' }}>
            <div className="modal-header">
              <h3 style={{ margin: 0, fontSize: '1.25rem' }}>
                Complete Visit & Issue Digital Rx — {activeAppointmentForRx?.patientId?.name || 'Patient'}
              </h3>
              <button type="button" onClick={() => setRxModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>

            <form onSubmit={handleSavePrescription} className="modal-body">
              <div className="form-group">
                <label className="form-label">Clinical Diagnosis & Notes</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="E.g., Patient presented with mild seasonal fever. Vitals stable..."
                  value={rxDiagnosis}
                  onChange={(e) => setRxDiagnosis(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <strong style={{ fontSize: '0.95rem' }}>Prescribed Medicines (Posology)</strong>
                <button type="button" onClick={handleAddMedicineRow} className="btn btn-outline btn-sm">
                  + Add Medicine
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                {rxMedicines.map((med, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 1.3fr 1fr auto', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Medicine Name"
                      value={med.name}
                      onChange={(e) => handleMedicineChange(idx, 'name', e.target.value)}
                      required
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="1 - 0 - 1"
                      value={med.dosage}
                      onChange={(e) => handleMedicineChange(idx, 'dosage', e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="After Meals"
                      value={med.instruction}
                      onChange={(e) => handleMedicineChange(idx, 'instruction', e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="5 Days"
                      value={med.duration}
                      onChange={(e) => handleMedicineChange(idx, 'duration', e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveMedicineRow(idx)}
                      style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '6px' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" onClick={() => setRxModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submittingRx} className="btn btn-primary">
                  {submittingRx ? 'Saving Rx...' : 'Complete & Issue Prescription'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PATIENT RECORDS MODAL */}
      {patientRecordsModalOpen && (
        <div className="modal-overlay" onClick={() => setPatientRecordsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>
                Medical Records — {patientRecordsTarget.name}
              </h3>
              <button
                type="button"
                onClick={() => setPatientRecordsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              {patientRecordsTarget.loading ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--navy-muted)' }}>
                  Loading patient lab reports...
                </div>
              ) : patientRecordsTarget.records.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--navy-muted)' }}>
                  No medical records uploaded by this patient yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {patientRecordsTarget.records.map((rec) => (
                    <div
                      key={rec._id}
                      style={{
                        background: '#f8fafc',
                        border: '1px solid var(--border-light)',
                        borderRadius: '12px',
                        padding: '1rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.72rem', background: '#e0f2fe', color: '#0284c7', padding: '2px 8px', borderRadius: '9999px', fontWeight: 700 }}>
                            {rec.recordType || 'Lab Report'}
                          </span>
                          <span style={{ fontSize: '0.78rem', color: 'var(--navy-muted)' }}>{rec.recordDate}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewRecord(rec)}
                          className="btn btn-outline btn-sm"
                          style={{ fontSize: '0.74rem', padding: '0.25rem 0.6rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Eye size={13} />
                          <span>View Report</span>
                        </button>
                      </div>
                      <h4 style={{ margin: '0.2rem 0', fontSize: '1rem', color: 'var(--navy-dark)' }}>{rec.title}</h4>
                      <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--navy-slate)' }}>
                        <strong>Findings:</strong> {rec.summary || 'Normal physiological markers.'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View Issued Rx Modal */}
      <PrescriptionViewerModal
        isOpen={viewRxOpen}
        onClose={() => setViewRxOpen(false)}
        appointment={activeAppointmentForRx}
      />

      {/* Medical Record File Preview Modal */}
      <MedicalRecordPreviewModal
        isOpen={Boolean(previewRecord)}
        onClose={() => setPreviewRecord(null)}
        record={previewRecord}
      />

      {/* Telehealth Room Modal */}
      <TelehealthRoom
        isOpen={telehealthOpen}
        onClose={() => setTelehealthOpen(false)}
        appointment={activeAppointmentForCall}
        currentUserRole="doctor"
      />

      {/* Incoming Video Call Listener */}
      <IncomingCallListener
        appointments={appointments}
        currentUserRole="doctor"
        isCallOpen={telehealthOpen}
        onAcceptCall={(apt) => {
          setActiveAppointmentForCall(apt);
          setTelehealthOpen(true);
        }}
      />
    </div>
  );
};
