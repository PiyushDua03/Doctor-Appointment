import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch } from '../../services/api';
import {
  Users,
  Stethoscope,
  Calendar,
  DollarSign,
  Trash2,
  Plus,
  Download,
  X,
} from 'lucide-react';

export const AdminDashboardPage = () => {
  const { user, isLoggedIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get('tab');
  const validAdminTabs = ['doctors', 'patients', 'appointments'];
  const activeTab = validAdminTabs.includes(tabParam) ? tabParam : 'doctors';
  const [stats, setStats] = useState({
    totalDoctors: 0,
    totalPatients: 0,
    totalAppointments: 0,
    totalRevenue: 0,
  });

  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Doctor Modal
  const [addDoctorModalOpen, setAddDoctorModalOpen] = useState(false);
  const [addingDoctor, setAddingDoctor] = useState(false);
  const [newDoctor, setNewDoctor] = useState({
    name: '',
    email: '',
    password: 'Doctor@123',
    phone: '+91 98111 22334',
    specialization: 'Cardiology',
    experience: 8,
    consultationFee: 700,
    clinicName: 'Apollo Multi-Speciality Clinic',
    city: 'New Delhi',
  });

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login?redirect=/admin-dashboard');
      return;
    }
    if (user?.role === 'patient') {
      navigate('/patient-dashboard', { replace: true });
      return;
    }
    if (user?.role === 'doctor') {
      navigate('/doctor-dashboard', { replace: true });
      return;
    }
    loadAdminStats();
    if (activeTab === 'doctors') loadDoctors();
    else if (activeTab === 'patients') loadPatients();
    else if (activeTab === 'appointments') loadAppointments();
  }, [isLoggedIn, user, activeTab]);

  const loadAdminStats = async () => {
    try {
      const data = await apiFetch('/admin/dashboard');
      setStats(data.stats || { totalDoctors: 0, totalPatients: 0, totalAppointments: 0, totalRevenue: 0 });
    } catch (err) {
      console.error('Error fetching admin stats:', err);
    }
  };

  const loadDoctors = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/admin/doctors');
      setDoctors(data.doctors || []);
    } catch (err) {
      console.error('Error loading admin doctors:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/admin/patients');
      setPatients(data.patients || []);
    } catch (err) {
      console.error('Error loading admin patients:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/admin/appointments');
      setAppointments(data.appointments || []);
    } catch (err) {
      console.error('Error loading admin appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab) => {
    setSearchParams({ tab }, { replace: true });
  };

  const handleToggleDoctorApproval = async (docId, newStatus) => {
    try {
      await apiFetch(`/admin/doctors/${docId}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      showToast(`Doctor credentials marked as ${newStatus.toUpperCase()}`, 'success');
      loadAdminStats();
      loadDoctors();
    } catch (err) {
      showToast(err.message || 'Failed to update approval.', 'error');
    }
  };

  const handleDeleteDoctor = async (docId, docName) => {
    if (!window.confirm(`Are you sure you want to permanently remove ${docName} from DoctorP?`)) return;

    try {
      await apiFetch(`/admin/doctors/${docId}`, { method: 'DELETE' });
      showToast(`${docName} removed from platform.`, 'info');
      loadAdminStats();
      loadDoctors();
    } catch (err) {
      showToast(err.message || 'Failed to delete doctor.', 'error');
    }
  };

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    setAddingDoctor(true);
    try {
      const res = await apiFetch('/admin/doctors', {
        method: 'POST',
        body: JSON.stringify(newDoctor),
      });
      showToast(res.message || 'Doctor added & approved!', 'success');
      setAddDoctorModalOpen(false);
      setNewDoctor({
        name: '',
        email: '',
        password: 'Doctor@123',
        phone: '+91 98111 22334',
        specialization: 'Cardiology',
        experience: 8,
        consultationFee: 700,
        clinicName: 'Apollo Multi-Speciality Clinic',
        city: 'New Delhi',
      });
      loadAdminStats();
      loadDoctors();
    } catch (err) {
      showToast(err.message || 'Failed to create doctor.', 'error');
    } finally {
      setAddingDoctor(false);
    }
  };

  const handleExportAppointmentsCsv = () => {
    if (appointments.length === 0) {
      showToast('No bookings available to export.', 'warning');
      return;
    }
    const headers = ['Booking ID', 'Patient', 'Doctor', 'Department', 'Date', 'Time', 'Fee (INR)', 'Status'];
    const rows = appointments.map((apt) => [
      `"${apt.appointmentId || apt._id}"`,
      `"${apt.patientId?.name || 'Patient'}"`,
      `"${apt.doctorId?.name || 'Doctor'}"`,
      `"${apt.doctorId?.specialization || 'Medical'}"`,
      `"${apt.appointmentDate || ''}"`,
      `"${apt.startTime || ''}"`,
      `"${apt.fee || 0}"`,
      `"${apt.status || ''}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `DoctorP_All_Bookings_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Platform bookings CSV exported!', 'success');
  };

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
          gap: '1rem',
        }}>
          <div>
            <span style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.9, color: '#f59e0b', fontWeight: 700 }}>
              Platform Administrative Console
            </span>
            <h1 style={{ fontSize: '2rem', color: '#ffffff', margin: '0.25rem 0 0.5rem' }}>
              System Administration
            </h1>
            <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.95rem' }}>
              Monitor healthcare platform metrics, approve doctor credentials, manage patient accounts, and view all bookings.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setAddDoctorModalOpen(true)}
            style={{ fontWeight: 700 }}
          >
            <Plus size={16} />
            <span>Add Verified Doctor</span>
          </button>
        </div>

        {/* METRICS ROW */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1.25rem',
          marginBottom: '2rem',
        }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#ccfbf1', color: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Stethoscope size={24} />
            </div>
            <div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{stats.totalDoctors ?? doctors.length}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>Registered Doctors</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={24} />
            </div>
            <div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{stats.totalPatients ?? 0}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>Registered Patients</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Calendar size={24} />
            </div>
            <div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>{stats.totalAppointments ?? 0}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>Total Appointments</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DollarSign size={24} />
            </div>
            <div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>₹{stats.totalRevenue ?? 0}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--navy-muted)' }}>Platform Volume</div>
            </div>
          </div>
        </div>

        {/* TABS */}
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
            onClick={() => handleTabChange('doctors')}
            style={{
              padding: '0.65rem 1.25rem',
              border: 'none',
              borderRadius: '10px',
              background: activeTab === 'doctors' ? 'var(--primary)' : 'transparent',
              color: activeTab === 'doctors' ? '#ffffff' : 'var(--navy-slate)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Stethoscope size={16} />
            <span>Doctor Credentials & Approvals</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('patients')}
            style={{
              padding: '0.65rem 1.25rem',
              border: 'none',
              borderRadius: '10px',
              background: activeTab === 'patients' ? 'var(--primary)' : 'transparent',
              color: activeTab === 'patients' ? '#ffffff' : 'var(--navy-slate)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Users size={16} />
            <span>Patient Accounts</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('appointments')}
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
            <span>All Bookings Oversight</span>
          </button>
        </div>

        {/* TAB 1: DOCTORS APPROVALS */}
        {activeTab === 'doctors' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>Doctor Verification & Compliance</h3>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '3rem 0' }}>
                <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              </div>
            ) : doctors.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--navy-muted)' }}>No doctors found.</div>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Doctor Name</th>
                      <th>Specialization</th>
                      <th>Clinic & City</th>
                      <th>Medical Reg. No</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doctors.map((doc) => {
                      const isApproved = doc.approvalStatus === 'approved';
                      return (
                        <tr key={doc._id}>
                          <td>
                            <strong>{doc.name}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--navy-muted)' }}>
                              {doc.userId?.email || doc.email || ''}
                            </div>
                          </td>
                          <td>
                            <span className="doctor-specialty-chip">{doc.specialization}</span>
                          </td>
                          <td>{doc.clinicName || 'Clinic'}, {doc.location?.city || 'New Delhi'}</td>
                          <td style={{ fontFamily: 'monospace' }}>{doc.medicalRegNumber || 'MCI-84920'}</td>
                          <td><strong>₹{doc.consultationFee || 500}</strong></td>
                          <td>
                            <span className={`badge ${isApproved ? 'badge-completed' : 'badge-pending'}`}>
                              {doc.approvalStatus || 'pending'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                              {isApproved ? (
                                <button
                                  type="button"
                                  className="btn btn-warning btn-sm"
                                  onClick={() => handleToggleDoctorApproval(doc._id, 'rejected')}
                                >
                                  Suspend
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-success btn-sm"
                                  onClick={() => handleToggleDoctorApproval(doc._id, 'approved')}
                                >
                                  Approve
                                </button>
                              )}

                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteDoctor(doc._id, doc.name)}
                                title="Remove Doctor"
                              >
                                <Trash2 size={14} />
                              </button>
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

        {/* TAB 2: PATIENTS */}
        {activeTab === 'patients' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>Registered Patient Users</h3>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '3rem 0' }}>
                <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              </div>
            ) : patients.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--navy-muted)' }}>No patients registered yet.</div>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Patient Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Gender & Age</th>
                      <th>Registered Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patients.map((pat) => (
                      <tr key={pat._id}>
                        <td><strong>{pat.name}</strong></td>
                        <td>{pat.email}</td>
                        <td>{pat.phone || 'N/A'}</td>
                        <td>{pat.gender || 'Not specified'} • {pat.age || 'N/A'} yrs</td>
                        <td>{new Date(pat.createdAt || Date.now()).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: APPOINTMENTS */}
        {activeTab === 'appointments' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
              <h3 style={{ fontSize: '1.25rem', margin: 0 }}>All Platform Bookings</h3>
              <button type="button" onClick={handleExportAppointmentsCsv} className="btn btn-outline btn-sm">
                <Download size={14} />
                <span>Export CSV</span>
              </button>
            </div>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '3rem 0' }}>
                <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              </div>
            ) : appointments.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--navy-muted)' }}>No appointments recorded.</div>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Booking ID</th>
                      <th>Doctor</th>
                      <th>Patient</th>
                      <th>Date & Slot</th>
                      <th>Mode</th>
                      <th>Fee</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((apt) => (
                      <tr key={apt._id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                          {apt.appointmentId || apt._id?.slice(-8)}
                        </td>
                        <td>{apt.doctorId?.name || 'Dr. Doctor'}</td>
                        <td>{apt.patientId?.name || 'Patient'}</td>
                        <td>{apt.appointmentDate} ({apt.startTime})</td>
                        <td>{apt.consultationType || 'In-Clinic Visit'}</td>
                        <td>₹{apt.fee || 500}</td>
                        <td>
                          <span className={`badge badge-${apt.status}`}>
                            {apt.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ADD DOCTOR MODAL */}
      {addDoctorModalOpen && (
        <div className="modal-overlay" onClick={() => setAddDoctorModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px' }}>
            <div className="modal-header">
              <h3 style={{ margin: 0, fontSize: '1.25rem' }}>Add Verified Doctor</h3>
              <button type="button" onClick={() => setAddDoctorModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateDoctor} className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Doctor Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Dr. Ananya Kapoor"
                    value={newDoctor.name}
                    onChange={(e) => setNewDoctor({ ...newDoctor, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="dr.ananya@doctorp.com"
                    value={newDoctor.email}
                    onChange={(e) => setNewDoctor({ ...newDoctor, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newDoctor.password}
                    onChange={(e) => setNewDoctor({ ...newDoctor, password: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Specialization</label>
                  <select
                    className="form-select"
                    value={newDoctor.specialization}
                    onChange={(e) => setNewDoctor({ ...newDoctor, specialization: e.target.value })}
                  >
                    <option value="Cardiology">Cardiology</option>
                    <option value="Dermatology">Dermatology</option>
                    <option value="Pediatrics">Pediatrics</option>
                    <option value="Neurology">Neurology</option>
                    <option value="Orthopedics">Orthopedics</option>
                    <option value="General Medicine">General Medicine</option>
                    <option value="Dentistry">Dentistry</option>
                    <option value="Ophthalmology">Ophthalmology</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Experience (Years)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={newDoctor.experience}
                    onChange={(e) => setNewDoctor({ ...newDoctor, experience: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Fee (₹)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={newDoctor.consultationFee}
                    onChange={(e) => setNewDoctor({ ...newDoctor, consultationFee: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Clinic Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newDoctor.clinicName}
                    onChange={(e) => setNewDoctor({ ...newDoctor, clinicName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newDoctor.city}
                    onChange={(e) => setNewDoctor({ ...newDoctor, city: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setAddDoctorModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={addingDoctor} className="btn btn-primary">
                  {addingDoctor ? 'Adding...' : 'Add & Verify Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
