const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const MedicalRecord = require('../models/MedicalRecord');

const RECORDS_UPLOAD_DIR = path.join(__dirname, '../uploads/records');
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024; // 6 MB
const ALLOWED_MIME_EXTENSIONS = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

// Sample default health records for demonstration
const defaultDemoRecords = [
  {
    title: 'Comprehensive Metabolic Panel & Lipid Profile',
    recordType: 'Lab Report',
    recordDate: '2026-10-15',
    doctorOrLab: 'Apollo Diagnostics & Health Labs',
    fileUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=80',
    summary: 'Cholesterol 185 mg/dL (Normal), Fasting Glucose 94 mg/dL (Optimal), HbA1c 5.4%. All metabolic vitals within clinical reference ranges.',
    tags: ['Blood Test', 'Metabolic', 'Normal'],
  },
  {
    title: 'Digital Chest X-Ray (PA View)',
    recordType: 'Radiology / Scan',
    recordDate: '2026-09-28',
    doctorOrLab: 'Max Multi-Speciality Imaging Center',
    fileUrl: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=600&q=80',
    summary: 'Normal bronchovascular markings. No focal consolidation, pneumothorax, or pleural effusion detected. Cardiac size normal.',
    tags: ['X-Ray', 'Lungs', 'Clear'],
  },
  {
    title: 'Cardiology ECG & Holter Monitor Summary',
    recordType: 'Lab Report',
    recordDate: '2026-09-02',
    doctorOrLab: 'Fortis Escorts Heart Institute',
    fileUrl: 'https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&w=600&q=80',
    summary: 'Normal sinus rhythm @ 72 bpm. PR interval 140ms. Normal axis and QRS progression. No ischemic ST changes.',
    tags: ['Cardiology', 'ECG', 'Healthy'],
  },
];

// @desc    Get patient profile
// @route   GET /api/patients/profile
// @access  Protected (Patient)
const getPatientProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update patient profile
// @route   PATCH /api/patients/profile
// @access  Protected (Patient)
const updatePatientProfile = async (req, res, next) => {
  try {
    const { name, phone, gender, age, avatar } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (gender) user.gender = gender;
    if (age) user.age = Number(age);
    if (avatar) user.avatar = avatar;

    await user.save();
    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        gender: user.gender,
        age: user.age,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get patient dashboard stats
// @route   GET /api/patients/stats
// @access  Protected (Patient)
const getPatientStats = async (req, res, next) => {
  try {
    const patientId = req.user._id;

    const total = await Appointment.countDocuments({ patientId });
    const upcoming = await Appointment.countDocuments({
      patientId,
      status: { $in: ['pending', 'confirmed'] },
    });
    const completed = await Appointment.countDocuments({ patientId, status: 'completed' });
    const cancelled = await Appointment.countDocuments({ patientId, status: 'cancelled' });

    res.status(200).json({
      success: true,
      stats: { total, upcoming, completed, cancelled },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get patient medical records
// @route   GET /api/patients/records
// @access  Protected (Patient)
const getPatientRecords = async (req, res, next) => {
  try {
    const patientId = req.user._id;
    let records = await MedicalRecord.find({ patientId }).sort({ createdAt: -1 });

    // Auto-seed initial demo records if new patient
    if (records.length === 0) {
      const seeded = await Promise.all(
        defaultDemoRecords.map((r) =>
          MedicalRecord.create({
            ...r,
            patientId,
          })
        )
      );
      records = seeded;
    }

    res.status(200).json({ success: true, count: records.length, records });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload / add medical record (supports PDF & image uploads via base64 Data URI)
// @route   POST /api/patients/records
// @access  Protected (Patient)
const createPatientRecord = async (req, res, next) => {
  try {
    const { title, recordType, recordDate, doctorOrLab, fileUrl, fileData, fileName, summary, tags } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a record title' });
    }

    const recordId = new mongoose.Types.ObjectId();
    let finalFileUrl =
      fileUrl || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=80';
    let storedFileName = '';
    let originalFileName = '';
    let mimeType = '';
    let fileSize = 0;

    if (fileData && typeof fileData === 'string') {
      const match = /^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(fileData.trim());
      if (!match) {
        return res.status(400).json({
          success: false,
          message: 'Invalid file format. Please upload a valid PDF, PNG, JPG, or WEBP report.',
        });
      }

      mimeType = match[1].toLowerCase();
      const ext = ALLOWED_MIME_EXTENSIONS[mimeType];
      if (!ext) {
        return res.status(400).json({
          success: false,
          message: 'Unsupported file type. Allowed formats: PDF, PNG, JPG, WEBP.',
        });
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (!buffer.length || buffer.length > MAX_UPLOAD_BYTES) {
        return res.status(400).json({
          success: false,
          message: 'File size must be greater than 0 bytes and under 6 MB.',
        });
      }

      await fs.promises.mkdir(RECORDS_UPLOAD_DIR, { recursive: true });
      storedFileName = `${recordId.toString()}${ext}`;
      const absFilePath = path.join(RECORDS_UPLOAD_DIR, storedFileName);
      await fs.promises.writeFile(absFilePath, buffer);

      originalFileName = path.basename(fileName || `${title.trim()}${ext}`);
      fileSize = buffer.length;
      finalFileUrl = `/api/patients/records/${recordId.toString()}/file`;
    }

    const record = await MedicalRecord.create({
      _id: recordId,
      patientId: req.user._id,
      title: title.trim(),
      recordType: recordType || 'Lab Report',
      recordDate: recordDate || new Date().toISOString().slice(0, 10),
      doctorOrLab: doctorOrLab || 'Apollo Diagnostics & Health Labs',
      fileUrl: finalFileUrl,
      originalFileName,
      storedFileName,
      mimeType,
      fileSize,
      summary: summary || 'Report uploaded by patient.',
      tags: tags || (storedFileName ? ['Uploaded File', mimeType === 'application/pdf' ? 'PDF' : 'Scan'] : ['Verified Document']),
    });

    res.status(201).json({ success: true, message: 'Medical record added successfully', record });
  } catch (error) {
    next(error);
  }
};

// @desc    Stream uploaded medical record file (authorized patient, doctor, or admin)
// @route   GET /api/patients/records/:id/file
// @access  Protected (Header or ?token= query param)
const getRecordFile = async (req, res, next) => {
  try {
    const record = await MedicalRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Medical record not found' });
    }

    const isOwner = record.patientId.toString() === req.user._id.toString();
    const isPrivileged = req.user.role === 'doctor' || req.user.role === 'admin';
    if (!isOwner && !isPrivileged) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this medical file.' });
    }

    if (!record.storedFileName) {
      if (record.fileUrl && /^https?:\/\//i.test(record.fileUrl)) {
        return res.redirect(record.fileUrl);
      }
      return res.status(404).json({ success: false, message: 'No uploaded file attached to this record.' });
    }

    const safeBase = path.basename(record.storedFileName);
    const absPath = path.join(RECORDS_UPLOAD_DIR, safeBase);
    if (!fs.existsSync(absPath)) {
      return res.status(404).json({ success: false, message: 'Attached file is missing on server.' });
    }

    res.removeHeader('X-Frame-Options');
    res.setHeader('Content-Type', record.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${(record.originalFileName || safeBase).replace(/"/g, '')}"`
    );
    return res.sendFile(absPath);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete medical record
// @route   DELETE /api/patients/records/:id
// @access  Protected (Patient)
const deletePatientRecord = async (req, res, next) => {
  try {
    const record = await MedicalRecord.findOneAndDelete({
      _id: req.params.id,
      patientId: req.user._id,
    });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found or unauthorized' });
    }
    if (record.storedFileName) {
      const safePath = path.join(RECORDS_UPLOAD_DIR, path.basename(record.storedFileName));
      await fs.promises.unlink(safePath).catch(() => {});
    }
    res.status(200).json({ success: true, message: 'Medical record removed' });
  } catch (error) {
    next(error);
  }
};

// @desc    Doctor view patient medical records
// @route   GET /api/patients/:patientId/records
// @access  Protected (Doctor)
const getRecordsForDoctor = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    let records = await MedicalRecord.find({ patientId }).sort({ createdAt: -1 });

    if (records.length === 0) {
      records = await Promise.all(
        defaultDemoRecords.map((r) => MedicalRecord.create({ ...r, patientId }))
      );
    }

    const patient = await User.findById(patientId).select('name email phone age gender avatar');

    res.status(200).json({ success: true, patient, records });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPatientProfile,
  updatePatientProfile,
  getPatientStats,
  getPatientRecords,
  createPatientRecord,
  getRecordFile,
  deletePatientRecord,
  getRecordsForDoctor,
};
