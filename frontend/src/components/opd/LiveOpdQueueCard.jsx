import React, { useState, useEffect } from 'react';
import { Activity, RefreshCw, Clock, Building2 } from 'lucide-react';
import { apiFetch } from '../../services/api';

export const LiveOpdQueueCard = ({ refreshTrigger = 0 }) => {
  const [queues, setQueues] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadQueues = async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const data = await apiFetch('/opd/my-queues');
      setQueues(data.queues || []);
    } catch {
      // Fail silently on poll
    } finally {
      if (showSpinner) setRefreshing(false);
    }
  };

  useEffect(() => {
    loadQueues(false);
    const timer = setInterval(() => loadQueues(false), 10000);
    return () => clearInterval(timer);
  }, [refreshTrigger]);

  if (queues.length === 0) return null;

  return (
    <div style={{ marginBottom: '2rem' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '0.75rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: 'var(--navy-dark)' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981', animation: 'pulse 1.5s infinite' }} />
          <span>Live In-Clinic OPD Queue Tracker</span>
        </div>
        <button
          type="button"
          onClick={() => loadQueues(true)}
          className="btn btn-secondary btn-sm"
          style={{ fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
        >
          <RefreshCw size={13} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1rem' }}>
        {queues.map((q) => {
          const yourLabel = `#${String(q.yourToken).padStart(2, '0')}`;
          const servingLabel = q.currentToken > 0 ? `#${String(q.currentToken).padStart(2, '0')}` : 'Starting Soon';
          return (
            <div
              key={q.appointmentId}
              className="card"
              style={{
                border: q.isYourTurn ? '2px solid #10b981' : '1px solid #99f6e4',
                background: q.isYourTurn
                  ? 'linear-gradient(135deg, #ecfdf5 0%, #ffffff 100%)'
                  : 'linear-gradient(135deg, #f0fdfa 0%, #ffffff 100%)',
                padding: '1.15rem 1.3rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--navy-dark)', fontSize: '0.98rem' }}>
                    {q.doctorName}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--navy-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Building2 size={12} />
                    <span>{q.clinicName} • {q.appointmentDate} ({q.startTime})</span>
                  </div>
                </div>
                <span style={{
                  background: q.isYourTurn ? '#059669' : '#0f172a',
                  color: '#ffffff',
                  fontFamily: 'monospace',
                  fontWeight: 800,
                  fontSize: '0.86rem',
                  padding: '0.28rem 0.65rem',
                  borderRadius: '8px',
                }}>
                  Token {yourLabel}
                </span>
              </div>

              {q.isYourTurn ? (
                <div style={{
                  marginTop: '0.85rem',
                  background: '#059669',
                  color: '#ffffff',
                  padding: '0.55rem 0.85rem',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}>
                  <Activity size={16} />
                  <span>It&apos;s Your Turn! Please proceed to the OPD consultation cabin.</span>
                </div>
              ) : (
                <div style={{
                  marginTop: '0.85rem',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '0.5rem',
                  textAlign: 'center',
                }}>
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.45rem' }}>
                    <div style={{ fontSize: '0.68rem', color: 'var(--navy-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Now Serving
                    </div>
                    <div style={{ fontWeight: 800, color: '#0d9488', fontSize: '0.95rem' }}>{servingLabel}</div>
                  </div>
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.45rem' }}>
                    <div style={{ fontSize: '0.68rem', color: 'var(--navy-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Ahead
                    </div>
                    <div style={{ fontWeight: 800, color: 'var(--navy-dark)', fontSize: '0.95rem' }}>
                      {q.patientsAhead} {q.patientsAhead === 1 ? 'patient' : 'patients'}
                    </div>
                  </div>
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.45rem' }}>
                    <div style={{ fontSize: '0.68rem', color: 'var(--navy-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Est. Wait
                    </div>
                    <div style={{ fontWeight: 800, color: '#d97706', fontSize: '0.95rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      <Clock size={12} />
                      <span>{q.estimatedWaitMinutes > 0 ? `~${q.estimatedWaitMinutes}m` : 'Next'}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
