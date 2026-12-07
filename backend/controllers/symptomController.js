const Symptom = require('../models/Symptom');
const DoctorProfile = require('../models/DoctorProfile');

const SYNONYM_MAP = [
  ['seene me dard', 'chest pain'],
  ['chest tightness', 'chest pain tight chest'],
  ['saans', 'shortness of breath'],
  ['breathing difficulty', 'shortness of breath'],
  ['bukhar', 'fever chills'],
  ['sar dard', 'severe headache migraine'],
  ['sir dard', 'severe headache migraine'],
  ['chakkar', 'dizziness vertigo'],
  ['pet dard', 'stomach ache nausea'],
  ['khansi', 'cough sore throat'],
  ['ghutne', 'knee pain joint pain'],
  ['kamar dard', 'back pain'],
  ['khujli', 'itching skin rash'],
  ['daane', 'skin rash acne'],
  ['hair loss', 'hair fall'],
  ['daant', 'toothache'],
  ['aankh', 'eye pain blurry vision'],
  ['baccha', 'child fever'],
  ['infant', 'baby cough child fever'],
];

const HIGH_RISK_PHRASES = [
  'chest pain',
  'crushing',
  'shortness of breath',
  'difficulty breathing',
  'fainting',
  'unconscious',
  'heavy bleeding',
  'left arm pain',
  'slurred speech',
];

const PRE_CARE_BY_SPECIALTY = {
  Cardiology: [
    'Avoid physical exertion and sit or rest upright immediately.',
    'Keep recent blood pressure readings or ECG reports ready for the doctor.',
    'If pain radiates to the left arm/jaw or causes sweating, go to an ER immediately.',
  ],
  Neurology: [
    'Rest in a quiet, dimly lit room and stay hydrated.',
    'Note trigger patterns, aura duration, and any medication already taken.',
    'Avoid driving if experiencing dizziness or blurred vision.',
  ],
  Dermatology: [
    'Avoid scratching or applying unprescribed steroid creams over affected skin.',
    'Take clear close-up daylight photos to share during your consultation.',
  ],
  Orthopedics: [
    'Minimize weight-bearing stress and apply a cool compress for acute swelling.',
    'Bring any prior X-ray or MRI images to your visit.',
  ],
  Pediatrics: [
    'Monitor temperature every 4 hours and maintain oral rehydration fluids.',
    'Record the child’s approximate weight for accurate dosage calculation.',
  ],
  Dentistry: [
    'Rinse gently with warm salt water and avoid very hot/cold foods on that side.',
    'Avoid placing aspirin directly onto swollen gums.',
  ],
  Ophthalmology: [
    'Remove contact lenses and avoid rubbing irritated eyes.',
    'Limit bright screen exposure until examined.',
  ],
  'General Medicine': [
    'Stay hydrated and record your body temperature and symptom timeline.',
    'List any ongoing medications or known drug allergies before your consultation.',
  ],
};

// @desc    Analyze symptom text + structured triage indicators and recommend specialist
// @route   POST /api/symptoms/check
// @access  Public
const checkSymptoms = async (req, res, next) => {
  try {
    const { text, duration = '', severity = 5, redFlags = [] } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please describe your symptoms.',
      });
    }

    let normalizedInput = text.toLowerCase().trim();
    for (const [phrase, expanded] of SYNONYM_MAP) {
      if (normalizedInput.includes(phrase)) {
        normalizedInput += ` ${expanded}`;
      }
    }
    if (Array.isArray(redFlags) && redFlags.length > 0) {
      normalizedInput += ` ${redFlags.join(' ').toLowerCase()}`;
    }

    const allSymptoms = await Symptom.find();
    let matchedSymptom = null;
    let maxScore = 0;
    let matchedSignals = [];

    for (const item of allSymptoms) {
      let score = 0;
      const hits = [];
      for (const kw of item.keywords || []) {
        const cleanKw = kw.toLowerCase().trim();
        if (!cleanKw) continue;
        if (normalizedInput.includes(cleanKw)) {
          score += cleanKw.includes(' ') ? 3 : 2;
          hits.push(kw);
        } else {
          const words = cleanKw.split(/\s+/).filter((w) => w.length > 3);
          for (const w of words) {
            if (normalizedInput.includes(w)) {
              score += 1;
              hits.push(w);
            }
          }
        }
      }
      if (score > maxScore) {
        maxScore = score;
        matchedSymptom = item;
        matchedSignals = [...new Set(hits)].slice(0, 6);
      }
    }

    let recommendation = {
      specialty: 'General Medicine',
      description:
        'Based on your description, a General Physician can evaluate your symptoms, order diagnostic labs if needed, and guide targeted treatment.',
      urgency: 'low',
      color: '#0D9488',
    };

    if (matchedSymptom && maxScore > 0) {
      recommendation = {
        specialty: matchedSymptom.specialty,
        description: matchedSymptom.description,
        urgency: matchedSymptom.urgency,
        color: matchedSymptom.color || (matchedSymptom.urgency === 'high' ? '#EF4444' : '#0D9488'),
      };
    }

    const numSeverity = Math.min(Math.max(Number(severity) || 5, 1), 10);
    const hasHighRiskText = HIGH_RISK_PHRASES.some((p) => normalizedInput.includes(p));
    const hasRedFlags = Array.isArray(redFlags) && redFlags.length > 0;
    const emergencyAlert = Boolean(
      hasRedFlags || hasHighRiskText || numSeverity >= 9 || recommendation.urgency === 'high'
    );

    let finalUrgency = recommendation.urgency;
    if (emergencyAlert || numSeverity >= 8) {
      finalUrgency = 'high';
    } else if (finalUrgency === 'low' && (numSeverity >= 5 || duration === 'more_than_week')) {
      finalUrgency = 'medium';
    }

    const confidence = Math.min(96, Math.max(58, 56 + maxScore * 9));
    const preCareAdvice =
      PRE_CARE_BY_SPECIALTY[recommendation.specialty] || PRE_CARE_BY_SPECIALTY['General Medicine'];

    recommendation = {
      ...recommendation,
      urgency: finalUrgency,
      color: finalUrgency === 'high' ? '#DC2626' : finalUrgency === 'medium' ? '#D97706' : '#0D9488',
      emergencyAlert,
      emergencyMessage: emergencyAlert
        ? 'High-priority clinical warning signs noted. If pain is severe, sudden, or accompanied by breathing trouble or fainting, seek urgent Emergency Room care immediately.'
        : '',
      confidence,
      matchedSignals,
      preCareAdvice,
      triageMeta: {
        duration: duration || '1-3 days',
        severity: numSeverity,
        redFlags: Array.isArray(redFlags) ? redFlags : [],
      },
    };

    let suggestedDoctors = await DoctorProfile.find({
      approvalStatus: 'approved',
      specialization: { $regex: recommendation.specialty, $options: 'i' },
    })
      .sort({ rating: -1 })
      .limit(3);

    if (suggestedDoctors.length === 0) {
      suggestedDoctors = await DoctorProfile.find({ approvalStatus: 'approved' })
        .sort({ rating: -1 })
        .limit(3);
    }

    res.status(200).json({
      success: true,
      recommendation,
      matched: !!matchedSymptom && maxScore > 0,
      suggestedDoctors,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all symptom categories/keywords
// @route   GET /api/symptoms
// @access  Public
const getSymptoms = async (req, res, next) => {
  try {
    const symptoms = await Symptom.find();
    res.status(200).json({ success: true, symptoms });
  } catch (error) {
    next(error);
  }
};

module.exports = { checkSymptoms, getSymptoms };
