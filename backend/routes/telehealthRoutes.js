const express = require('express');
const router = express.Router();

// In-memory signaling store for WebRTC offer/answer/ICE exchange per appointment
const activeTelehealthSignals = {};

router.post('/signal', (req, res) => {
  const signal = req.body;
  if (signal && signal.appointmentId) {
    if (!activeTelehealthSignals[signal.appointmentId]) {
      activeTelehealthSignals[signal.appointmentId] = [];
    }
    const signalItem = {
      ...signal,
      sigId: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      serverTime: Date.now(),
    };
    activeTelehealthSignals[signal.appointmentId].push(signalItem);
    if (activeTelehealthSignals[signal.appointmentId].length > 60) {
      activeTelehealthSignals[signal.appointmentId].shift();
    }
    return res.status(200).json({ success: true, signal: signalItem });
  }
  return res.status(200).json({ success: true });
});

router.get('/signal', (req, res) => {
  res.status(200).json({ success: true, signals: activeTelehealthSignals });
});

router.get('/signal/:appointmentId', (req, res) => {
  const aptId = req.params.appointmentId;
  const since = parseInt(req.query.since || '0', 10);
  const queue = activeTelehealthSignals[aptId] || [];
  const signals = since ? queue.filter((s) => s.serverTime > since) : queue;
  res.status(200).json({ success: true, signals });
});

router.delete('/signal/:appointmentId', (req, res) => {
  const aptId = req.params.appointmentId;
  if (aptId && activeTelehealthSignals[aptId]) {
    delete activeTelehealthSignals[aptId];
  }
  res.status(200).json({ success: true, message: 'Signal cleared' });
});

module.exports = router;
