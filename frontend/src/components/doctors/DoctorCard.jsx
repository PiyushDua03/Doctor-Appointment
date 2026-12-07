import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Award, CheckCircle, Building2, Video } from 'lucide-react';

const FALLBACK_DOCTOR_IMG =
  'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&crop=faces,top&w=500&h=400&q=80';

function getInitials(name = 'DR') {
  const parts = name.replace(/^Dr\.?\s*/i, '').trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'DR';
}

export const DoctorCard = ({ doctor }) => {
  const [imgError, setImgError] = useState(false);

  const rating = doctor.rating ? doctor.rating.toFixed(1) : '4.9';
  const reviewsCount = doctor.totalReviews || 35;
  const image = doctor.profileImage || doctor.avatar || FALLBACK_DOCTOR_IMG;
  const city = doctor.location?.city || doctor.city || 'New Delhi';
  const clinic = doctor.clinicName || 'City Medical Center';
  const hasVideo = !doctor.consultationModes || doctor.consultationModes.includes('Video Consultation');

  return (
    <div className="doctor-card">
      <div className="doctor-card-img-wrap">
        {imgError ? (
          <div className="doctor-avatar-fallback">
            <span>{getInitials(doctor.name)}</span>
            <span style={{ fontSize: '0.72rem', fontWeight: 600, opacity: 0.85, marginTop: '4px' }}>
              {doctor.specialization}
            </span>
          </div>
        ) : (
          <img
            src={image}
            alt={doctor.name}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        )}

        <div className="doctor-badge-rating">
          <Star size={14} color="#f59e0b" fill="#f59e0b" />
          <span>{rating}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--navy-muted)', fontWeight: 500 }}>
            ({reviewsCount}+)
          </span>
        </div>
      </div>

      <div className="doctor-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', gap: '0.5rem' }}>
          <span className="doctor-specialty-chip">{doctor.specialization}</span>
          <span style={{
            fontSize: '0.72rem',
            color: '#059669',
            fontWeight: 700,
            background: '#d1fae5',
            padding: '0.2rem 0.5rem',
            borderRadius: '9999px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            whiteSpace: 'nowrap',
          }}>
            <CheckCircle size={11} />
            Verified
          </span>
        </div>

        <h3 className="doctor-card-name" title={doctor.name}>{doctor.name}</h3>

        <div className="doctor-clinic-info">
          <Building2 size={14} style={{ flexShrink: 0 }} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {clinic}, {city}
          </span>
        </div>

        <div className="doctor-experience-info">
          <Award size={14} style={{ flexShrink: 0 }} />
          <span>{doctor.experience || 5}+ Years Experience</span>
        </div>

        <div className="doctor-tags-row">
          <span className="doctor-tag-item">🏥 In-Clinic</span>
          {hasVideo && (
            <span className="doctor-tag-item" style={{ background: '#e0f2fe', color: '#0369a1' }}>
              <Video size={11} style={{ display: 'inline', verticalAlign: '-1px', marginRight: '3px' }} />
              Video Consult
            </span>
          )}
        </div>

        <div className="doctor-card-footer">
          <div className="doctor-fee">
            <span>Consultation Fee</span>
            <strong>₹{doctor.consultationFee || 500}</strong>
          </div>
          <Link to={`/doctors/${doctor._id}`} className="btn btn-primary btn-sm">
            Book Visit
          </Link>
        </div>
      </div>
    </div>
  );
};
