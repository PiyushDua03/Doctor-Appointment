import React, { useState } from 'react';
import { apiFetch } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Star, X } from 'lucide-react';

export const ReviewModal = ({ isOpen, onClose, appointment, onReviewSubmitted }) => {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  if (!isOpen || !appointment) return null;

  const doctor = appointment.doctorId || {};

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      showToast('Please provide a brief comment about your consultation.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: doctor._id,
          appointmentId: appointment._id,
          rating,
          review: comment.trim(),
        }),
      });

      showToast('Thank you! Your feedback has been published.', 'success');
      if (onReviewSubmitted) onReviewSubmitted();
      onClose();
    } catch (err) {
      showToast(err.message || 'Failed to submit review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
        <div className="modal-header">
          <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--navy-dark)' }}>Rate Your Consultation</h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <p style={{ fontSize: '0.9rem', color: 'var(--navy-muted)', marginBottom: '1.25rem' }}>
            How was your consultation experience with <strong>{doctor.name}</strong>?
          </p>

          {/* Star selector */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '1.5rem' }}>
            {[1, 2, 3, 4, 5].map((star) => {
              const fill = (hoverRating || rating) >= star;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '4px',
                    transition: 'transform 0.15s ease',
                  }}
                >
                  <Star
                    size={32}
                    color={fill ? '#f59e0b' : '#cbd5e1'}
                    fill={fill ? '#f59e0b' : 'none'}
                  />
                </button>
              );
            })}
          </div>

          <div className="form-group">
            <label className="form-label">Consultation Feedback & Comments</label>
            <textarea
              className="form-control"
              rows={4}
              placeholder="The doctor was very attentive, explained the treatment clearly, and the clinic was clean..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn btn-primary">
              {submitting ? 'Submitting Review...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
