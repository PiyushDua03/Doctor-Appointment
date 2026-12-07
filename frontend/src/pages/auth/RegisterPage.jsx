import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Activity, User, Mail, Lock, Phone, Stethoscope, Building, Award, CheckCircle } from 'lucide-react';

export const RegisterPage = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState('patient'); // 'patient' | 'doctor'
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    gender: 'Male',
    age: '',
    // Doctor specific fields
    specialization: 'General Medicine',
    qualifications: 'MBBS, MD',
    experience: 5,
    consultationFee: 500,
    clinicName: 'City Health Center',
    city: 'New Delhi',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.email.trim() || !formData.password) {
      showToast('Please fill out all required fields.', 'warning');
      return;
    }

    if (formData.password.length < 6) {
      showToast('Password must be at least 6 characters.', 'warning');
      return;
    }

    setLoading(true);

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      password: formData.password,
      role,
      phone: formData.phone.trim(),
      gender: formData.gender,
      age: formData.age ? Number(formData.age) : 30,
    };

    if (role === 'doctor') {
      payload.specialization = formData.specialization;
      payload.qualifications = formData.qualifications;
      payload.experience = Number(formData.experience) || 3;
      payload.consultationFee = Number(formData.consultationFee) || 500;
      payload.clinicName = formData.clinicName;
      payload.city = formData.city;
    }

    try {
      const data = await register(payload);
      showToast('Account created successfully! Welcome to DoctorP.', 'success');

      setTimeout(() => {
        if (role === 'doctor') navigate('/doctor-dashboard');
        else navigate('/patient-dashboard');
      }, 500);
    } catch (err) {
      showToast(err.message || 'Registration failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '85vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '3rem 1.5rem',
      background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
    }}>
      <div style={{
        maxWidth: role === 'doctor' ? '680px' : '520px',
        width: '100%',
        background: '#ffffff',
        borderRadius: '24px',
        padding: '2.5rem',
        boxShadow: 'var(--shadow-xl)',
        border: '1px solid var(--border-light)',
        transition: 'all 0.3s ease',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, var(--primary) 0%, #0f766e 100%)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 0.75rem',
            boxShadow: 'var(--shadow-teal)',
          }}>
            <Activity size={28} />
          </div>
          <h2 style={{ fontSize: '1.8rem', color: 'var(--navy-dark)', marginBottom: '0.25rem' }}>
            Create Your Account
          </h2>
          <p style={{ color: 'var(--navy-muted)', fontSize: '0.9rem' }}>
            Join thousands of patients and verified clinicians across India
          </p>
        </div>

        {/* Role Toggle Selector */}
        <div style={{
          background: '#f1f5f9',
          padding: '4px',
          borderRadius: '12px',
          display: 'flex',
          gap: '4px',
          marginBottom: '1.75rem',
        }}>
          <button
            type="button"
            onClick={() => setRole('patient')}
            style={{
              flex: 1,
              padding: '0.65rem',
              border: 'none',
              borderRadius: '9px',
              background: role === 'patient' ? '#ffffff' : 'transparent',
              color: role === 'patient' ? 'var(--primary)' : 'var(--navy-slate)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              boxShadow: role === 'patient' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            👤 Register as Patient
          </button>

          <button
            type="button"
            onClick={() => setRole('doctor')}
            style={{
              flex: 1,
              padding: '0.65rem',
              border: 'none',
              borderRadius: '9px',
              background: role === 'doctor' ? '#ffffff' : 'transparent',
              color: role === 'doctor' ? 'var(--primary)' : 'var(--navy-slate)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              boxShadow: role === 'doctor' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            👨‍⚕️ Register as Doctor
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Common fields */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Full Legal Name</label>
              <input
                type="text"
                name="name"
                className="form-control"
                placeholder={role === 'doctor' ? 'Dr. Priya Mehta' : 'Rahul Sharma'}
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                name="email"
                className="form-control"
                placeholder="email@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                name="password"
                className="form-control"
                placeholder="At least 6 characters"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                name="phone"
                className="form-control"
                placeholder="9876543210"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Gender</label>
              <select name="gender" className="form-select" value={formData.gender} onChange={handleChange}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Age</label>
              <input
                type="number"
                name="age"
                className="form-control"
                placeholder="30"
                value={formData.age}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* Doctor specific fields */}
          {role === 'doctor' && (
            <div style={{
              background: '#f8fafc',
              border: '1px solid var(--border-light)',
              borderRadius: '16px',
              padding: '1.25rem',
              marginTop: '0.5rem',
              marginBottom: '1rem',
            }}>
              <h4 style={{ fontSize: '1rem', color: 'var(--navy-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Stethoscope size={18} color="var(--primary)" />
                <span>Clinical & Practice Credentials</span>
              </h4>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Specialization</label>
                  <select name="specialization" className="form-select" value={formData.specialization} onChange={handleChange}>
                    <option value="General Medicine">General Medicine</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Dermatology">Dermatology</option>
                    <option value="Pediatrics">Pediatrics</option>
                    <option value="Neurology">Neurology</option>
                    <option value="Orthopedics">Orthopedics</option>
                    <option value="Dentistry">Dentistry</option>
                    <option value="Ophthalmology">Ophthalmology</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Qualifications</label>
                  <input
                    type="text"
                    name="qualifications"
                    className="form-control"
                    placeholder="MBBS, MD, DM"
                    value={formData.qualifications}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Experience (Years)</label>
                  <input
                    type="number"
                    name="experience"
                    className="form-control"
                    value={formData.experience}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Consultation Fee (₹)</label>
                  <input
                    type="number"
                    name="consultationFee"
                    className="form-control"
                    value={formData.consultationFee}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Hospital / Clinic Name</label>
                  <input
                    type="text"
                    name="clinicName"
                    className="form-control"
                    placeholder="Apollo Medical Clinic"
                    value={formData.clinicName}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    name="city"
                    className="form-control"
                    placeholder="New Delhi"
                    value={formData.city}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg"
            disabled={loading}
            style={{ marginTop: '1rem', fontWeight: 700 }}
          >
            {loading ? 'Creating Account...' : `Register as ${role === 'doctor' ? 'Doctor' : 'Patient'}`}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.75rem', fontSize: '0.9rem', color: 'var(--navy-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ fontWeight: 700, color: 'var(--primary)' }}>
            Sign In here
          </Link>
        </div>
      </div>
    </div>
  );
};
