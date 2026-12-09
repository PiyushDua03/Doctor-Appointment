import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Calendar, Activity, FileText, CreditCard, Video } from 'lucide-react';
import { apiFetch } from '../../services/api';

function formatRelativeTime(iso) {
  if (!iso) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

const TYPE_META = {
  appointment: { icon: Calendar, color: '#0284c7', bg: '#e0f2fe' },
  opd: { icon: Activity, color: '#0d9488', bg: '#ccfbf1' },
  prescription: { icon: FileText, color: '#059669', bg: '#d1fae5' },
  payment: { icon: CreditCard, color: '#7c3aed', bg: '#ede9fe' },
  telehealth: { icon: Video, color: '#2563eb', bg: '#dbeafe' },
  system: { icon: Bell, color: '#d97706', bg: '#fef3c7' },
};

export const NotificationBell = ({ isDark = false }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  const loadNotifications = async (silent = true) => {
    if (!silent) setLoading(true);
    try {
      const data = await apiFetch('/notifications?limit=25');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Fail silently on background polling
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications(false);
    const timer = setInterval(() => loadNotifications(true), 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) loadNotifications(true);
  };

  const handleMarkAllRead = async () => {
    try {
      await apiFetch('/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  const handleClickItem = async (item) => {
    if (!item.isRead) {
      try {
        await apiFetch(`/notifications/${item._id}/read`, { method: 'PATCH' });
        setNotifications((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore
      }
    }
    setOpen(false);
    if (item.link) {
      navigate(item.link);
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        type="button"
        onClick={handleToggle}
        title="Notifications"
        aria-label="Notifications"
        style={{
          position: 'relative',
          width: '38px',
          height: '38px',
          borderRadius: '10px',
          border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
          background: isDark ? '#1e293b' : '#f8fafc',
          color: isDark ? '#e2e8f0' : 'var(--navy-slate)',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '-5px',
            right: '-5px',
            minWidth: '18px',
            height: '18px',
            borderRadius: '9999px',
            background: '#ef4444',
            color: '#ffffff',
            fontSize: '0.68rem',
            fontWeight: 800,
            padding: '0 4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px solid #ffffff',
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div style={{
          position: 'absolute',
          top: '46px',
          right: 0,
          width: '340px',
          maxWidth: '90vw',
          background: '#ffffff',
          borderRadius: '14px',
          border: '1px solid var(--border-light)',
          boxShadow: '0 18px 40px rgba(15, 23, 42, 0.18)',
          zIndex: 2000,
          overflow: 'hidden',
        }}>
          <div style={{
            padding: '0.85rem 1rem',
            background: '#f8fafc',
            borderBottom: '1px solid var(--border-light)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--navy-dark)' }}>
              Notifications {unreadCount > 0 && `(${unreadCount})`}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary)',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <CheckCheck size={14} />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
            {loading && notifications.length === 0 ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--navy-muted)' }}>
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--navy-muted)' }}>
                You are all caught up! Alerts for bookings, OPD calls, and prescriptions appear here.
              </div>
            ) : (
              notifications.map((item) => {
                const meta = TYPE_META[item.type] || TYPE_META.appointment;
                const IconComp = meta.icon;
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleClickItem(item)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      background: item.isRead ? '#ffffff' : '#f0fdfa',
                      border: 'none',
                      borderBottom: '1px solid #f1f5f9',
                      padding: '0.8rem 1rem',
                      cursor: 'pointer',
                      display: 'flex',
                      gap: '0.7rem',
                      alignItems: 'flex-start',
                    }}
                  >
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: meta.bg,
                      color: meta.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px',
                    }}>
                      <IconComp size={16} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.83rem', color: 'var(--navy-dark)' }}>
                          {item.title}
                        </span>
                        {!item.isRead && (
                          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#0d9488', flexShrink: 0 }} />
                        )}
                      </div>
                      <p style={{ margin: '2px 0 4px', fontSize: '0.78rem', color: 'var(--navy-slate)', lineHeight: 1.4 }}>
                        {item.message}
                      </p>
                      <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
