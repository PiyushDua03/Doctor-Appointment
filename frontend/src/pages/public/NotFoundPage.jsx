import React from 'react';
import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';

export const NotFoundPage = () => {
  return (
    <div style={{
      minHeight: '75vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: '3rem 1.5rem',
    }}>
      <div style={{ maxWidth: '480px' }}>
        <div style={{ fontSize: '5rem', fontWeight: 900, color: 'var(--primary)', lineHeight: 1, marginBottom: '1rem' }}>
          404
        </div>
        <h2 style={{ fontSize: '1.8rem', color: 'var(--navy-dark)', marginBottom: '0.5rem' }}>
          Page Not Found
        </h2>
        <p style={{ color: 'var(--navy-muted)', fontSize: '0.95rem', marginBottom: '2rem' }}>
          The healthcare page or record you are looking for does not exist or has been relocated.
        </p>
        <Link to="/" className="btn btn-primary" style={{ fontWeight: 700 }}>
          <Home size={16} />
          <span>Return to Homepage</span>
        </Link>
      </div>
    </div>
  );
};
