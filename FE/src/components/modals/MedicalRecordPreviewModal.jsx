import React from 'react';
import { X, ExternalLink, FileText, Building2 } from 'lucide-react';
import { API_BASE_URL } from '../../services/api';

export function buildRecordFileUrl(record) {
  if (!record) return '';
  const token = typeof window !== 'undefined' ? localStorage.getItem('doctorp_token') || '' : '';
  const raw = record.fileUrl || '';

  if (raw.startsWith('/api/patients/records/')) {
    const cleanBase = API_BASE_URL.replace(/\/api\/?$/, '');
    return `${cleanBase}${raw}?token=${encodeURIComponent(token)}`;
  }
  return raw;
}

export function isPdfRecord(record) {
  if (!record) return false;
  const mime = (record.mimeType || '').toLowerCase();
  const name = (record.originalFileName || record.fileUrl || '').toLowerCase();
  return mime === 'application/pdf' || name.endsWith('.pdf');
}

export const MedicalRecordPreviewModal = ({ isOpen, onClose, record }) => {
  if (!isOpen || !record) return null;

  const viewUrl = buildRecordFileUrl(record);
  const isPdf = isPdfRecord(record);

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 100001 }}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '820px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <FileText size={20} color="var(--primary)" />
            <div style={{ minWidth: 0 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--navy-dark)' }}>{record.title}</h3>
              <div style={{ fontSize: '0.76rem', color: 'var(--navy-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>{record.recordType || 'Lab Report'}</span>
                <span>•</span>
                <Building2 size={12} />
                <span>{record.doctorOrLab || 'Diagnostics'}</span>
                <span>•</span>
                <span>{record.recordDate}</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {viewUrl && (
              <a
                href={viewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <ExternalLink size={14} />
                <span>Open Tab</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {record.summary && (
            <div style={{
              background: '#f8fafc',
              border: '1px solid var(--border-light)',
              borderRadius: '10px',
              padding: '0.75rem 1rem',
              marginBottom: '1rem',
              fontSize: '0.86rem',
              color: 'var(--navy-slate)',
            }}>
              <strong>Clinical Notes:</strong> {record.summary}
            </div>
          )}

          {viewUrl ? (
            isPdf ? (
              <iframe
                title={record.title}
                src={viewUrl}
                style={{
                  width: '100%',
                  height: '520px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  background: '#f8fafc',
                }}
              />
            ) : (
              <div style={{
                background: '#0f172a',
                borderRadius: '10px',
                padding: '0.75rem',
                display: 'flex',
                justifyContent: 'center',
                maxHeight: '540px',
                overflow: 'auto',
              }}>
                <img
                  src={viewUrl}
                  alt={record.title}
                  style={{ maxWidth: '100%', maxHeight: '500px', objectFit: 'contain', borderRadius: '6px' }}
                />
              </div>
            )
          ) : (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--navy-muted)' }}>
              No file preview available for this record.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
