const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { getStore, persist, makeId } = require('../config/db');
const { authenticate, authorize, logAudit, sanitizeUser } = require('../middleware/auth');
const { calculatePreliminaryRisk, calculateWho10YearRisk } = require('../services/riskEngine');
const { checkEmergencySymptoms, runDataQualityCheck } = require('../services/safetyEngine');
const { readMedicalReport } = require('../services/reportReader');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}_${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// All routes require patient auth
router.use(authenticate, authorize('patient'));

// Overview bundle for Patient Dashboard
router.get('/overview', (req, res) => {
  const store = getStore();
  const pid = req.user.id;
  const profile = store.profiles.find((p) => p.userId === pid) || null;
  const reports = store.reports.filter((r) => r.patientId === pid);
  const dataQuality = runDataQualityCheck(profile, reports);
  const emergencyCheck = checkEmergencySymptoms(profile?.currentSymptoms || []);
  const riskAssessments = store.riskAssessments.filter((r) => r.patientId === pid).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const whoAssessments = store.whoAssessments.filter((r) => r.patientId === pid).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const medicines = store.medicines.filter((m) => m.patientId === pid && m.active);
  const medicineLogs = store.medicineLogs.filter((l) => l.patientId === pid);
  const appointments = store.appointments.filter((a) => a.patientId === pid).map((a) => ({
    ...a,
    doctorName: store.users.find((u) => u.id === a.doctorId)?.name || 'Cardiologist',
  }));
  const checkups = store.checkups.filter((c) => c.patientId === pid);
  const carePlans = store.carePlans.filter((cp) => cp.patientId === pid);
  const progressLogs = store.progressLogs.filter((l) => l.patientId === pid).sort((a, b) => new Date(a.date) - new Date(b.date));
  const teachBackChecks = store.teachBackChecks.filter((tb) => tb.patientId === pid);
  const notifications = store.notifications.filter((n) => n.userId === pid);
  const doctors = store.users.filter((u) => u.role === 'cardiologist').map(sanitizeUser);
  const careLinkAlerts = store.careLinkAlerts.filter((cl) => cl.patientId === pid);

  res.json({
    profile,
    dataQuality,
    emergencyCheck,
    latestRisk: riskAssessments[0] || null,
    riskAssessments,
    latestWho: whoAssessments[0] || null,
    whoAssessments,
    reports,
    medicines,
    medicineLogs,
    appointments,
    checkups,
    carePlans,
    progressLogs,
    teachBackChecks,
    notifications,
    doctors,
    careLinkAlerts,
  });
});

// Profile read & update (Feature 1 + 21 + 22 + 24)
router.get('/profile', (req, res) => {
  const store = getStore();
  const profile = store.profiles.find((p) => p.userId === req.user.id) || null;
  const reports = store.reports.filter((r) => r.patientId === req.user.id);
  res.json({ profile, dataQuality: runDataQualityCheck(profile, reports) });
});

router.put('/profile', (req, res) => {
  const store = getStore();
  let profile = store.profiles.find((p) => p.userId === req.user.id);
  if (!profile) {
    profile = { userId: req.user.id };
    store.profiles.push(profile);
  }
  const today = new Date().toISOString().slice(0, 10);
  const b = req.body || {};

  // Update simple fields
  ['age', 'sex', 'heightCm', 'weightKg', 'bloodGroup', 'smoking', 'diabetes', 'hypertension', 'knownCVD', 'physicalActivity', 'dietType', 'allergies', 'conditions', 'familyHistory', 'currentSymptoms', 'emergencyContact', 'ashaWorker'].forEach((k) => {
    if (b[k] !== undefined) profile[k] = b[k];
  });

  // Update vitals with explicit Trust Label = patient-entered + today's date
  ['systolicBP', 'diastolicBP', 'heartRate', 'cholesterol', 'hdl', 'ldl', 'fastingGlucose'].forEach((k) => {
    if (b[k] !== undefined && b[k] !== '') {
      const val = typeof b[k] === 'object' ? b[k].value : Number(b[k]);
      if (!Number.isNaN(Number(val)) && val !== '' && val !== null) {
        profile[k] = { value: Number(val), source: 'patient-entered', date: today };
      }
    }
  });

  // Auto-calculate BMI if height/weight present
  if (profile.heightCm && profile.weightKg) {
    const bmiVal = Number((profile.weightKg / Math.pow(profile.heightCm / 100, 2)).toFixed(1));
    profile.bmi = { value: bmiVal, source: 'patient-entered', date: today };
  }

  persist();
  logAudit(req.user.id, 'patient', 'UPDATE_PROFILE', req.user.id);
  const reports = store.reports.filter((r) => r.patientId === req.user.id);
  const emergencyCheck = checkEmergencySymptoms(profile.currentSymptoms || []);
  res.json({ profile, dataQuality: runDataQualityCheck(profile, reports), emergencyCheck });
});

// Digital Medical Reports & AI OCR Reader (Features 2 & 20)
router.get('/reports', (req, res) => {
  const store = getStore();
  res.json({ reports: store.reports.filter((r) => r.patientId === req.user.id) });
});

router.post('/reports', upload.single('file'), async (req, res) => {
  const store = getStore();
  const { title, category = 'Blood Test', reportDate, rawText = '', notes = '', sharedWithDoctor = 'true' } = req.body || {};
  const fileName = req.file ? req.file.originalname : `${category.toLowerCase().replace(/\s+/g, '_')}_sample.pdf`;
  const extraction = await readMedicalReport({
    filePath: req.file?.path,
    originalName: fileName,
    category,
    rawText,
  });

  const report = {
    id: makeId('rep'),
    patientId: req.user.id,
    title: title || `${category} Report`,
    category,
    reportDate: reportDate || new Date().toISOString().slice(0, 10),
    fileName,
    fileUrl: req.file ? `/uploads/${req.file.filename}` : null,
    mimeType: req.file?.mimetype || 'application/pdf',
    ocrStatus: 'extracted',
    ocrEngine: extraction.engine,
    ocrNote: extraction.note,
    sharedWithDoctor: sharedWithDoctor !== 'false' && sharedWithDoctor !== false,
    verifiedByDoctor: null,
    notes,
    extractedValues: extraction.extractedValues,
    createdAt: new Date().toISOString(),
  };

  store.reports.unshift(report);
  persist();
  logAudit(req.user.id, 'patient', 'UPLOAD_REPORT', report.id);
  res.status(201).json({ report, extraction });
});

// Patient confirms extracted OCR values (keeps label ocr-extracted until doctor verifies!)
router.patch('/reports/:id/confirm', (req, res) => {
  const store = getStore();
  const report = store.reports.find((r) => r.id === req.params.id && r.patientId === req.user.id);
  if (!report) return res.status(404).json({ error: 'Report not found.' });
  if (Array.isArray(req.body.extractedValues)) {
    report.extractedValues = req.body.extractedValues.map((ev) => ({
      ...ev,
      source: ev.source === 'doctor-verified' ? 'doctor-verified' : 'ocr-extracted',
      unclear: false,
    }));
  }
  report.ocrStatus = 'patient-confirmed';
  if (typeof req.body.sharedWithDoctor === 'boolean') {
    report.sharedWithDoctor = req.body.sharedWithDoctor;
  }
  persist();
  res.json({ report });
});

router.patch('/reports/:id/share', (req, res) => {
  const store = getStore();
  const report = store.reports.find((r) => r.id === req.params.id && r.patientId === req.user.id);
  if (!report) return res.status(404).json({ error: 'Report not found.' });
  report.sharedWithDoctor = Boolean(req.body.sharedWithDoctor);
  persist();
  res.json({ report });
});

// Feature 3: Preliminary AI Heart-Risk Assessment (UCI-style SHAP explanation)
router.post('/risk-assessment', (req, res) => {
  const store = getStore();
  const profile = store.profiles.find((p) => p.userId === req.user.id) || null;
  const result = calculatePreliminaryRisk(req.body || {}, profile);
  const emergencyCheck = checkEmergencySymptoms(
    req.body?.chestPainType === 'typical' || req.body?.chestPainType === 'exertional' ? 'chest pain' : ''
  );

  const record = {
    id: makeId('ra'),
    patientId: req.user.id,
    ...result,
    reviewStatus: 'pending',
    doctorNotes: '',
    reviewedBy: null,
    createdAt: new Date().toISOString(),
  };
  store.riskAssessments.unshift(record);
  persist();
  logAudit(req.user.id, 'patient', 'RUN_PRELIMINARY_RISK', record.id);
  res.status(201).json({ assessment: record, emergencyCheck });
});

// Feature 31: WHO South Asia 10-Year Heart Risk Predictor (Lab & Non-Lab)
router.post('/who-risk', (req, res) => {
  const store = getStore();
  const profile = store.profiles.find((p) => p.userId === req.user.id) || null;
  const result = calculateWho10YearRisk(req.body || {}, profile);
  const record = {
    id: makeId('who'),
    patientId: req.user.id,
    ...result,
    reviewStatus: 'pending',
    doctorNotes: '',
    reviewedBy: null,
    createdAt: new Date().toISOString(),
  };
  store.whoAssessments.unshift(record);
  persist();
  logAudit(req.user.id, 'patient', 'RUN_WHO_10YR_RISK', record.id);
  res.status(201).json({ assessment: record });
});

// Feature 4: Medicines & Adherence Logs
router.get('/medicines', (req, res) => {
  const store = getStore();
  res.json({
    medicines: store.medicines.filter((m) => m.patientId === req.user.id),
    logs: store.medicineLogs.filter((l) => l.patientId === req.user.id),
  });
});

router.post('/medicines', (req, res) => {
  const store = getStore();
  const { name, dosage, frequency = 'Once Daily', times = ['08:00'], foodTiming = 'After Meal', prescribedBy = '', notes = '' } = req.body || {};
  if (!name || !dosage) return res.status(400).json({ error: 'Medicine name and dosage are required.' });
  const med = {
    id: makeId('med'),
    patientId: req.user.id,
    name,
    dosage,
    frequency,
    times: Array.isArray(times) ? times : [times],
    foodTiming,
    prescribedBy: prescribedBy || 'Doctor Prescription',
    active: true,
    notes,
    createdAt: new Date().toISOString(),
  };
  store.medicines.unshift(med);
  persist();
  res.status(201).json({ medicine: med });
});

router.post('/medicines/:id/log', (req, res) => {
  const store = getStore();
  const med = store.medicines.find((m) => m.id === req.params.id && m.patientId === req.user.id);
  if (!med) return res.status(404).json({ error: 'Medicine not found.' });
  const { status = 'taken', time = med.times?.[0] || '08:00', date = new Date().toISOString().slice(0, 10) } = req.body || {};
  const log = {
    id: makeId('ml'),
    patientId: req.user.id,
    medicineId: med.id,
    medicineName: med.name,
    date,
    time,
    status,
    loggedAt: new Date().toISOString(),
  };
  store.medicineLogs.unshift(log);

  // If missed, alert active caregivers who opted in for missed-medicine alerts (Feature 29)
  if (status === 'missed') {
    const cgs = store.caregivers.filter((c) => c.patientId === req.user.id && c.active && c.missedMedicineAlerts);
    for (const cg of cgs) {
      store.notifications.unshift({
        id: makeId('ntf'),
        userId: req.user.id,
        type: 'caregiver-sms-preview',
        title: `Caregiver Alert Sent to ${cg.name} (${cg.relation})`,
        message: `SMS/IVR Preview: "${req.user.name} marked ${med.name} (${time}) as missed on ${date}."`,
        read: false,
        createdAt: new Date().toISOString(),
      });
    }
  }

  persist();
  res.status(201).json({ log });
});

router.delete('/medicines/:id', (req, res) => {
  const store = getStore();
  const idx = store.medicines.findIndex((m) => m.id === req.params.id && m.patientId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Medicine not found.' });
  store.medicines.splice(idx, 1);
  persist();
  res.json({ ok: true });
});

// Features 5 & 6: Appointments & Check-ups
router.get('/doctors', (req, res) => {
  const store = getStore();
  const doctors = store.users.filter((u) => u.role === 'cardiologist').map((d) => ({
    ...sanitizeUser(d),
    availability: store.doctorSlots.filter((s) => s.doctorId === d.id),
  }));
  res.json({ doctors });
});

router.post('/appointments', (req, res) => {
  const store = getStore();
  const { doctorId, date, time, type = 'Consultation', reason = '', notes = '' } = req.body || {};
  if (!doctorId || !date || !time) return res.status(400).json({ error: 'Doctor, date, and time are required.' });
  const requiredEquipment = /ecg/i.test(type) ? 'ECG' : /echo/i.test(type) ? 'Echo' : '';
  const appt = {
    id: makeId('appt'),
    patientId: req.user.id,
    doctorId,
    date,
    time,
    type,
    requiredEquipment,
    status: 'pending',
    reason,
    notes,
    createdAt: new Date().toISOString(),
  };
  store.appointments.unshift(appt);
  store.notifications.unshift({
    id: makeId('ntf'),
    userId: doctorId,
    type: 'appointment',
    title: 'New Appointment Request',
    message: `${req.user.name} requested ${type} on ${date} at ${time}.`,
    read: false,
    createdAt: new Date().toISOString(),
  });
  persist();
  res.status(201).json({ appointment: { ...appt, doctorName: store.users.find((u) => u.id === doctorId)?.name } });
});

router.patch('/appointments/:id', (req, res) => {
  const store = getStore();
  const appt = store.appointments.find((a) => a.id === req.params.id && a.patientId === req.user.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found.' });
  const { status, date, time } = req.body || {};
  if (status && ['cancelled', 'pending', 'confirmed'].includes(status)) appt.status = status;
  if (date) appt.date = date;
  if (time) appt.time = time;
  persist();
  res.json({ appointment: appt });
});

// Feature 8: Recovery & Progress Logs
router.post('/progress', (req, res) => {
  const store = getStore();
  const { systolicBP, diastolicBP, heartRate, cholesterol, weightKg, symptomNote = '', date = new Date().toISOString().slice(0, 10) } = req.body || {};
  const emergencyCheck = checkEmergencySymptoms(symptomNote);
  const log = {
    id: makeId('pl'),
    patientId: req.user.id,
    date,
    systolicBP: systolicBP ? Number(systolicBP) : null,
    diastolicBP: diastolicBP ? Number(diastolicBP) : null,
    heartRate: heartRate ? Number(heartRate) : null,
    cholesterol: cholesterol ? Number(cholesterol) : null,
    weightKg: weightKg ? Number(weightKg) : null,
    symptomNote,
    doctorObservation: '',
  };
  store.progressLogs.push(log);

  // Also update profile vitals with patient-entered trust label
  const profile = store.profiles.find((p) => p.userId === req.user.id);
  if (profile) {
    if (systolicBP) profile.systolicBP = { value: Number(systolicBP), source: 'patient-entered', date };
    if (diastolicBP) profile.diastolicBP = { value: Number(diastolicBP), source: 'patient-entered', date };
    if (heartRate) profile.heartRate = { value: Number(heartRate), source: 'patient-entered', date };
    if (weightKg) {
      profile.weightKg = Number(weightKg);
      if (profile.heightCm) profile.bmi = { value: Number((weightKg / Math.pow(profile.heightCm / 100, 2)).toFixed(1)), source: 'patient-entered', date };
    }
  }
  persist();
  res.status(201).json({ log, emergencyCheck });
});

// Feature 26: Teach-Back Understanding Check
router.post('/teach-back', (req, res) => {
  const store = getStore();
  const { carePlanId, language = 'en', answers = [] } = req.body || {};
  const correctCount = answers.filter((a) => a.correct).length;
  const totalCount = answers.length;
  const missedCount = totalCount - correctCount;
  const needsReExplanation = missedCount > 0;

  const record = {
    id: makeId('tb'),
    patientId: req.user.id,
    carePlanId,
    language,
    answers,
    correctCount,
    totalCount,
    missedCount,
    needsReExplanation,
    checkedAt: new Date().toISOString(),
  };
  store.teachBackChecks.unshift(record);

  if (needsReExplanation) {
    const doc = store.users.find((u) => u.role === 'cardiologist');
    if (doc) {
      store.notifications.unshift({
        id: makeId('ntf'),
        userId: doc.id,
        type: 'teachback',
        title: `Teach-Back Flagged: ${req.user.name}`,
        message: `${missedCount} of ${totalCount} care-plan understanding answers need re-explanation.`,
        read: false,
        createdAt: new Date().toISOString(),
      });
    }
  }
  persist();
  res.status(201).json({ check: record });
});

// Feature 16: Patient Secure Messages
router.get('/messages', (req, res) => {
  const store = getStore();
  res.json({ messages: store.messages.filter((m) => m.patientId === req.user.id) });
});

router.post('/messages', (req, res) => {
  const store = getStore();
  const { doctorId, text } = req.body || {};
  if (!text) return res.status(400).json({ error: 'Message text is required.' });
  const targetDoc = doctorId || store.users.find((u) => u.role === 'cardiologist')?.id;
  const emergencyCheck = checkEmergencySymptoms(text);
  const msg = {
    id: makeId('msg'),
    patientId: req.user.id,
    doctorId: targetDoc,
    senderRole: 'patient',
    senderName: req.user.name,
    text,
    createdAt: new Date().toISOString(),
  };
  store.messages.push(msg);
  persist();
  res.status(201).json({ message: msg, emergencyCheck });
});

// Feature 28: Emergency Heart Card
router.get('/emergency-card', (req, res) => {
  const store = getStore();
  const card = store.emergencyCards.find((c) => c.patientId === req.user.id) || {
    patientId: req.user.id,
    active: true,
    token: `CG-HEART-${req.user.id.toUpperCase()}`,
    showMedicines: true,
    showAllergies: true,
    showConditions: true,
    showEmergencyContact: true,
    showLastECG: true,
    updatedAt: new Date().toISOString(),
  };
  const profile = store.profiles.find((p) => p.userId === req.user.id);
  const medicines = store.medicines.filter((m) => m.patientId === req.user.id && m.active);
  const lastECG = store.reports
    .filter((r) => r.patientId === req.user.id && r.category === 'ECG' && r.ocrStatus === 'doctor-verified')
    .sort((a, b) => new Date(b.reportDate) - new Date(a.reportDate))[0] || null;
  res.json({
    card,
    payload: {
      name: req.user.name,
      bloodGroup: profile?.bloodGroup || '—',
      medicines: card.showMedicines ? medicines.map((m) => `${m.name} (${m.dosage})`) : ['Hidden by patient'],
      allergies: card.showAllergies ? profile?.allergies || [] : ['Hidden by patient'],
      conditions: card.showConditions ? profile?.conditions || [] : ['Hidden by patient'],
      emergencyContact: card.showEmergencyContact ? profile?.emergencyContact : null,
      lastVerifiedECG: card.showLastECG ? lastECG?.reportDate || 'None verified yet' : 'Hidden by patient',
    },
  });
});

router.put('/emergency-card', (req, res) => {
  const store = getStore();
  let card = store.emergencyCards.find((c) => c.patientId === req.user.id);
  if (!card) {
    card = { patientId: req.user.id, token: `CG-HEART-${req.user.id.toUpperCase()}` };
    store.emergencyCards.push(card);
  }
  ['active', 'showMedicines', 'showAllergies', 'showConditions', 'showEmergencyContact', 'showLastECG'].forEach((k) => {
    if (typeof req.body[k] === 'boolean') card[k] = req.body[k];
  });
  if (req.body.regenerateToken) {
    card.token = `CG-HEART-${Date.now().toString(36).toUpperCase()}`;
  }
  card.updatedAt = new Date().toISOString();
  persist();
  res.json({ card });
});

// Feature 29: Family Caregiver Circle
router.get('/caregivers', (req, res) => {
  const store = getStore();
  res.json({ caregivers: store.caregivers.filter((c) => c.patientId === req.user.id) });
});

router.post('/caregivers', (req, res) => {
  const store = getStore();
  const { name, relation, phone, missedMedicineAlerts = true, appointmentAlerts = true } = req.body || {};
  if (!name || !phone) return res.status(400).json({ error: 'Name and phone are required.' });
  const cg = {
    id: makeId('cg'),
    patientId: req.user.id,
    name,
    relation: relation || 'Family Member',
    phone,
    missedMedicineAlerts: Boolean(missedMedicineAlerts),
    appointmentAlerts: Boolean(appointmentAlerts),
    active: true,
    consentDate: new Date().toISOString().slice(0, 10),
  };
  store.caregivers.unshift(cg);
  persist();
  res.status(201).json({ caregiver: cg });
});

router.patch('/caregivers/:id', (req, res) => {
  const store = getStore();
  const cg = store.caregivers.find((c) => c.id === req.params.id && c.patientId === req.user.id);
  if (!cg) return res.status(404).json({ error: 'Caregiver not found.' });
  ['active', 'missedMedicineAlerts', 'appointmentAlerts'].forEach((k) => {
    if (typeof req.body[k] === 'boolean') cg[k] = req.body[k];
  });
  persist();
  res.json({ caregiver: cg });
});

router.delete('/caregivers/:id', (req, res) => {
  const store = getStore();
  const idx = store.caregivers.findIndex((c) => c.id === req.params.id && c.patientId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Caregiver not found.' });
  store.caregivers.splice(idx, 1);
  persist();
  res.json({ ok: true });
});

module.exports = router;
