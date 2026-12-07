import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Bot, Sparkles, ArrowRight, X, Star, AlertTriangle, ShieldCheck } from 'lucide-react';

const COMMON_CHIPS = [
  'Severe Chest Pain & Shortness of Breath',
  'Persistent Migraine & Visual Auras',
  'Skin Rash, Redness & Itching',
  'Chronic Knee Joint Pain & Stiffness',
  'High Fever, Sore Throat & Dry Cough',
  'Childhood Fever & Stomach Cramps',
  'Sudden Toothache & Swollen Gums',
];

const DURATION_OPTIONS = [
  { id: 'less_than_24h', label: 'Today (< 24 hrs)' },
  { id: '1-3 days', label: '1–3 Days' },
  { id: '4-7 days', label: '4–7 Days' },
  { id: 'more_than_week', label: '> 1 Week' },
];

const RED_FLAG_OPTIONS = [
  { id: 'chest tightness', label: 'Chest Pain / Pressure' },
  { id: 'shortness of breath', label: 'Breathing Trouble' },
  { id: 'high fever', label: 'High Fever (> 102°F)' },
  { id: 'fainting', label: 'Fainting / Severe Dizziness' },
];

export const SymptomCheckerModal = ({ isOpen, onClose }) => {
  const [symptomText, setSymptomText] = useState('');
  const [duration, setDuration] = useState('1-3 days');
  const [severity, setSeverity] = useState(5);
  const [redFlags, setRedFlags] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recommendation, setRecommendation] = useState(null);
  const [suggestedDoctors, setSuggestedDoctors] = useState([]);
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (!isOpen) return null;

  const toggleRedFlag = (flagId) => {
    setRedFlags((prev) =>
      prev.includes(flagId) ? prev.filter((f) => f !== flagId) : [...prev, flagId]
    );
  };

  const handleAnalyze = async (textToAnalyze = symptomText) => {
    const query = textToAnalyze.trim();
    if (!query) {
      showToast('Please describe your symptoms to analyze.', 'warning');
      return;
    }

    setLoading(true);
    setRecommendation(null);
    setSuggestedDoctors([]);

    try {
      const data = await apiFetch('/symptoms/check', {
        method: 'POST',
        body: JSON.stringify({
          text: query,
          duration,
          severity,
          redFlags,
        }),
      });
      setRecommendation(data.recommendation);
      setSuggestedDoctors(data.suggestedDoctors || []);
    } catch (err) {
      showToast(err.message || 'Failed to analyze symptoms. Try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChipClick = (chip) => {
    setSymptomText(chip);
    handleAnalyze(chip);
  };

  const getUrgencyColor = (urgency) => {
    if (urgency === 'high') return '#ef4444';
    if (urgency === 'medium') return '#f59e0b';
    return '#10b981';
  };

  const buildBookingReason = () => {
    const summaryParts = [symptomText.trim()];
    if (duration) summaryParts.push(`Duration: ${duration}`);
    summaryParts.push(`Severity: ${severity}/10`);
    if (redFlags.length > 0) summaryParts.push(`Flags: ${redFlags.join(', ')}`);
    return summaryParts.filter(Boolean).join(' | ');
  };

  const buildBookingQueryParams = () => {
    const params = new URLSearchParams();
    params.set('reason', buildBookingReason());
    if (recommendation?.urgency) params.set('urgency', recommendation.urgency);
    if (recommendation?.urgency === 'high') params.set('mode', 'In-Clinic Visit');
    return params.toString();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '680px' }}>
        {/* Header */}
        <div className="modal-header" style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          color: '#ffffff',
          borderTopLeftRadius: 'var(--radius-xl)',
          borderTopRightRadius: 'var(--radius-xl)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'rgba(13, 148, 136, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#5eead4',
            }}>
              <Bot size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#ffffff' }}>AI Symptom Triage & Specialist Match</h3>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Multi-factor clinical triage with instant pre-filled booking</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              color: '#cbd5e1',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body" style={{ maxHeight: '78vh', overflowY: 'auto' }}>
          <p style={{ fontSize: '0.88rem', color: 'var(--navy-muted)', marginBottom: '0.85rem' }}>
            Describe what you are experiencing (supports plain English or Hinglish terms like <em>&quot;bukhar&quot;</em>, <em>&quot;sar dard&quot;</em>) or choose a preset:
          </p>

          {/* Quick chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
            {COMMON_CHIPS.map((chip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleChipClick(chip)}
                style={{
                  background: '#f1f5f9',
                  border: '1px solid #e2e8f0',
                  borderRadius: '9999px',
                  padding: '0.28rem 0.72rem',
                  fontSize: '0.76rem',
                  color: 'var(--navy-slate)',
                  cursor: 'pointer',
                  fontWeight: 500,
                }}
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <div style={{ marginBottom: '1rem' }}>
            <textarea
              className="form-control"
              rows={2}
              placeholder="E.g., Experiencing throbbing headache on the left side with nausea and light sensitivity..."
              value={symptomText}
              onChange={(e) => setSymptomText(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* Step 2: Duration & Severity */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1rem',
            background: '#f8fafc',
            border: '1px solid var(--border-light)',
            borderRadius: '12px',
            padding: '0.9rem',
            marginBottom: '0.9rem',
          }}>
            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--navy-muted)', textTransform: 'uppercase', marginBottom: '0.45rem' }}>
                Symptom Duration
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDuration(opt.id)}
                    style={{
                      padding: '0.3rem 0.6rem',
                      borderRadius: '8px',
                      border: duration === opt.id ? '1px solid var(--primary)' : '1px solid #cbd5e1',
                      background: duration === opt.id ? '#ccfbf1' : '#ffffff',
                      color: duration === opt.id ? '#0f766e' : 'var(--navy-slate)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, color: 'var(--navy-muted)', textTransform: 'uppercase', marginBottom: '0.45rem' }}>
                <span>Severity Level</span>
                <span style={{ color: severity >= 8 ? '#dc2626' : severity >= 5 ? '#d97706' : '#0d9488' }}>
                  {severity}/10 {severity >= 8 ? '(Severe)' : severity >= 5 ? '(Moderate)' : '(Mild)'}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={severity}
                onChange={(e) => setSeverity(Number(e.target.value))}
                style={{ width: '100%', accentColor: severity >= 8 ? '#dc2626' : '#0d9488' }}
              />
            </div>
          </div>

          {/* Red-Flag Checklist */}
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--navy-muted)', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
              Any Warning Indicators? (Optional)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {RED_FLAG_OPTIONS.map((flag) => {
                const active = redFlags.includes(flag.id);
                return (
                  <button
                    key={flag.id}
                    type="button"
                    onClick={() => toggleRedFlag(flag.id)}
                    style={{
                      padding: '0.32rem 0.7rem',
                      borderRadius: '8px',
                      border: active ? '1px solid #ef4444' : '1px solid #e2e8f0',
                      background: active ? '#fef2f2' : '#ffffff',
                      color: active ? '#b91c1c' : 'var(--navy-slate)',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {active ? '✓ ' : '+ '}{flag.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => handleAnalyze()}
            disabled={loading}
          >
            {loading ? (
              <span>Analyzing Clinical Indicators...</span>
            ) : (
              <>
                <Sparkles size={18} />
                <span>Analyze Clinical Triage</span>
              </>
            )}
          </button>

          {/* Results card */}
          {recommendation && (
            <div style={{
              marginTop: '1.35rem',
              background: '#f8fafc',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              padding: '1.2rem',
            }}>
              {recommendation.emergencyAlert && (
                <div style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#991b1b',
                  borderRadius: '10px',
                  padding: '0.75rem 0.95rem',
                  marginBottom: '0.9rem',
                  display: 'flex',
                  gap: '0.6rem',
                  alignItems: 'flex-start',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}>
                  <AlertTriangle size={18} color="#dc2626" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>{recommendation.emergencyMessage}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy-muted)', textTransform: 'uppercase' }}>
                    Clinical Match Result
                  </span>
                  {recommendation.confidence && (
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#e0f2fe', color: '#0369a1', padding: '2px 7px', borderRadius: '9999px' }}>
                      {recommendation.confidence}% Match
                    </span>
                  )}
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '4px',
                  background: `${getUrgencyColor(recommendation.urgency)}20`,
                  color: getUrgencyColor(recommendation.urgency),
                }}>
                  Urgency: {recommendation.urgency || 'Normal'}
                </span>
              </div>

              <h4 style={{ fontSize: '1.18rem', color: 'var(--navy-dark)', marginBottom: '0.4rem' }}>
                Recommended Specialist: <span style={{ color: 'var(--primary)' }}>{recommendation.specialty}</span>
              </h4>

              <p style={{ fontSize: '0.86rem', color: 'var(--navy-slate)', lineHeight: 1.5, marginBottom: '0.85rem' }}>
                {recommendation.description || recommendation.advice}
              </p>

              {Array.isArray(recommendation.preCareAdvice) && recommendation.preCareAdvice.length > 0 && (
                <div style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '0.7rem 0.9rem',
                  marginBottom: '0.95rem',
                }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0f766e', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '0.35rem' }}>
                    <ShieldCheck size={14} />
                    <span>Pre-Consultation Care Guidance</span>
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.8rem', color: 'var(--navy-slate)' }}>
                    {recommendation.preCareAdvice.map((tip, i) => (
                      <li key={i} style={{ marginBottom: '2px' }}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              {suggestedDoctors.length > 0 && (
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--navy-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                    Book Top Matching Doctors (Pre-fills Your Triage Summary)
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {suggestedDoctors.map((doc) => (
                      <div
                        key={doc._id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: '#ffffff',
                          padding: '0.6rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid var(--border-light)',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--navy-dark)' }}>{doc.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--navy-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>{doc.clinicName}</span>
                            <span>•</span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', color: '#d97706', fontWeight: 700 }}>
                              <Star size={12} fill="#f59e0b" color="#f59e0b" /> {doc.rating?.toFixed(1) || '4.9'}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            const qs = buildBookingQueryParams();
                            onClose();
                            navigate(`/doctors/${doc._id}?${qs}`);
                          }}
                        >
                          Book ₹{doc.consultationFee || 500}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onClose();
                  navigate(`/doctors?specialty=${encodeURIComponent(recommendation.specialty)}`);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <span>Find All {recommendation.specialty} Doctors</span>
                <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
