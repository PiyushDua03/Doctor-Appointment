const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { protect } = require('./middleware/authMiddleware');

// Route imports
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const patientRoutes = require('./routes/patientRoutes');
const adminRoutes = require('./routes/adminRoutes');
const symptomRoutes = require('./routes/symptomRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const opdRoutes = require('./routes/opdRoutes');

const app = express();

// Trust first proxy hop on cloud hosts like Render for accurate client IP & rate limiting
app.set('trust proxy', 1);

// Security HTTP headers configured for React, Leaflet, and Google Fonts assets
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

// CORS configuration - support local development and split production frontends
const configuredOrigins = String(process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:5000',
  'http://localhost:8080',
  'http://127.0.0.1:5500',
  'http://127.0.0.1:5173',
  ...configuredOrigins,
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Request parsers
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Serve built React frontend static files from FE/dist
const frontendDistPath = path.join(__dirname, '../FE/dist');
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  const readyState = mongoose.connection.readyState;
  res.status(200).json({
    status: 'ok',
    service: 'DoctorP Appointment API',
    dbConnected: readyState === 1,
    dbState: readyState,
    uptime: `${Math.floor(process.uptime())}s`,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Telehealth Cross-Tab & Cross-Device Real-Time Signaling Store (WebRTC Offer/Answer/ICE + Chat)
const activeTelehealthSignals = {};
const SIGNAL_TTL_MS = 30 * 60 * 1000;

function pruneExpiredSignals() {
  const cutoff = Date.now() - SIGNAL_TTL_MS;
  for (const aptId of Object.keys(activeTelehealthSignals)) {
    activeTelehealthSignals[aptId] = activeTelehealthSignals[aptId].filter((s) => s.serverTime >= cutoff);
    if (activeTelehealthSignals[aptId].length === 0) {
      delete activeTelehealthSignals[aptId];
    }
  }
}

app.post('/api/telehealth/signal', protect, (req, res) => {
  pruneExpiredSignals();
  const signal = req.body;
  if (signal && signal.appointmentId) {
    const aptId = String(signal.appointmentId);
    if (!activeTelehealthSignals[aptId]) {
      activeTelehealthSignals[aptId] = [];
    }
    const signalItem = {
      ...signal,
      senderUserId: req.user._id.toString(),
      sigId: signal.sigId || `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      serverTime: Date.now(),
    };
    activeTelehealthSignals[aptId].push(signalItem);
    if (activeTelehealthSignals[aptId].length > 80) {
      activeTelehealthSignals[aptId].shift();
    }
    return res.status(200).json({ success: true, signal: signalItem });
  }
  res.status(400).json({ success: false, message: 'appointmentId is required' });
});

app.get('/api/telehealth/signal', protect, (req, res) => {
  pruneExpiredSignals();
  const since = parseInt(req.query.since || '0', 10);
  if (since) {
    const recent = {};
    for (const [aptId, queue] of Object.entries(activeTelehealthSignals)) {
      const filtered = queue.filter((s) => s.serverTime > since);
      if (filtered.length > 0) recent[aptId] = filtered;
    }
    return res.status(200).json({ success: true, signals: recent, serverTime: Date.now() });
  }
  res.status(200).json({ success: true, signals: activeTelehealthSignals, serverTime: Date.now() });
});

app.get('/api/telehealth/signal/:appointmentId', protect, (req, res) => {
  pruneExpiredSignals();
  const aptId = req.params.appointmentId;
  const since = parseInt(req.query.since || '0', 10);
  const queue = activeTelehealthSignals[aptId] || [];
  const signals = since ? queue.filter((s) => s.serverTime > since) : queue;
  res.status(200).json({ success: true, signals, serverTime: Date.now() });
});

app.delete('/api/telehealth/signal/:appointmentId', protect, (req, res) => {
  const aptId = req.params.appointmentId;
  if (aptId && activeTelehealthSignals[aptId]) {
    delete activeTelehealthSignals[aptId];
  }
  res.status(200).json({ success: true, message: 'Signal cleared' });
});

// Mount REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/symptoms', symptomRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/opd', opdRoutes);

// SPA Client-Side Routing Fallback (when FE/dist exists) or standalone API root status
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    const indexHtmlPath = path.join(frontendDistPath, 'index.html');
    if (fs.existsSync(indexHtmlPath)) {
      return res.sendFile(indexHtmlPath);
    }
    if (req.path === '/') {
      return res.status(200).json({
        status: 'ok',
        service: 'DoctorP CE2 Backend API',
        health: '/api/health',
      });
    }
  }
  next();
});

// 404 & Centralized Error Handler for API routes
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    return notFound(req, res, next);
  }
  next();
});

app.use(errorHandler);

module.exports = app;
