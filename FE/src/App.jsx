import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';

// Public & Auth Pages
import { HomePage } from './pages/public/HomePage';
import { DoctorsPage } from './pages/public/DoctorsPage';
import { DoctorDetailsPage } from './pages/public/DoctorDetailsPage';
import { MyAppointmentsPage } from './pages/public/MyAppointmentsPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';

// Role Dashboards
import { PatientDashboardPage } from './pages/dashboards/PatientDashboardPage';
import { DoctorDashboardPage } from './pages/dashboards/DoctorDashboardPage';
import { AdminDashboardPage } from './pages/dashboards/AdminDashboardPage';

export const App = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            <Navbar />
            <main style={{ flex: 1 }}>
              <Routes>
                {/* Core App Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/doctors" element={<DoctorsPage />} />
                <Route path="/doctors/:id" element={<DoctorDetailsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/my-appointments" element={<MyAppointmentsPage />} />

                {/* Role-Based Dashboard Routes */}
                <Route path="/patient-dashboard" element={<PatientDashboardPage />} />
                <Route path="/doctor-dashboard" element={<DoctorDashboardPage />} />
                <Route path="/admin-dashboard" element={<AdminDashboardPage />} />

                {/* 404 Catch-All */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
