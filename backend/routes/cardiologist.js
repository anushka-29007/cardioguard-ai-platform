const express = require('express');
const { getStore, persist, makeId } = require('../config/db');
const { authenticate, authorize, logAudit, sanitizeUser } = require('../middleware/auth');
const { classifyHospitalIssue, buildCareLinkAlerts, computeCareGapRadar } = require('../services/careLinkEngine');
const { runDataQualityCheck } = require('../services/safetyEngine');

const router = express.Router();
router.use(authenticate, authorize('cardiologist'));

// Dashboard overview + Care-Gap Radar
router.get('/overview', (req, res) => {
  const store = getStore();
  const patients = store.users.filter((u) => u.role === 'patient').map((p) => {
    const profile = store.profiles.find((pr) => pr.userId === p.id) || null;
    const reports = store.reports.filter((r) => r.patientId === p.id && r.sharedWithDoctor);
    const risks = store.riskAssessments.filter((r) => r.patientId === p.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const whoRisks = store.whoAssessments.filter((r) => r.patientId === p.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return {
      ...sanitizeUser(p),
      profile,
      dataQuality: runDataQualityCheck(profile, reports),
      reportsCount: reports.length,
      latestRisk: risks[0] || null,
      latestWho: whoRisks[0] || null,
    };
  });

  const careGapRadar = computeCareGapRadar(store, req.user.id);
  const appointments = store.appointments.map((a) => ({
    ...a,
    patientName: store.users.find((u) => u.id === a.patientId)?.name || 'Patient',
    patientVillage: store.users.find((u) => u.id === a.patientId)?.village || '—',
  }));
  const issues = store.issues;
  const equipment = store.equipment;
  const careLinkAlerts = store.careLinkAlerts;
  const teachBackFlagged = store.teachBackChecks.filter((t) => t.needsReExplanation).map((t) => ({
    ...t,
    patientName: store.users.find((u) => u.id === t.patientId)?.name || 'Patient',
  }));

  res.json({
    patients,
    careGapRadar,
    appointments,
    doctorSlots: store.doctorSlots.filter((s) => s.doctorId === req.user.id),
    issues,
    equipment,
    careLinkAlerts,
    teachBackFlagged,
    notifications: store.notifications.filter((n) => n.userId === req.user.id),
  });
});

// Single patient complete clinical view (Feature 12)
router.get('/patients/:id', (req, res) => {
  const store = getStore();
  const patient = store.users.find((u) => u.id === req.params.id && u.role === 'patient');
  if (!patient) return res.status(404).json({ error: 'Patient not found.' });
  const profile = store.profiles.find((p) => p.userId === patient.id) || null;
  const reports = store.reports.filter((r) => r.patientId === patient.id && r.sharedWithDoctor);
  res.json({
    patient: sanitizeUser(patient),
    profile,
    dataQuality: runDataQualityCheck(profile, reports),
    reports,
    riskAssessments: store.riskAssessments.filter((r) => r.patientId === patient.id),
    whoAssessments: store.whoAssessments.filter((r) => r.patientId === patient.id),
    medicines: store.medicines.filter((m) => m.patientId === patient.id),
    medicineLogs: store.medicineLogs.filter((l) => l.patientId === patient.id),
    appointments: store.appointments.filter((a) => a.patientId === patient.id),
    checkups: store.checkups.filter((c) => c.patientId === patient.id),
    progressLogs: store.progressLogs.filter((l) => l.patientId === patient.id).sort((a, b) => new Date(a.date) - new Date(b.date)),
    carePlans: store.carePlans.filter((cp) => cp.patientId === patient.id),
    teachBackChecks: store.teachBackChecks.filter((tb) => tb.patientId === patient.id),
    messages: store.messages.filter((m) => m.patientId === patient.id),
  });
});

// Feature 13: Verify / correct OCR-extracted report values (sets Trust Label to doctor-verified!)
router.patch('/reports/:id/verify', (req, res) => {
  const store = getStore();
  const report = store.reports.find((r) => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found.' });
  const today = new Date().toISOString().slice(0, 10);

  if (Array.isArray(req.body.extractedValues)) {
    report.extractedValues = req.body.extractedValues.map((ev) => ({
      ...ev,
      source: 'doctor-verified',
      unclear: false,
      verifiedBy: req.user.name,
      verifiedDate: today,
    }));
  } else {
    report.extractedValues = (report.extractedValues || []).map((ev) => ({
      ...ev,
      source: 'doctor-verified',
      unclear: false,
      verifiedBy: req.user.name,
      verifiedDate: today,
    }));
  }
  report.ocrStatus = 'doctor-verified';
  report.verifiedByDoctor = req.user.name;
  if (req.body.notes) report.notes = req.body.notes;

  // Sync verified values directly into the patient profile with doctor-verified Trust Label!
  const profile = store.profiles.find((p) => p.userId === report.patientId);
  if (profile) {
    for (const ev of report.extractedValues) {
      if (['systolicBP', 'diastolicBP', 'cholesterol', 'hdl', 'ldl', 'fastingGlucose', 'heartRate'].includes(ev.field)) {
        profile[ev.field] = {
          value: Number(ev.value),
          source: 'doctor-verified',
          date: report.reportDate || today,
          verifiedBy: req.user.name,
        };
      }
    }
  }

  store.notifications.unshift({
    id: makeId('ntf'),
    userId: report.patientId,
    type: 'verified',
    title: 'Report Verified by Cardiologist',
    message: `${req.user.name} verified your "${report.title}". Values now carry the Doctor-Verified trust badge.`,
    read: false,
    createdAt: new Date().toISOString(),
  });

  persist();
  logAudit(req.user.id, 'cardiologist', 'VERIFY_REPORT', report.id);
  res.json({ report });
});

// Feature 13: Approve, modify or reject AI risk assessment (both Feature 3 & Feature 31 WHO 10-yr)
router.patch('/risk-assessments/:id/review', (req, res) => {
  const store = getStore();
  let rec = store.riskAssessments.find((r) => r.id === req.params.id);
  if (!rec) rec = store.whoAssessments.find((r) => r.id === req.params.id);
  if (!rec) return res.status(404).json({ error: 'Assessment not found.' });

  const { reviewStatus, doctorNotes = '', overrideCategory } = req.body || {};
  if (!['approved', 'modified', 'rejected'].includes(reviewStatus)) {
    return res.status(400).json({ error: 'reviewStatus must be approved, modified, or rejected.' });
  }
  rec.reviewStatus = reviewStatus;
  rec.doctorNotes = doctorNotes;
  if (overrideCategory && reviewStatus === 'modified') rec.category = overrideCategory;
  rec.reviewedBy = req.user.name;
  rec.reviewedAt = new Date().toISOString().slice(0, 10);

  store.notifications.unshift({
    id: makeId('ntf'),
    userId: rec.patientId,
    type: 'risk-review',
    title: `AI Assessment ${reviewStatus.toUpperCase()} by Doctor`,
    message: `${req.user.name} reviewed your risk assessment. ${doctorNotes ? `Note: ${doctorNotes}` : ''}`,
    read: false,
    createdAt: new Date().toISOString(),
  });

  persist();
  logAudit(req.user.id, 'cardiologist', 'REVIEW_AI_RISK', `${rec.id}:${reviewStatus}`);
  res.json({ assessment: rec });
});

// Feature 14: Manage appointments & slots
router.patch('/appointments/:id', (req, res) => {
  const store = getStore();
  const appt = store.appointments.find((a) => a.id === req.params.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found.' });
  const { status, date, time, notes } = req.body || {};
  if (status) appt.status = status;
  if (date) appt.date = date;
  if (time) appt.time = time;
  if (notes !== undefined) appt.notes = notes;
  store.notifications.unshift({
    id: makeId('ntf'),
    userId: appt.patientId,
    type: 'appointment',
    title: `Appointment ${appt.status.toUpperCase()}`,
    message: `${appt.type} on ${appt.date} at ${appt.time} — updated by ${req.user.name}.`,
    read: false,
    createdAt: new Date().toISOString(),
  });
  persist();
  res.json({ appointment: appt });
});

router.post('/slots', (req, res) => {
  const store = getStore();
  const { date, slots = [] } = req.body || {};
  if (!date || !Array.isArray(slots)) return res.status(400).json({ error: 'Date and slots array required.' });
  let existing = store.doctorSlots.find((s) => s.doctorId === req.user.id && s.date === date);
  if (existing) existing.slots = slots;
  else {
    existing = { id: makeId('slot'), doctorId: req.user.id, date, slots };
    store.doctorSlots.push(existing);
  }
  persist();
  res.json({ slot: existing });
});

// Feature 15: Create / update patient care plan & schedule check-up
router.post('/care-plans', (req, res) => {
  const store = getStore();
  const { patientId, title, observations = '', dietGuidance = [], exerciseGuidance = [], precautions = [], followUpDate } = req.body || {};
  if (!patientId || !title) return res.status(400).json({ error: 'patientId and title are required.' });
  const cp = {
    id: makeId('cp'),
    patientId,
    doctorId: req.user.id,
    doctorName: req.user.name,
    title,
    observations,
    dietGuidance: Array.isArray(dietGuidance) ? dietGuidance : dietGuidance.split('\n').filter(Boolean),
    exerciseGuidance: Array.isArray(exerciseGuidance) ? exerciseGuidance : exerciseGuidance.split('\n').filter(Boolean),
    precautions: Array.isArray(precautions) ? precautions : precautions.split('\n').filter(Boolean),
    followUpDate: followUpDate || '',
    status: 'active',
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  store.carePlans.unshift(cp);

  if (followUpDate) {
    store.checkups.unshift({
      id: makeId('chk'),
      patientId,
      doctorId: req.user.id,
      title: `Follow-up: ${title}`,
      dueDate: followUpDate,
      status: 'upcoming',
      notes: observations || 'Doctor-recommended follow-up check-up.',
    });
  }

  store.notifications.unshift({
    id: makeId('ntf'),
    userId: patientId,
    type: 'careplan',
    title: 'New Doctor-Approved Care Plan',
    message: `${req.user.name} added "${title}". Please complete the quick Teach-Back check to confirm understanding.`,
    read: false,
    createdAt: new Date().toISOString(),
  });

  persist();
  res.status(201).json({ carePlan: cp });
});

// Feature 16: Secure patient messaging
router.post('/messages', (req, res) => {
  const store = getStore();
  const { patientId, text } = req.body || {};
  if (!patientId || !text) return res.status(400).json({ error: 'patientId and text required.' });
  const msg = {
    id: makeId('msg'),
    patientId,
    doctorId: req.user.id,
    senderRole: 'cardiologist',
    senderName: req.user.name,
    text,
    createdAt: new Date().toISOString(),
  };
  store.messages.push(msg);
  persist();
  res.status(201).json({ message: msg });
});

// Resolve Teach-Back flag after re-explaining
router.patch('/teach-back/:id/resolve', (req, res) => {
  const store = getStore();
  const tb = store.teachBackChecks.find((t) => t.id === req.params.id);
  if (!tb) return res.status(404).json({ error: 'Teach-back entry not found.' });
  tb.needsReExplanation = false;
  tb.resolvedBy = req.user.name;
  tb.resolvedAt = new Date().toISOString();
  persist();
  res.json({ teachBack: tb });
});

// Feature 18 + Feature 23: Cardiologist reports hospital equipment issue → auto-triggers CareLink!
router.post('/issues', (req, res) => {
  const store = getStore();
  const { equipmentId, category, priority, description = '' } = req.body || {};
  if (!description) return res.status(400).json({ error: 'Please describe the issue.' });
  const equipment = store.equipment.find((e) => e.id === equipmentId) || null;
  const nlp = classifyHospitalIssue(description, store.issues, equipment?.name || '');

  const issue = {
    id: makeId('iss'),
    ticketCode: `CG-TKT-${Math.floor(1050 + Math.random() * 8900)}`,
    reportedBy: req.user.id,
    reportedByName: req.user.name,
    equipmentId: equipment?.id || null,
    equipmentName: equipment?.name || category || 'Hospital System',
    category: category || nlp.aiCategory,
    aiCategory: nlp.aiCategory,
    priority: priority || nlp.aiSuggestedPriority,
    aiSuggestedPriority: nlp.aiSuggestedPriority,
    description,
    status: 'pending',
    assignedTo: 'Unassigned',
    resolutionNotes: '',
    repeatCount: nlp.repeatCount,
    createdAt: new Date().toISOString(),
  };
  store.issues.unshift(issue);

  let careLinkAlerts = [];
  if (equipment && (nlp.aiSuggestedPriority === 'Critical' || nlp.aiSuggestedPriority === 'High' || /down|failed|broken|unavailable/i.test(description))) {
    equipment.status = 'down';
    careLinkAlerts = buildCareLinkAlerts(store, issue, equipment, makeId);
  }

  persist();
  logAudit(req.user.id, 'cardiologist', 'REPORT_ISSUE', issue.ticketCode);
  res.status(201).json({ issue, careLinkAlerts, nlp });
});

// Feature 23: Cardiologist approves CareLink reschedule / alternate facility alert
router.patch('/carelink/:id/approve', (req, res) => {
  const store = getStore();
  const alert = store.careLinkAlerts.find((c) => c.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'CareLink alert not found.' });
  const { action = 'reschedule', note = '' } = req.body || {};

  alert.staffApproved = true;
  alert.patientNotified = true;
  alert.status = 'approved-notified';
  alert.approvedBy = req.user.name;
  alert.approvedAction = action;
  alert.approvedAt = new Date().toISOString();

  const appt = store.appointments.find((a) => a.id === alert.appointmentId);
  if (appt) {
    appt.status = 'reschedule-suggested';
    appt.notes = action === 'alternate'
      ? `CareLink: Shifted to ${alert.alternateFacility}. ${note}`
      : `CareLink: Suggested reschedule to ${alert.suggestedSlot}. ${note}`;
  }

  store.notifications.unshift({
    id: makeId('ntf'),
    userId: alert.patientId,
    type: 'carelink',
    title: `Important: Update to Your ${alert.appointmentType} Before You Travel`,
    message:
      action === 'alternate'
        ? `${alert.equipmentName} is under repair. Please visit ${alert.alternateFacility} instead. Approved by ${req.user.name}.`
        : `${alert.equipmentName} is under repair. Your appointment is suggested to move to ${alert.suggestedSlot} so you avoid a wasted trip. Approved by ${req.user.name}.`,
    read: false,
    createdAt: new Date().toISOString(),
  });

  persist();
  res.json({ alert });
});

module.exports = router;
