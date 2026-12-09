import React, { useState, useEffect } from 'react';
import { CalendarClock, X, Clock, CheckCircle } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export const RescheduleModal = ({ isOpen, onClose, appointment, onRescheduled }) => {
  const { showToast } = useToast();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const doctorObj = appointment?.doctorId || {};
  const doctorId = typeof doctorObj === 'string' ? doctorObj : doctorObj._id;

  useEffect(() => {
    if (isOpen && appointment) {
      const initialDate =
        appointment.appointmentDate && appointment.appointmentDate >= todayStr
          ? appointment.appointmentDate
          : todayStr;
      setSelectedDate(initialDate);
      setSelectedTime('');
    }
  }, [isOpen, appointment]);

  useEffect(() => {
    if (!isOpen || !doctorId || !selectedDate) return;
    let active = true;

    const loadSlots = async () => {
      setLoadingSlots(true);
      setSelectedTime('');
      try {
        const data = await apiFetch(`/doctors/${doctorId}/availability?date=${selectedDate}`);
        if (active) setSlots(data.slots || []);
      } catch {
        if (active) setSlots([]);
      } finally {
        if (active) setLoadingSlots(false);
      }
    };

    loadSlots();
    return () => {
      active = false;
    };
  }, [isOpen, doctorId, selectedDate]);

  if (!isOpen || !appointment) return null;

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!selectedDate || !selectedTime) {
      showToast('Please select a new available date and time slot.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch(`/appointments/${appointment._id}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify({
          appointmentDate: selectedDate,
          startTime: selectedTime,
        }),
      });
      showToast(res.message || 'Appointment rescheduled cleanly!', 'success');
      if (onRescheduled) onRescheduled(res.appointment);
      onClose();
    } catch (err) {
      showToast(err.message || 'Could not reschedule appointment.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CalendarClock size={20} color="var(--primary)" />
            <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--navy-dark)' }}>
              Reschedule Consultation
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="modal-body">
          <div style={{
            background: '#f8fafc',
            border: '1px solid var(--border-light)',
            borderRadius: '10px',
            padding: '0.85rem 1rem',
            marginBottom: '1.1rem',
            fontSize: '0.84rem',
          }}>
            <div style={{ fontWeight: 700, color: 'var(--navy-dark)' }}>
              {doctorObj.name || 'Doctor Consultation'}
            </div>
            <div style={{ color: 'var(--navy-muted)', marginTop: '2px' }}>
              Current slot: <strong>{appointment.appointmentDate} at {appointment.startTime}</strong> •{' '}
              <span style={{ color: '#059669', fontWeight: 700 }}>
                Payment ({appointment.paymentStatus === 'paid' ? 'Paid' : 'Pay at Clinic'}) transfers free
              </span>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ fontSize: '0.84rem' }}>Choose New Date</label>
            <input
              type="date"
              min={todayStr}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="form-control"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ fontSize: '0.84rem' }}>Select Available Time Slot</label>
            {loadingSlots ? (
              <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.84rem', color: 'var(--navy-muted)' }}>
                Checking live doctor availability...
              </div>
            ) : slots.length === 0 ? (
              <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.84rem', color: 'var(--navy-muted)' }}>
                No slots found for this date.
              </div>
            ) : (
              <div className="slots-grid">
                {slots.map((slot) => {
                  const isCurrent =
                    selectedDate === appointment.appointmentDate && slot.time === appointment.startTime;
                  const unavailable = slot.status === 'booked' || slot.status === 'locked' || slot.status === 'held' || isCurrent;
                  const isSelected = selectedTime === slot.time;

                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={unavailable}
                      onClick={() => setSelectedTime(slot.time)}
                      className={`slot-pill ${
                        isSelected
                          ? 'slot-selected'
                          : unavailable
                            ? 'slot-booked'
                            : 'slot-available'
                      }`}
                      title={isCurrent ? 'Current Slot' : slot.status}
                    >
                      {slot.time}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {selectedTime && (
            <div style={{
              background: '#f0fdfa',
              border: '1px solid #99f6e4',
              borderRadius: '8px',
              padding: '0.65rem 0.9rem',
              marginBottom: '1rem',
              fontSize: '0.82rem',
              color: '#0f766e',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}>
              <Clock size={15} />
              <span>
                Moving visit to <strong>{selectedDate} at {selectedTime}</strong>
              </span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting || !selectedTime} className="btn btn-primary">
              <CheckCircle size={16} />
              <span>{submitting ? 'Updating Slot...' : 'Confirm Reschedule'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
