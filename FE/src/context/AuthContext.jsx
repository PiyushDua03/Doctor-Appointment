import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('doctorp_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('doctorp_token') || null);

  const [doctorProfile, setDoctorProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('doctorp_doctor_profile');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(true);

  // Sync session on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('doctorp_token');
    const savedUser = localStorage.getItem('doctorp_user');
    const savedDoc = localStorage.getItem('doctorp_doctor_profile');

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
        if (savedDoc) setDoctorProfile(JSON.parse(savedDoc));
      } catch (e) {
        console.error('Failed to parse cached session:', e);
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    localStorage.setItem('doctorp_token', data.token);
    localStorage.setItem('doctorp_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);

    if (data.doctorProfile) {
      localStorage.setItem('doctorp_doctor_profile', JSON.stringify(data.doctorProfile));
      setDoctorProfile(data.doctorProfile);
    } else {
      localStorage.removeItem('doctorp_doctor_profile');
      setDoctorProfile(null);
    }

    return data;
  };

  const register = async (payload) => {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    localStorage.setItem('doctorp_token', data.token);
    localStorage.setItem('doctorp_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);

    if (data.doctorProfile) {
      localStorage.setItem('doctorp_doctor_profile', JSON.stringify(data.doctorProfile));
      setDoctorProfile(data.doctorProfile);
    } else {
      localStorage.removeItem('doctorp_doctor_profile');
      setDoctorProfile(null);
    }

    return data;
  };

  const logout = () => {
    localStorage.removeItem('doctorp_token');
    localStorage.removeItem('doctorp_user');
    localStorage.removeItem('doctorp_doctor_profile');
    setToken(null);
    setUser(null);
    setDoctorProfile(null);
  };

  const updateDoctorProfile = (updatedProfile) => {
    setDoctorProfile(updatedProfile);
    localStorage.setItem('doctorp_doctor_profile', JSON.stringify(updatedProfile));
  };

  const hasRole = (role) => {
    return Boolean(user && user.role === role);
  };

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin-dashboard';
    if (user.role === 'doctor') return '/doctor-dashboard';
    return '/patient-dashboard';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        doctorProfile,
        loading,
        isLoggedIn: Boolean(token && user),
        login,
        register,
        logout,
        hasRole,
        getDashboardPath,
        updateDoctorProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
