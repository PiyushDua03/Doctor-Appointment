import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { NotificationBell } from '../notifications/NotificationBell';
import {
  Activity,
  User,
  Calendar,
  LogOut,
  Menu,
  X,
  Stethoscope,
  Search,
  Home,
  Clock,
  Settings,
  Users,
  ShieldCheck,
  LayoutDashboard,
} from 'lucide-react';

export const Navbar = () => {
  const { user, isLoggedIn, logout, getDashboardPath } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const role = isLoggedIn && user?.role ? user.role : 'guest';

  const handleLogout = () => {
    logout();
    showToast('You have been logged out.', 'info');
    navigate('/login');
    setMobileMenuOpen(false);
  };

  // Role-based visual themes
  const themeMap = {
    guest: {
      isDark: false,
      headerBg: 'rgba(255, 255, 255, 0.96)',
      borderColor: 'var(--border-light)',
      brandText: 'var(--navy-dark)',
      subtitle: 'Healthcare Portal',
      subtitleColor: 'var(--navy-muted)',
      linkColor: 'var(--navy-slate)',
      activeColor: 'var(--primary)',
      badgeBg: 'var(--primary)',
      badgeColor: '#ffffff',
      banner: null,
    },
    patient: {
      isDark: false,
      headerBg: 'rgba(255, 255, 255, 0.97)',
      borderColor: '#ccfbf1',
      brandText: 'var(--navy-dark)',
      subtitle: 'Patient Portal',
      subtitleColor: '#0d9488',
      linkColor: 'var(--navy-slate)',
      activeColor: '#0d9488',
      badgeBg: '#0d9488',
      badgeColor: '#ffffff',
      banner: {
        bg: 'linear-gradient(90deg, #0d9488 0%, #0284c7 100%)',
        color: '#ffffff',
        text: '🩺 Patient Portal • Instant slot locking, digital check-in passes & verified prescriptions',
      },
    },
    doctor: {
      isDark: true,
      headerBg: '#0f172a',
      borderColor: '#1e293b',
      brandText: '#ffffff',
      subtitle: 'Clinician Workspace',
      subtitleColor: '#5eead4',
      linkColor: '#cbd5e1',
      activeColor: '#2dd4bf',
      badgeBg: '#0d9488',
      badgeColor: '#ffffff',
      banner: {
        bg: '#042f2e',
        color: '#99f6e4',
        text: `👨‍⚕️ Doctor Workspace • ${user?.name || 'Clinician'} • OPD Consultation Portal Active`,
      },
    },
    admin: {
      isDark: true,
      headerBg: '#111827',
      borderColor: '#374151',
      brandText: '#ffffff',
      subtitle: 'Admin Console',
      subtitleColor: '#fbbf24',
      linkColor: '#d1d5db',
      activeColor: '#f59e0b',
      badgeBg: '#f59e0b',
      badgeColor: '#111827',
      banner: {
        bg: '#1f2937',
        color: '#fde68a',
        text: '🛡️ System Administration Console • Doctor Verification & Platform Oversight Active',
      },
    },
  };

  const theme = themeMap[role] || themeMap.guest;

  // Role-specific navigation links
  const navLinksByRole = {
    guest: [
      { label: 'Home', to: '/', icon: <Home size={16} /> },
      { label: 'Find Doctors', to: '/doctors', icon: <Stethoscope size={16} /> },
      { label: 'Track Appointment', to: '/my-appointments', icon: <Search size={16} /> },
    ],
    patient: [
      { label: 'Home', to: '/', icon: <Home size={16} /> },
      { label: 'Find Doctors', to: '/doctors', icon: <Stethoscope size={16} /> },
      { label: 'My Appointments', to: '/my-appointments', icon: <Calendar size={16} /> },
      { label: 'Patient Dashboard', to: '/patient-dashboard', icon: <LayoutDashboard size={16} /> },
    ],
    doctor: [
      { label: 'Consultations', to: '/doctor-dashboard?tab=appointments', match: { path: '/doctor-dashboard', tab: 'appointments', defaultTab: true }, icon: <Calendar size={16} /> },
      { label: 'Manage Slots', to: '/doctor-dashboard?tab=slots', match: { path: '/doctor-dashboard', tab: 'slots' }, icon: <Clock size={16} /> },
      { label: 'Clinic Settings', to: '/doctor-dashboard?tab=settings', match: { path: '/doctor-dashboard', tab: 'settings' }, icon: <Settings size={16} /> },
      { label: 'Directory', to: '/doctors', icon: <Stethoscope size={16} /> },
    ],
    admin: [
      { label: 'Doctor Approvals', to: '/admin-dashboard?tab=doctors', match: { path: '/admin-dashboard', tab: 'doctors', defaultTab: true }, icon: <ShieldCheck size={16} /> },
      { label: 'Patients', to: '/admin-dashboard?tab=patients', match: { path: '/admin-dashboard', tab: 'patients' }, icon: <Users size={16} /> },
      { label: 'All Bookings', to: '/admin-dashboard?tab=appointments', match: { path: '/admin-dashboard', tab: 'appointments' }, icon: <Calendar size={16} /> },
      { label: 'Public Directory', to: '/doctors', icon: <Stethoscope size={16} /> },
    ],
  };

  const navLinks = navLinksByRole[role] || navLinksByRole.guest;

  const isLinkActive = (item) => {
    if (item.match) {
      if (location.pathname !== item.match.path) return false;
      const currentTab = new URLSearchParams(location.search).get('tab');
      if (!currentTab && item.match.defaultTab) return true;
      return currentTab === item.match.tab;
    }
    return location.pathname === item.to;
  };

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 1000,
      backgroundColor: theme.headerBg,
      backdropFilter: 'blur(10px)',
      borderBottom: `1px solid ${theme.borderColor}`,
      boxShadow: 'var(--shadow-sm)',
    }}>
      {/* Role Status Top Strip */}
      {theme.banner && (
        <div style={{
          background: theme.banner.bg,
          color: theme.banner.color,
          fontSize: '0.76rem',
          fontWeight: 600,
          padding: '0.32rem 1rem',
          textAlign: 'center',
          letterSpacing: '0.2px',
        }}>
          {theme.banner.text}
        </div>
      )}

      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '70px',
      }}>
        {/* Brand Logo */}
        <Link
          to={role === 'doctor' ? '/doctor-dashboard' : role === 'admin' ? '/admin-dashboard' : '/'}
          style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}
        >
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '11px',
            background: role === 'admin'
              ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
              : 'linear-gradient(135deg, var(--primary) 0%, #0f766e 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: role === 'admin' ? '#111827' : '#ffffff',
            boxShadow: role === 'admin' ? '0 4px 12px rgba(245, 158, 11, 0.35)' : 'var(--shadow-teal)',
          }}>
            <Activity size={22} />
          </div>
          <div>
            <span style={{
              fontSize: '1.4rem',
              fontWeight: 800,
              fontFamily: 'var(--font-heading)',
              color: theme.brandText,
              letterSpacing: '-0.5px',
            }}>
              Doctor<span style={{ color: role === 'admin' ? '#f59e0b' : 'var(--primary)' }}>P</span>
            </span>
            <span style={{
              display: 'block',
              fontSize: '0.64rem',
              fontWeight: 700,
              color: theme.subtitleColor,
              textTransform: 'uppercase',
              letterSpacing: '1px',
              marginTop: '-3px',
            }}>
              {theme.subtitle}
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links (Role-Specific) */}
        <nav style={{
          display: 'none',
          alignItems: 'center',
          gap: '1.5rem',
        }} className="desktop-nav">
          {navLinks.map((item) => {
            const active = isLinkActive(item);
            return (
              <Link
                key={item.to}
                to={item.to}
                style={{
                  fontWeight: active ? 700 : 600,
                  fontSize: '0.92rem',
                  color: active ? theme.activeColor : theme.linkColor,
                  borderBottom: active ? `2px solid ${theme.activeColor}` : '2px solid transparent',
                  padding: '0.45rem 0',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'var(--transition)',
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop Auth Controls */}
        <div style={{ display: 'none', alignItems: 'center', gap: '0.85rem' }} className="desktop-auth">
          {isLoggedIn ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <NotificationBell isDark={theme.isDark} />

              <Link
                to={getDashboardPath()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontWeight: 700,
                  fontSize: '0.86rem',
                  borderRadius: '9999px',
                  padding: '0.42rem 0.9rem',
                  border: `1px solid ${theme.activeColor}`,
                  color: theme.isDark ? '#ffffff' : theme.activeColor,
                  background: theme.isDark ? 'rgba(255,255,255,0.06)' : 'transparent',
                }}
              >
                <User size={15} />
                <span>{user?.name || 'Dashboard'}</span>
                <span style={{
                  fontSize: '0.68rem',
                  background: theme.badgeBg,
                  color: theme.badgeColor,
                  padding: '2px 7px',
                  borderRadius: '4px',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                }}>
                  {role}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-secondary btn-sm"
                title="Log Out"
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: '8px',
                  background: theme.isDark ? '#1e293b' : '#f1f5f9',
                  color: theme.isDark ? '#e2e8f0' : 'var(--navy-slate)',
                  borderColor: theme.isDark ? '#334155' : '#cbd5e1',
                }}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Link to="/login" className="btn btn-secondary btn-sm" style={{ fontWeight: 700 }}>
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
                Register Free
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Controls (Bell + Hamburger) */}
        <div className="mobile-toggle" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {isLoggedIn && <NotificationBell isDark={theme.isDark} />}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              background: 'none',
              border: 'none',
              color: theme.brandText,
              cursor: 'pointer',
              padding: '8px',
            }}
          >
            {mobileMenuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer (Role-Specific) */}
      {mobileMenuOpen && (
        <div style={{
          padding: '1.25rem 1.5rem',
          backgroundColor: theme.isDark ? theme.headerBg : '#ffffff',
          borderTop: `1px solid ${theme.borderColor}`,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem',
        }}>
          {navLinks.map((item) => {
            const active = isLinkActive(item);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  fontWeight: active ? 700 : 600,
                  fontSize: '0.98rem',
                  color: active ? theme.activeColor : theme.linkColor,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}

          <hr style={{ border: 'none', borderTop: `1px solid ${theme.borderColor}` }} />

          {isLoggedIn ? (
            <>
              <Link
                to={getDashboardPath()}
                onClick={() => setMobileMenuOpen(false)}
                className="btn btn-primary btn-block"
              >
                Go to {role.toUpperCase()} Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-secondary btn-block"
              >
                Log Out
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="btn btn-secondary btn-block"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="btn btn-primary btn-block"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}

      <style>{`
        @media (min-width: 820px) {
          .desktop-nav { display: flex !important; }
          .desktop-auth { display: flex !important; }
          .mobile-toggle { display: none !important; }
        }
      `}</style>
    </header>
  );
};
