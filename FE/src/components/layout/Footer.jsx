import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, PhoneCall, Mail, MapPin, ShieldCheck, Heart } from 'lucide-react';

export const Footer = () => {
  return (
    <footer style={{
      backgroundColor: '#0f172a',
      color: '#94a3b8',
      paddingTop: '4rem',
      paddingBottom: '2rem',
      borderTop: '1px solid #1e293b',
      marginTop: 'auto',
    }}>
      <div className="container">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '2.5rem',
          marginBottom: '3rem',
        }}>
          {/* Brand Info */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1rem' }}>
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
              }}>
                <Activity size={22} />
              </div>
              <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ffffff' }}>
                Doctor<span style={{ color: '#0d9488' }}>P</span>
              </span>
            </div>
            <p style={{ fontSize: '0.88rem', lineHeight: '1.6', color: '#94a3b8', marginBottom: '1.25rem' }}>
              India's premier digital healthcare appointment booking platform. Connecting patients with verified medical practitioners, real-time clinical slots, and telemedicine consultations.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', fontSize: '0.82rem', fontWeight: 600 }}>
              <ShieldCheck size={16} />
              <span>100% Medical Council Verified Doctors</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 style={{ color: '#ffffff', fontSize: '1.05rem', marginBottom: '1.25rem' }}>Quick Links</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.88rem' }}>
              <li><Link to="/doctors" style={{ color: '#cbd5e1' }}>Find Specialists</Link></li>
              <li><Link to="/my-appointments" style={{ color: '#cbd5e1' }}>Track My Appointment</Link></li>
              <li><Link to="/login" style={{ color: '#cbd5e1' }}>1-Click Demo Logins</Link></li>
              <li><Link to="/register" style={{ color: '#cbd5e1' }}>Join as Doctor / Patient</Link></li>
            </ul>
          </div>

          {/* Top Specialties */}
          <div>
            <h4 style={{ color: '#ffffff', fontSize: '1.05rem', marginBottom: '1.25rem' }}>Specialties</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.88rem' }}>
              <li><Link to="/doctors?specialty=Cardiology" style={{ color: '#cbd5e1' }}>Cardiology & Heart</Link></li>
              <li><Link to="/doctors?specialty=Dermatology" style={{ color: '#cbd5e1' }}>Dermatology & Skin</Link></li>
              <li><Link to="/doctors?specialty=Pediatrics" style={{ color: '#cbd5e1' }}>Pediatrics & Child Care</Link></li>
              <li><Link to="/doctors?specialty=Neurology" style={{ color: '#cbd5e1' }}>Neurology & Brain</Link></li>
              <li><Link to="/doctors?specialty=Orthopedics" style={{ color: '#cbd5e1' }}>Orthopedics & Joint Care</Link></li>
            </ul>
          </div>

          {/* Emergency & Support */}
          <div>
            <h4 style={{ color: '#ffffff', fontSize: '1.05rem', marginBottom: '1.25rem' }}>Emergency Helpline</h4>
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              borderRadius: '12px',
              padding: '1rem',
              marginBottom: '1rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#f87171', fontWeight: 700, fontSize: '0.85rem' }}>
                <PhoneCall size={16} />
                <span>24x7 Ambulance & SOS</span>
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#ffffff', marginTop: '4px' }}>
                108 / 1800-200-CARE
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#94a3b8' }}>
              <Mail size={14} />
              <span>support@doctorp.com</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#94a3b8', marginTop: '6px' }}>
              <MapPin size={14} />
              <span>Medical Enclave, Healthcare Blvd, New Delhi</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div style={{
          borderTop: '1px solid #1e293b',
          paddingTop: '1.5rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.82rem',
          gap: '1rem',
        }}>
          <div>
            © {new Date().getFullYear()} DoctorP Healthcare Platform. All rights reserved.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>Built with</span>
            <Heart size={14} color="#ef4444" fill="#ef4444" />
            <span>using React, Express & MongoDB</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
