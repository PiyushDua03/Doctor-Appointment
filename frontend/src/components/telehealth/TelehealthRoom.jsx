import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Monitor,
  MonitorOff,
  Activity,
  MessageSquare,
  Send,
  X,
  Wifi,
  FileText,
  Eye,
} from 'lucide-react';
import { apiFetch } from '../../services/api';
import { MedicalRecordPreviewModal } from '../modals/MedicalRecordPreviewModal';

const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.services.mozilla.com' },
  ],
};

function createSessionId() {
  return `peer_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

export const TelehealthRoom = ({ isOpen, onClose, appointment, currentUserRole = 'patient' }) => {
  const [micMuted, setMicMuted] = useState(false);
  const [videoStopped, setVideoStopped] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [peerStatus, setPeerStatus] = useState('initializing'); // 'initializing' | 'calling' | 'connecting' | 'connected' | 'ended'
  const [mediaNotice, setMediaNotice] = useState('');
  const [hasRemoteStream, setHasRemoteStream] = useState(false);

  // In-Call Chat & Records
  const [chatOpen, setChatOpen] = useState(false);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [callRecords, setCallRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [previewRecord, setPreviewRecord] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [unreadChat, setUnreadChat] = useState(0);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const ecgCanvasRef = useRef(null);

  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const pcRef = useRef(null);
  const pendingIceRef = useRef([]);
  const processedSignalsRef = useRef(new Set());
  const lastPollTimeRef = useRef(Date.now() - 10000);
  const sessionIdRef = useRef(createSessionId());
  const broadcastRef = useRef(null);
  const ecgAnimRef = useRef(null);
  const ringtoneTimerRef = useRef(null);

  const doctor = appointment?.doctorId || {};
  const patient = appointment?.patientId || {};
  const roomId = appointment?.appointmentId || appointment?._id;
  const selfName = currentUserRole === 'doctor' ? (doctor.name || 'Doctor') : (patient.name || 'Patient');
  const remoteName = currentUserRole === 'doctor' ? (patient.name || 'Patient') : (doctor.name || 'Dr. Specialist');

  // Send signal via BOTH BroadcastChannel (instant cross-tab) AND backend REST API (cross-device)
  const sendSignal = useCallback(
    async (payload) => {
      if (!roomId) return;
      const sigId = `${sessionIdRef.current}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const msg = {
        ...payload,
        appointmentId: roomId,
        altAppointmentId: appointment?._id,
        senderId: sessionIdRef.current,
        senderRole: currentUserRole,
        senderName: selfName,
        sigId,
      };
      processedSignalsRef.current.add(sigId);

      try {
        broadcastRef.current?.postMessage(msg);
      } catch {
        // Ignore closed channel
      }

      try {
        await apiFetch('/telehealth/signal', {
          method: 'POST',
          body: JSON.stringify(msg),
        });
      } catch (err) {
        console.debug('REST signal failed:', err?.message);
      }
    },
    [roomId, appointment?._id, currentUserRole, selfName]
  );

  const createPeerConnection = useCallback(() => {
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch {
        // ignore
      }
    }

    const pc = new RTCPeerConnection(RTC_CONFIG);

    // Attach local media tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    // Receive remote tracks
    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteStream && remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
        setHasRemoteStream(true);
        setPeerStatus('connected');
      }
    };

    // Forward ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal({
          type: 'ice-candidate',
          candidate: event.candidate.toJSON ? event.candidate.toJSON() : event.candidate,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      if (state === 'connected') {
        setPeerStatus('connected');
      } else if (state === 'connecting') {
        setPeerStatus('connecting');
      } else if (state === 'disconnected' || state === 'failed') {
        setHasRemoteStream(false);
        setPeerStatus('calling');
      }
    };

    pcRef.current = pc;
    return pc;
  }, [sendSignal]);

  const initiateOffer = useCallback(async () => {
    try {
      const pc = pcRef.current || createPeerConnection();
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await pc.setLocalDescription(offer);
      await sendSignal({
        type: 'offer',
        sdp: pc.localDescription,
      });
    } catch (err) {
      console.error('Error creating WebRTC offer:', err);
    }
  }, [createPeerConnection, sendSignal]);

  const handleSignal = useCallback(
    async (signal) => {
      if (!signal || signal.senderId === sessionIdRef.current) return;
      if (signal.appointmentId !== roomId && signal.altAppointmentId !== appointment?._id) return;
      if (signal.sigId && processedSignalsRef.current.has(signal.sigId)) return;
      if (signal.sigId) processedSignalsRef.current.add(signal.sigId);

      if (signal.type === 'chat') {
        setChatMessages((prev) => [
          ...prev,
          {
            id: signal.sigId || Date.now(),
            sender: signal.senderName || signal.senderRole,
            role: signal.senderRole,
            text: signal.text,
            time: signal.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        setChatOpen((open) => {
          if (!open) setUnreadChat((c) => c + 1);
          return open;
        });
        return;
      }

      if (signal.type === 'hangup' || signal.type === 'call-declined') {
        setHasRemoteStream(false);
        setPeerStatus('ended');
        return;
      }

      if (signal.type === 'peer-joined' || signal.type === 'call-ring') {
        // Doctor initiates the SDP offer when patient joins (or polite deterministic rule)
        if (currentUserRole === 'doctor' || signal.senderRole === 'patient') {
          setPeerStatus('connecting');
          await initiateOffer();
        }
        return;
      }

      if (signal.type === 'offer' && signal.sdp) {
        try {
          setPeerStatus('connecting');
          const pc = pcRef.current || createPeerConnection();
          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));

          // Flush queued ICE candidates
          while (pendingIceRef.current.length > 0) {
            const c = pendingIceRef.current.shift();
            await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
          }

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await sendSignal({
            type: 'answer',
            sdp: pc.localDescription,
          });
        } catch (err) {
          console.error('Error handling WebRTC offer:', err);
        }
        return;
      }

      if (signal.type === 'answer' && signal.sdp) {
        try {
          const pc = pcRef.current;
          if (pc && pc.signalingState !== 'stable') {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
            while (pendingIceRef.current.length > 0) {
              const c = pendingIceRef.current.shift();
              await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
            }
          }
        } catch (err) {
          console.error('Error handling WebRTC answer:', err);
        }
        return;
      }

      if (signal.type === 'ice-candidate' && signal.candidate) {
        try {
          const pc = pcRef.current;
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
          } else {
            pendingIceRef.current.push(signal.candidate);
          }
        } catch (err) {
          console.debug('ICE candidate add skipped:', err?.message);
        }
      }
    },
    [roomId, appointment?._id, currentUserRole, createPeerConnection, initiateOffer, sendSignal]
  );

  // Subtle outgoing chime while waiting for peer
  useEffect(() => {
    if (!isOpen || peerStatus !== 'calling') {
      if (ringtoneTimerRef.current) {
        clearInterval(ringtoneTimerRef.current);
        ringtoneTimerRef.current = null;
      }
      return;
    }

    const playTone = () => {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.frequency.value = 440;
        osc2.frequency.value = 480;
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.05, ctx.currentTime + 0.9);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.1);
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc1.start();
        osc2.start();
        osc1.stop(ctx.currentTime + 1.1);
        osc2.stop(ctx.currentTime + 1.1);
      } catch {
        // Autoplay policy may block before user gesture
      }
    };

    ringtoneTimerRef.current = setInterval(playTone, 3200);
    return () => {
      if (ringtoneTimerRef.current) clearInterval(ringtoneTimerRef.current);
    };
  }, [isOpen, peerStatus]);

  // Call duration timer (starts once peer connects or room open)
  useEffect(() => {
    if (!isOpen) {
      setSeconds(0);
      return;
    }
    const timer = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  // Main WebRTC + Signaling lifecycle
  useEffect(() => {
    if (!isOpen || !roomId) {
      return;
    }

    let cancelled = false;
    sessionIdRef.current = createSessionId();
    processedSignalsRef.current.clear();
    pendingIceRef.current = [];
    lastPollTimeRef.current = Date.now() - 15000;
    setHasRemoteStream(false);
    setPeerStatus('calling');
    setMediaNotice('');
    setChatMessages([]);
    setUnreadChat(0);
    setMicMuted(false);
    setVideoStopped(false);
    setScreenSharing(false);

    // Setup BroadcastChannel
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('doctorp_telehealth_sync');
      ch.onmessage = (e) => handleSignal(e.data);
      broadcastRef.current = ch;
    }

    const startMediaAndSignal = async () => {
      // Acquire camera+mic, fallback to audio-only, fallback to chat/view-only
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          localStreamRef.current = stream;
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
          }
        } catch {
          try {
            const audioStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
            if (cancelled) {
              audioStream.getTracks().forEach((t) => t.stop());
              return;
            }
            localStreamRef.current = audioStream;
            setVideoStopped(true);
            setMediaNotice('Camera not found — connected in Audio + Chat mode');
          } catch {
            setVideoStopped(true);
            setMicMuted(true);
            setMediaNotice('Camera & mic unavailable — joined in Listen + Chat mode');
          }
        }
      } else {
        setMediaNotice('Browser media APIs unavailable — joined in Chat mode');
      }

      if (cancelled) return;

      createPeerConnection();

      // Announce join & ring remote party
      await sendSignal({
        type: 'call-ring',
        doctorName: doctor.name || 'Doctor',
        patientName: patient.name || 'Patient',
        appointmentTime: appointment?.startTime || '',
        appointmentDate: appointment?.appointmentDate || '',
      });
      await sendSignal({ type: 'peer-joined' });

      if (currentUserRole === 'doctor') {
        await initiateOffer();
      }
    };

    startMediaAndSignal();

    // Poll REST signaling store for cross-device / incognito signals
    const pollInterval = setInterval(async () => {
      if (cancelled) return;
      try {
        const res = await apiFetch(
          `/telehealth/signal/${encodeURIComponent(roomId)}?since=${lastPollTimeRef.current}`
        );
        if (res.serverTime) {
          lastPollTimeRef.current = res.serverTime;
        }
        const sigs = res.signals || [];
        for (const sig of sigs) {
          await handleSignal(sig);
        }
      } catch {
        // Ignore transient polling hiccups
      }
    }, 1200);

    return () => {
      cancelled = true;
      clearInterval(pollInterval);
      if (broadcastRef.current) {
        broadcastRef.current.close();
        broadcastRef.current = null;
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
    };
  }, [isOpen, roomId]);

  // ECG Canvas Animation
  useEffect(() => {
    if (!isOpen || !ecgCanvasRef.current) return;

    const canvas = ecgCanvasRef.current;
    const ctx = canvas.getContext('2d');
    let x = 0;
    const base = canvas.height / 2;

    const drawEcg = () => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.15)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.beginPath();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;

      let y = base;
      const step = x % 100;
      if (step > 40 && step < 46) y = base - 18;
      else if (step >= 46 && step < 52) y = base + 14;
      else if (step >= 52 && step < 58) y = base - 6;

      ctx.moveTo(x % canvas.width, y);
      ctx.lineTo((x + 2) % canvas.width, y);
      ctx.stroke();

      x += 2;
      ecgAnimRef.current = requestAnimationFrame(drawEcg);
    };

    ecgAnimRef.current = requestAnimationFrame(drawEcg);

    return () => {
      if (ecgAnimRef.current) cancelAnimationFrame(ecgAnimRef.current);
    };
  }, [isOpen]);

  const toggleMic = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = micMuted;
      });
    }
    setMicMuted(!micMuted);
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = videoStopped;
      });
    }
    setVideoStopped(!videoStopped);
  };

  const stopScreenShare = async () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    const camTrack = localStreamRef.current?.getVideoTracks()[0];
    if (camTrack && pcRef.current) {
      const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) await sender.replaceTrack(camTrack);
    }
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
    setScreenSharing(false);
  };

  const toggleScreenShare = async () => {
    if (screenSharing) {
      await stopScreenShare();
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setMediaNotice('Screen sharing is not supported in this browser.');
      return;
    }
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = displayStream.getVideoTracks()[0];
      screenStreamRef.current = displayStream;

      if (pcRef.current) {
        const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) {
          await sender.replaceTrack(screenTrack);
        } else {
          pcRef.current.addTrack(screenTrack, displayStream);
          await initiateOffer();
        }
      }
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = displayStream;
      }
      screenTrack.onended = () => {
        stopScreenShare();
      };
      setScreenSharing(true);
    } catch {
      // User cancelled screen share prompt
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setChatMessages((prev) => [
      ...prev,
      { id: Date.now(), sender: selfName, role: currentUserRole, text, time, self: true },
    ]);
    setChatInput('');

    await sendSignal({ type: 'chat', text, time });
  };

  const handleToggleRecords = async () => {
    const nextOpen = !recordsOpen;
    setRecordsOpen(nextOpen);
    if (nextOpen) {
      setChatOpen(false);
      setLoadingRecords(true);
      try {
        const patientId = appointment?.patientId?._id || (typeof appointment?.patientId === 'string' ? appointment.patientId : '');
        const endpoint = currentUserRole === 'doctor' && patientId
          ? `/patients/${patientId}/records`
          : '/patients/records';
        const res = await apiFetch(endpoint);
        setCallRecords(res.records || []);
      } catch {
        setCallRecords([]);
      } finally {
        setLoadingRecords(false);
      }
    }
  };

  const handleEndCall = async () => {
    await sendSignal({ type: 'hangup' });
    if (roomId) {
      apiFetch(`/telehealth/signal/${encodeURIComponent(roomId)}`, { method: 'DELETE' }).catch(() => {});
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (pcRef.current) {
      pcRef.current.close();
    }
    onClose();
  };

  if (!isOpen) return null;

  const formatTime = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const statusMeta = {
    initializing: { label: 'Initializing Media...', color: '#94a3b8' },
    calling: { label: `Calling ${remoteName} (Waiting to join)...`, color: '#fbbf24' },
    connecting: { label: `Establishing Encrypted WebRTC Link...`, color: '#38bdf8' },
    connected: { label: `Live HD Peer-to-Peer Connected`, color: '#10b981' },
    ended: { label: `${remoteName} left the consultation`, color: '#f87171' },
  }[peerStatus] || { label: 'Connecting...', color: '#94a3b8' };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: '#090d16',
      zIndex: 99999,
      display: 'flex',
      flexDirection: 'column',
      color: '#ffffff',
      fontFamily: 'var(--font-heading)',
    }}>
      {/* Top Banner */}
      <div style={{
        padding: '0.75rem 1.5rem',
        background: 'rgba(15, 23, 42, 0.95)',
        borderBottom: '1px solid #1e293b',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.75rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            background: statusMeta.color,
            animation: 'pulse 1.5s infinite',
          }} />
          <div>
            <strong style={{ fontSize: '0.98rem' }}>Telehealth Video Consultation</strong>
            <span style={{ fontSize: '0.76rem', color: statusMeta.color, marginLeft: '10px', fontWeight: 700 }}>
              ● {statusMeta.label}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#0f172a', padding: '4px 10px', borderRadius: '8px', border: '1px solid #1e293b' }}>
            <Activity size={14} color="#10b981" />
            <canvas ref={ecgCanvasRef} width={80} height={18} style={{ display: 'block' }} />
            <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 700 }}>72 BPM</span>
          </div>

          <div style={{
            background: 'rgba(255, 255, 255, 0.1)',
            padding: '4px 12px',
            borderRadius: '9999px',
            fontSize: '0.84rem',
            fontWeight: 700,
            fontFamily: 'monospace',
          }}>
            {formatTime(seconds)}
          </div>
        </div>
      </div>

      {/* Main Content Area: Video + Optional Chat Drawer */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
        {/* Video Area */}
        <div style={{
          flex: 1,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#040711',
          overflow: 'hidden',
        }}>
          {/* Real Remote Peer Video */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: hasRemoteStream ? 'block' : 'none',
            }}
          />

          {/* Waiting / Fallback Remote View */}
          {!hasRemoteStream && (
            <div style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'radial-gradient(circle at center, #1e293b 0%, #090d16 100%)',
              padding: '2rem',
              textAlign: 'center',
            }}>
              <div style={{
                width: '112px',
                height: '112px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #0d9488 0%, #0284c7 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2.8rem',
                marginBottom: '1rem',
                boxShadow: '0 0 40px rgba(13, 148, 136, 0.45)',
                animation: peerStatus === 'calling' ? 'pulse 2s infinite' : 'none',
              }}>
                {currentUserRole === 'doctor' ? '👤' : '👨‍⚕️'}
              </div>
              <h2 style={{ color: '#ffffff', fontSize: '1.5rem', marginBottom: '0.35rem' }}>{remoteName}</h2>
              <span style={{ color: statusMeta.color, fontSize: '0.88rem', fontWeight: 600 }}>
                {statusMeta.label}
              </span>
              <p style={{ color: '#94a3b8', fontSize: '0.78rem', maxWidth: '420px', marginTop: '0.75rem' }}>
                Room ID: <strong style={{ color: '#e2e8f0', fontFamily: 'monospace' }}>{roomId}</strong> • Open the {currentUserRole === 'doctor' ? 'Patient' : 'Doctor'} dashboard in another tab or device to connect live via WebRTC.
              </p>
              {mediaNotice && (
                <div style={{
                  marginTop: '0.85rem',
                  background: 'rgba(245, 158, 11, 0.15)',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  color: '#fde68a',
                  padding: '0.45rem 0.9rem',
                  borderRadius: '8px',
                  fontSize: '0.78rem',
                }}>
                  {mediaNotice}
                </div>
              )}
            </div>
          )}

          {/* Remote Name Badge when connected */}
          {hasRemoteStream && (
            <div style={{
              position: 'absolute',
              top: '16px',
              left: '16px',
              background: 'rgba(15, 23, 42, 0.78)',
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}>
              <Wifi size={14} color="#10b981" />
              <span>{remoteName}</span>
            </div>
          )}

          {/* Local Participant PIP Video Box */}
          <div style={{
            position: 'absolute',
            bottom: '20px',
            right: '20px',
            width: '220px',
            height: '140px',
            borderRadius: '12px',
            overflow: 'hidden',
            border: '2px solid rgba(255, 255, 255, 0.25)',
            boxShadow: '0 10px 25px rgba(0,0,0,0.55)',
            background: '#0f172a',
          }}>
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: screenSharing ? 'none' : 'scaleX(-1)',
                display: videoStopped && !screenSharing ? 'none' : 'block',
              }}
            />
            {videoStopped && !screenSharing && (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '0.82rem' }}>
                Camera Off
              </div>
            )}
            <div style={{
              position: 'absolute',
              bottom: '6px',
              left: '6px',
              background: 'rgba(0,0,0,0.65)',
              padding: '2px 8px',
              borderRadius: '4px',
              fontSize: '0.7rem',
              fontWeight: 600,
            }}>
              {screenSharing ? 'Your Screen' : `You (${currentUserRole})`}
            </div>
          </div>
        </div>

        {/* Live In-Call Chat Sidebar */}
        {chatOpen && (
          <aside style={{
            width: '320px',
            background: '#0f172a',
            borderLeft: '1px solid #1e293b',
            display: 'flex',
            flexDirection: 'column',
          }}>
            <div style={{
              padding: '0.85rem 1rem',
              borderBottom: '1px solid #1e293b',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <strong style={{ fontSize: '0.92rem' }}>In-Call Clinical Chat</strong>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {chatMessages.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: '0.82rem', textAlign: 'center', marginTop: '2rem' }}>
                  Share symptoms, dosage notes, or lab values during the consultation.
                </p>
              ) : (
                chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    style={{
                      alignSelf: msg.self ? 'flex-end' : 'flex-start',
                      maxWidth: '85%',
                      background: msg.self ? '#0d9488' : '#1e293b',
                      color: '#ffffff',
                      padding: '0.55rem 0.8rem',
                      borderRadius: '10px',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div style={{ fontSize: '0.68rem', opacity: 0.78, marginBottom: '2px' }}>
                      {msg.sender} • {msg.time}
                    </div>
                    <div>{msg.text}</div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSendChat}
              style={{ padding: '0.75rem', borderTop: '1px solid #1e293b', display: 'flex', gap: '0.5rem' }}
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type message..."
                style={{
                  flex: 1,
                  background: '#1e293b',
                  border: '1px solid #334155',
                  color: '#ffffff',
                  borderRadius: '8px',
                  padding: '0.5rem 0.75rem',
                  fontSize: '0.84rem',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                style={{
                  background: '#0d9488',
                  border: 'none',
                  color: '#ffffff',
                  borderRadius: '8px',
                  padding: '0 0.8rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <Send size={16} />
              </button>
            </form>
          </aside>
        )}

        {/* In-Call Medical Records Drawer */}
        {recordsOpen && (
          <aside style={{
            width: '340px',
            background: '#0f172a',
            borderLeft: '1px solid #1e293b',
            display: 'flex',
            flexDirection: 'column',
          }}>
            <div style={{
              padding: '0.85rem 1rem',
              borderBottom: '1px solid #1e293b',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <strong style={{ fontSize: '0.92rem' }}>Patient Lab Reports &amp; Scans</strong>
              <button
                type="button"
                onClick={() => setRecordsOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {loadingRecords ? (
                <p style={{ color: '#94a3b8', fontSize: '0.82rem', textAlign: 'center', marginTop: '2rem' }}>
                  Loading patient records...
                </p>
              ) : callRecords.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: '0.82rem', textAlign: 'center', marginTop: '2rem' }}>
                  No medical records uploaded yet.
                </p>
              ) : (
                callRecords.map((rec) => (
                  <div
                    key={rec._id}
                    style={{
                      background: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '10px',
                      padding: '0.75rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.68rem', color: '#5eead4', fontWeight: 700, textTransform: 'uppercase' }}>
                        {rec.recordType || 'Lab Report'}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{rec.recordDate}</span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#ffffff', marginBottom: '4px' }}>
                      {rec.title}
                    </div>
                    <p style={{ fontSize: '0.76rem', color: '#cbd5e1', margin: '0 0 8px' }}>
                      {rec.summary || rec.doctorOrLab}
                    </p>
                    <button
                      type="button"
                      onClick={() => setPreviewRecord(rec)}
                      style={{
                        background: '#0d9488',
                        border: 'none',
                        color: '#ffffff',
                        borderRadius: '6px',
                        padding: '0.35rem 0.65rem',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Eye size={13} />
                      <span>Preview Report</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Control Bar */}
      <div style={{
        padding: '1rem',
        background: 'rgba(15, 23, 42, 0.96)',
        borderTop: '1px solid #1e293b',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1rem',
        flexWrap: 'wrap',
      }}>
        <button
          type="button"
          onClick={toggleMic}
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            border: 'none',
            background: micMuted ? '#ef4444' : '#334155',
            color: '#ffffff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          title={micMuted ? 'Unmute Mic' : 'Mute Mic'}
        >
          {micMuted ? <MicOff size={20} /> : <Mic size={20} />}
        </button>

        <button
          type="button"
          onClick={toggleVideo}
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            border: 'none',
            background: videoStopped ? '#ef4444' : '#334155',
            color: '#ffffff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          title={videoStopped ? 'Turn On Camera' : 'Turn Off Camera'}
        >
          {videoStopped ? <VideoOff size={20} /> : <Video size={20} />}
        </button>

        <button
          type="button"
          onClick={toggleScreenShare}
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            border: 'none',
            background: screenSharing ? '#0d9488' : '#334155',
            color: '#ffffff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          title={screenSharing ? 'Stop Screen Share' : 'Share Screen'}
        >
          {screenSharing ? <MonitorOff size={20} /> : <Monitor size={20} />}
        </button>

        <button
          type="button"
          onClick={() => {
            setChatOpen(!chatOpen);
            setRecordsOpen(false);
            setUnreadChat(0);
          }}
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            border: 'none',
            background: chatOpen ? '#0284c7' : '#334155',
            color: '#ffffff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
          title="Toggle In-Call Chat"
        >
          <MessageSquare size={20} />
          {unreadChat > 0 && (
            <span style={{
              position: 'absolute',
              top: '-2px',
              right: '-2px',
              background: '#ef4444',
              color: '#ffffff',
              fontSize: '0.68rem',
              fontWeight: 800,
              borderRadius: '9999px',
              padding: '1px 5px',
            }}>
              {unreadChat}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={handleToggleRecords}
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            border: 'none',
            background: recordsOpen ? '#0d9488' : '#334155',
            color: '#ffffff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          title="Inspect Patient Lab Reports"
        >
          <FileText size={20} />
        </button>

        <button
          type="button"
          onClick={handleEndCall}
          style={{
            padding: '0 1.4rem',
            height: '48px',
            borderRadius: '24px',
            border: 'none',
            background: '#ef4444',
            color: '#ffffff',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)',
          }}
        >
          <PhoneOff size={19} />
          <span>Leave Consultation</span>
        </button>
      </div>

      <MedicalRecordPreviewModal
        isOpen={Boolean(previewRecord)}
        onClose={() => setPreviewRecord(null)}
        record={previewRecord}
      />
    </div>
  );
};
