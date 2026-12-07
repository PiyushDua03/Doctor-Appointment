import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Activity, Lock, Mail, Eye, EyeOff, ShieldCheck, Sparkles } from 'lucide-react';

const DEMO_ACCOUNTS = {
  patient: { role: 'patient', label: '👤 Patient', email: 'patient@doctorp.com', password: 'Patient@123' },
  doctor: { role: 'doctor', label: '👨‍⚕️ Doctor', email: 'dr.sharma@doctorp.com', password: 'Doctor@123' },
  admin: { role: 'admin', label: '👑 Admin', email: 'admin@doctorp.com', password: 'Admin@123' },
};

export const LoginPage = () => {
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeDemoTab, setActiveDemoTab] = useState('patient');
  const [email, setEmail] = useState('patient@doctorp.com');
  const [password, setPassword] = useState('Patient@123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSelectDemoTab = (roleKey) => {
    setActiveDemoTab(roleKey);
    setEmail(DEMO_ACCOUNTS[roleKey].email);
    setPassword(DEMO_ACCOUNTS[roleKey].password);
    showToast(`Autofilled ${roleKey.toUpperCase()} demo credentials!`, 'info');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      showToast('Please enter both email and password.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const data = await login(email.trim(), password);
      showToast(`Welcome back, ${data.user.name}!`, 'success');

      setTimeout(() => {
        if (redirect && !redirect.includes('login')) {
          navigate(redirect);
        } else if (data.user.role === 'admin') {
          navigate('/admin-dashboard');
        } else if (data.user.role === 'doctor') {
          navigate('/doctor-dashboard');
        } else {
          navigate('/patient-dashboard');
        }
      }, 500);
    } catch (err) {
      showToast(err.message || 'Invalid email or password.', 'error');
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
      padding: '2.5rem 1.5rem',
      background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
    }}>
      <div style={{
        maxWidth: '480px',
        width: '100%',
        background: '#ffffff',
        borderRadius: '24px',
        padding: '2.5rem',
        boxShadow: 'var(--shadow-xl)',
        border: '1px solid var(--border-light)',
      }}>
        {/* Brand Header */}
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
            Sign In to DoctorP
          </h2>
          <p style={{ color: 'var(--navy-muted)', fontSize: '0.9rem' }}>
            Access verified hospital bookings, consultations, & records
          </p>
        </div>

        {/* 1-CLICK DEMO LOGIN TABS */}
        <div style={{
          background: '#f1f5f9',
          padding: '4px',
          borderRadius: '12px',
          display: 'flex',
          gap: '4px',
          marginBottom: '1.75rem',
        }}>
          {Object.keys(DEMO_ACCOUNTS).map((key) => {
            const acc = DEMO_ACCOUNTS[key];
            const isSelected = activeDemoTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectDemoTab(key)}
                style={{
                  flex: 1,
                  padding: '0.6rem 0.4rem',
                  border: 'none',
                  borderRadius: '9px',
                  background: isSelected ? '#ffffff' : 'transparent',
                  color: isSelected ? 'var(--primary)' : 'var(--navy-slate)',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  boxShadow: isSelected ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                  transition: 'var(--transition)',
                }}
              >
                {acc.label}
              </button>
            );
          })}
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="email"
                className="form-control"
                placeholder="name@doctorp.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: '2.4rem' }}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <label className="form-label" style={{ margin: 0 }}>Password</label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--navy-muted)',
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer',
                }}
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                <span>{showPassword ? 'Hide' : 'Show'}</span>
              </button>
            </div>
            <div style={{ position: 'relative' }}>
              <Lock size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: '2.4rem' }}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg"
            disabled={loading}
            style={{ marginTop: '1rem', fontWeight: 700 }}
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        {/* Register Prompt */}
        <div style={{ textAlign: 'center', marginTop: '1.75rem', fontSize: '0.9rem', color: 'var(--navy-muted)' }}>
          Don't have an account yet?{' '}
          <Link to="/register" style={{ fontWeight: 700, color: 'var(--primary)' }}>
            Register Free
          </Link>
        </div>
      </div>
    </div>
  );
};
