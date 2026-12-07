import React, { useEffect, useState, useRef } from 'react';
import { PhoneIncoming, PhoneOff, Video } from 'lucide-react';
import { apiFetch } from '../../services/api';

export const IncomingCallListener = ({ appointments = [], currentUserRole, isCallOpen, onAcceptCall }) => {
  const [incomingCall, setIncomingCall] = useState(null);
  const dismissedSigsRef = useRef(new Set());
  const lastPollRef = useRef(Date.now() - 12000);

  useEffect(() => {
    if (isCallOpen || !appointments || appointments.length === 0) {
      if (isCallOpen) setIncomingCall(null);
      return;
    }

    const matchSignal = (sig) => {
      if (!sig || sig.type !== 'call-ring') return;
      if (sig.senderRole === currentUserRole) return;
      if (sig.sigId && dismissedSigsRef.current.has(sig.sigId)) return;

      const apt = appointments.find(
        (a) =>
          (a.appointmentId && a.appointmentId === sig.appointmentId) ||
          a._id === sig.appointmentId ||
          a._id === sig.altAppointmentId
      );
      if (apt) {
        setIncomingCall({
          appointment: apt,
          sigId: sig.sigId,
          callerName: sig.senderName || (currentUserRole === 'doctor' ? apt.patientId?.name : apt.doctorId?.name) || 'Clinician',
          callerRole: sig.senderRole,
        });
      }
    };

    let channel = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('doctorp_telehealth_sync');
      channel.onmessage = (e) => {
        if (e.data?.type === 'hangup' || e.data?.type === 'call-declined') {
          setIncomingCall((prev) => (prev?.appointment?._id === e.data.altAppointmentId ? null : prev));
          return;
        }
        matchSignal(e.data);
      };
    }

    const pollInterval = setInterval(async () => {
      try {
        const res = await apiFetch(`/telehealth/signal?since=${lastPollRef.current}`);
        if (res.serverTime) lastPollRef.current = res.serverTime;
        const grouped = res.signals || {};
        Object.values(grouped).forEach((queue) => {
          if (Array.isArray(queue)) {
            queue.forEach((sig) => matchSignal(sig));
          }
        });
      } catch {
        // Ignore transient poll errors
      }
    }, 2500);

    return () => {
      clearInterval(pollInterval);
      if (channel) channel.close();
    };
  }, [appointments, currentUserRole, isCallOpen]);

  // Subtle incoming chime
  useEffect(() => {
    if (!incomingCall) return;
    const playRing = () => {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(750, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(950, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.05);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.65);
      } catch {
        // Autoplay policy
      }
    };
    playRing();
    const timer = setInterval(playRing, 2600);
    return () => clearInterval(timer);
  }, [incomingCall]);

  if (!incomingCall || isCallOpen) return null;

  const handleDecline = async () => {
    if (incomingCall.sigId) dismissedSigsRef.current.add(incomingCall.sigId);
    const roomId = incomingCall.appointment.appointmentId || incomingCall.appointment._id;
    try {
      await apiFetch('/telehealth/signal', {
        method: 'POST',
        body: JSON.stringify({
          appointmentId: roomId,
          altAppointmentId: incomingCall.appointment._id,
          type: 'call-declined',
          senderRole: currentUserRole,
        }),
      });
    } catch {
      // ignore
    }
    setIncomingCall(null);
  };

  const handleAccept = () => {
    if (incomingCall.sigId) dismissedSigsRef.current.add(incomingCall.sigId);
    const apt = incomingCall.appointment;
    setIncomingCall(null);
    onAcceptCall(apt);
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      zIndex: 99990,
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      color: '#ffffff',
      border: '2px solid #0d9488',
      borderRadius: '18px',
      padding: '1.25rem',
      width: '340px',
      boxShadow: '0 20px 45px rgba(0, 0, 0, 0.45)',
      animation: 'scaleUp 0.25s ease',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1rem' }}>
        <div style={{
          width: '46px',
          height: '46px',
          borderRadius: '50%',
          background: '#0d9488',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          animation: 'pulse 1.4s infinite',
        }}>
          <PhoneIncoming size={22} color="#ffffff" />
        </div>
        <div>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#5eead4', fontWeight: 800, letterSpacing: '0.5px' }}>
            Incoming Video Consultation
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>{incomingCall.callerName}</div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
            {incomingCall.appointment.appointmentDate} at {incomingCall.appointment.startTime}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.65rem' }}>
        <button
          type="button"
          onClick={handleAccept}
          className="btn btn-success btn-sm"
          style={{ flex: 1, fontWeight: 700, padding: '0.6rem' }}
        >
          <Video size={16} />
          <span>Accept Call</span>
        </button>
        <button
          type="button"
          onClick={handleDecline}
          className="btn btn-danger btn-sm"
          style={{ padding: '0.6rem 0.9rem', fontWeight: 700 }}
        >
          <PhoneOff size={16} />
          <span>Decline</span>
        </button>
      </div>
    </div>
  );
};
