import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { DoctorCard } from '../../components/doctors/DoctorCard';
import { SymptomCheckerModal } from '../../components/modals/SymptomCheckerModal';
import {
  Search,
  Stethoscope,
  Calendar,
  Video,
  ShieldCheck,
  Star,
  Users,
  Building,
  Award,
  Sparkles,
  ArrowRight,
  CheckCircle,
  HelpCircle,
  HeartPulse,
} from 'lucide-react';

const SPECIALTIES = [
  { name: 'Cardiology', icon: '❤️', desc: 'Heart care & coronary specialists' },
  { name: 'Dermatology', icon: '✨', desc: 'Skin, hair, & cosmetic treatments' },
  { name: 'Pediatrics', icon: '👶', desc: 'Newborn, infant & child health' },
  { name: 'Neurology', icon: '🧠', desc: 'Brain, nerves & spinal medicine' },
  { name: 'Orthopedics', icon: '🦴', desc: 'Bones, joints & sports injuries' },
  { name: 'General Medicine', icon: '🩺', desc: 'Primary care & seasonal wellness' },
  { name: 'Dentistry', icon: '🦷', desc: 'Oral hygiene & dental surgery' },
  { name: 'Ophthalmology', icon: '👁️', desc: 'Vision care & ophthalmic surgery' },
];

const FAQS = [
  {
    q: 'How does real-time slot locking work on DoctorP?',
    a: 'When you select an available appointment slot (Green), DoctorP temporarily locks it for 5 minutes (Yellow) while you enter details. This guarantees no other patient can double-book that exact same time slot while you are checking out.',
  },
  {
    q: 'Can I do an online video consultation instead of visiting the clinic?',
    a: 'Yes! When selecting a slot, you can choose between "In-Clinic Visit" and "Video Consultation". Video consultations connect seamlessly within DoctorP via high-definition WebRTC video streaming directly in your browser without downloading extra software.',
  },
  {
    q: 'How do I access my prescription and medical bills after consultation?',
    a: 'Immediately after the consultation is completed by your doctor, your verified digital prescription (Rx) with hospital letterhead and medicine instructions becomes accessible in your Patient Dashboard. You can view, save as PDF, print, or use our AI Explainer.',
  },
  {
    q: 'Are all doctors on DoctorP verified?',
    a: 'Absolutely. Every doctor must submit their medical registration number and clinical credentials, which are verified by our administrative medical council board before their profile is activated for bookings.',
  },
];

export const HomePage = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [featuredDoctors, setFeaturedDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [symptomModalOpen, setSymptomModalOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState(null);

  useEffect(() => {
    loadFeaturedDoctors();
  }, []);

  const loadFeaturedDoctors = async () => {
    try {
      setLoadingDoctors(true);
      const data = await apiFetch('/doctors?limit=4&sortBy=rating');
      setFeaturedDoctors(data.doctors || []);
    } catch (err) {
      console.error('Failed to load featured doctors:', err);
    } finally {
      setLoadingDoctors(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (selectedSpecialty) params.set('specialty', selectedSpecialty);
    if (selectedCity) params.set('city', selectedCity);
    navigate(`/doctors?${params.toString()}`);
  };

  return (
    <div>
      {/* HERO SECTION */}
      <section style={{
        background: 'linear-gradient(135deg, #042f2e 0%, #0f172a 100%)',
        color: '#ffffff',
        padding: '5rem 0 6rem',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Decorative background glow circles */}
        <div style={{
          position: 'absolute',
          top: '-15%',
          right: '-5%',
          width: '550px',
          height: '550px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(13, 148, 136, 0.25) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute',
          bottom: '-20%',
          left: '-5%',
          width: '450px',
          height: '450px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(2, 132, 199, 0.2) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ maxWidth: '820px', margin: '0 auto', textAlign: 'center' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(13, 148, 136, 0.25)',
              border: '1px solid rgba(13, 148, 136, 0.5)',
              padding: '0.4rem 1.1rem',
              borderRadius: '9999px',
              fontSize: '0.85rem',
              fontWeight: 700,
              color: '#5eead4',
              marginBottom: '1.5rem',
            }}>
              <ShieldCheck size={16} />
              <span>Smart Hospital Booking & Telemedicine Platform</span>
            </div>

            <h1 style={{
              fontSize: 'clamp(2.3rem, 5vw, 3.8rem)',
              fontWeight: 800,
              lineHeight: 1.15,
              color: '#ffffff',
              marginBottom: '1.25rem',
              letterSpacing: '-1px',
            }}>
              Connect with Top Doctors.{' '}
              <span style={{
                background: 'linear-gradient(135deg, #2dd4bf 0%, #38bdf8 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}>
                Instant Slot Reservation.
              </span>
            </h1>

            <p style={{
              fontSize: '1.15rem',
              color: '#cbd5e1',
              maxWidth: '680px',
              margin: '0 auto 2.5rem',
              lineHeight: 1.6,
            }}>
              Book in-clinic visits or start HD telehealth video consultations with certified medical specialists across leading hospitals. Prevent double-booking with real-time slot locking.
            </p>

            {/* Hero Search Box */}
            <form onSubmit={handleSearchSubmit} style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '0.65rem',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.35)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr)) auto',
              gap: '0.65rem',
              alignItems: 'center',
            }}>
              <div style={{ position: 'relative' }}>
                <Search size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Doctor, clinic or condition..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 0.75rem 0.75rem 2.4rem',
                    border: '1px solid transparent',
                    borderRadius: '10px',
                    fontSize: '0.92rem',
                    color: '#0f172a',
                    outline: 'none',
                    background: '#f8fafc',
                  }}
                />
              </div>

              <div>
                <select
                  value={selectedSpecialty}
                  onChange={(e) => setSelectedSpecialty(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 0.85rem',
                    border: '1px solid transparent',
                    borderRadius: '10px',
                    fontSize: '0.92rem',
                    color: '#0f172a',
                    outline: 'none',
                    background: '#f8fafc',
                    cursor: 'pointer',
                  }}
                >
                  <option value="">All Clinical Specialties</option>
                  {SPECIALTIES.map((s) => (
                    <option key={s.name} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 0.85rem',
                    border: '1px solid transparent',
                    borderRadius: '10px',
                    fontSize: '0.92rem',
                    color: '#0f172a',
                    outline: 'none',
                    background: '#f8fafc',
                    cursor: 'pointer',
                  }}
                >
                  <option value="">All Metro Cities</option>
                  <option value="New Delhi">New Delhi</option>
                  <option value="Mumbai">Mumbai</option>
                  <option value="Bangalore">Bangalore</option>
                  <option value="Chennai">Chennai</option>
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Kolkata">Kolkata</option>
                  <option value="Pune">Pune</option>
                </select>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ padding: '0.85rem 1.75rem', borderRadius: '10px', fontWeight: 700 }}
              >
                <span>Find Doctors</span>
                <ArrowRight size={16} />
              </button>
            </form>

            {/* AI Symptom Checker Button Pill */}
            <div style={{ marginTop: '2rem' }}>
              <button
                type="button"
                onClick={() => setSymptomModalOpen(true)}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#ffffff',
                  padding: '0.65rem 1.25rem',
                  borderRadius: '9999px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  transition: 'var(--transition)',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'; }}
              >
                <Sparkles size={16} color="#5eead4" />
                <span>Not sure which specialist to consult? Try our <strong>AI Symptom Checker</strong></span>
                <ArrowRight size={14} color="#5eead4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* STATS HIGHLIGHTS BANNER */}
      <section style={{
        marginTop: '-2rem',
        position: 'relative',
        zIndex: 5,
      }}>
        <div className="container">
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            padding: '1.75rem 2rem',
            boxShadow: 'var(--shadow-xl)',
            border: '1px solid var(--border-light)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.5rem',
            alignItems: 'center',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#ccfbf1', color: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Stethoscope size={26} />
              </div>
              <div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>250+</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--navy-muted)' }}>Verified Clinicians</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={26} />
              </div>
              <div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>15,000+</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--navy-muted)' }}>Happy Patients Served</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Star size={26} />
              </div>
              <div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>4.9 / 5.0</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--navy-muted)' }}>Average Patient Rating</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Video size={26} />
              </div>
              <div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-dark)' }}>24 / 7</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--navy-muted)' }}>Telehealth Available</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SPECIALTIES GRID */}
      <section style={{ padding: '5rem 0 3rem' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '650px', margin: '0 auto 3rem' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Hospital Departments
            </span>
            <h2 style={{ fontSize: '2.2rem', marginTop: '0.4rem', color: 'var(--navy-dark)' }}>
              Explore Care by Clinical Specialty
            </h2>
            <p style={{ marginTop: '0.5rem', color: 'var(--navy-muted)' }}>
              Choose from verified medical practitioners across all primary health disciplines.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1.25rem',
          }}>
            {SPECIALTIES.map((spec) => (
              <Link
                key={spec.name}
                to={`/doctors?specialty=${encodeURIComponent(spec.name)}`}
                style={{
                  background: '#ffffff',
                  border: '1px solid var(--border-light)',
                  borderRadius: '16px',
                  padding: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  transition: 'var(--transition)',
                  boxShadow: 'var(--shadow-sm)',
                  textDecoration: 'none',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
                  e.currentTarget.style.borderColor = 'var(--primary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.borderColor = 'var(--border-light)';
                }}
              >
                <div style={{
                  fontSize: '2rem',
                  background: '#f8fafc',
                  width: '54px',
                  height: '54px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}>
                  {spec.icon}
                </div>
                <h3 style={{ fontSize: '1.15rem', color: 'var(--navy-dark)', marginBottom: '0.25rem' }}>
                  {spec.name}
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--navy-muted)', margin: 0 }}>
                  {spec.desc}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{ padding: '4rem 0', background: '#f1f5f9' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '650px', margin: '0 auto 3rem' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Seamless Experience
            </span>
            <h2 style={{ fontSize: '2.2rem', marginTop: '0.4rem', color: 'var(--navy-dark)' }}>
              How DoctorP Works in 3 Simple Steps
            </h2>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '2rem',
          }}>
            {[
              {
                step: '01',
                title: 'Find Your Doctor',
                desc: 'Filter by specialty, patient rating, experience, or use our AI symptom checker to locate the right hospital specialist.',
                icon: <Search size={28} color="#0d9488" />,
              },
              {
                step: '02',
                title: 'Lock Live Time Slot',
                desc: 'Choose an available green slot. DoctorP temporarily holds it to prevent double-booking conflicts with other patients.',
                icon: <Calendar size={28} color="#0d9488" />,
              },
              {
                step: '03',
                title: 'Consult & Receive Rx',
                desc: 'Visit in-person or connect via browser telehealth video call. Get your verified digital prescription immediately.',
                icon: <HeartPulse size={28} color="#0d9488" />,
              },
            ].map((s) => (
              <div
                key={s.step}
                style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  padding: '2rem',
                  border: '1px solid var(--border-light)',
                  position: 'relative',
                }}
              >
                <div style={{
                  position: 'absolute',
                  top: '1.5rem',
                  right: '1.5rem',
                  fontSize: '2.5rem',
                  fontWeight: 900,
                  color: '#e2e8f0',
                  lineHeight: 1,
                  fontFamily: 'var(--font-heading)',
                }}>
                  {s.step}
                </div>
                <div style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '12px',
                  background: '#ccfbf1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.25rem',
                }}>
                  {s.icon}
                </div>
                <h3 style={{ fontSize: '1.25rem', color: 'var(--navy-dark)', marginBottom: '0.5rem' }}>
                  {s.title}
                </h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--navy-muted)', lineHeight: 1.6, margin: 0 }}>
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED DOCTORS */}
      <section style={{ padding: '5rem 0' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                Top Rated Clinicians
              </span>
              <h2 style={{ fontSize: '2.2rem', marginTop: '0.4rem', color: 'var(--navy-dark)' }}>
                Featured Hospital Doctors
              </h2>
            </div>
            <Link to="/doctors" className="btn btn-outline" style={{ fontWeight: 700 }}>
              <span>View All Doctors</span>
              <ArrowRight size={16} />
            </Link>
          </div>

          {loadingDoctors ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <div style={{ display: 'inline-block', width: '36px', height: '36px', border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <p style={{ marginTop: '0.75rem', color: 'var(--navy-muted)' }}>Loading top hospital clinicians...</p>
            </div>
          ) : featuredDoctors.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--navy-muted)' }}>No doctors currently available.</p>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
              gap: '1.5rem',
            }}>
              {featuredDoctors.map((doc) => (
                <DoctorCard key={doc._id} doctor={doc} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FAQS SECTION */}
      <section style={{ padding: '4rem 0 5rem', background: '#f8fafc' }}>
        <div className="container" style={{ maxWidth: '800px' }}>
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Common Questions
            </span>
            <h2 style={{ fontSize: '2.1rem', marginTop: '0.4rem', color: 'var(--navy-dark)' }}>
              Frequently Asked Questions
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {FAQS.map((faq, index) => {
              const isOpen = activeFaq === index;
              return (
                <div
                  key={index}
                  style={{
                    background: '#ffffff',
                    border: '1px solid var(--border-light)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setActiveFaq(isOpen ? null : index)}
                    style={{
                      width: '100%',
                      padding: '1.25rem 1.5rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: '1.05rem',
                      fontWeight: 700,
                      color: 'var(--navy-dark)',
                    }}
                  >
                    <span>{faq.q}</span>
                    <span style={{ fontSize: '1.25rem', color: 'var(--primary)' }}>
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 1.5rem 1.25rem', color: 'var(--navy-slate)', fontSize: '0.92rem', lineHeight: 1.6 }}>
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Symptom Checker Modal */}
      <SymptomCheckerModal
        isOpen={symptomModalOpen}
        onClose={() => setSymptomModalOpen(false)}
      />
    </div>
  );
};
