/**
 * Feature 18: NLP Hospital Issue Categorizer & Priority Suggester
 * Feature 23: CareLink — Equipment-to-Patient Impact Alerts (Flagship Innovation)
 * Feature 25: Care-Gap Radar — Transparent Rule-Based Follow-up List
 */

function classifyHospitalIssue(description = '', existingIssues = [], equipmentName = '') {
  const txt = `${description} ${equipmentName}`.toLowerCase();

  let aiCategory = 'General Maintenance';
  if (/ecg|electrocardiogram|lead|trace|strip/.test(txt)) aiCategory = 'ECG Machine Failure';
  else if (/echo|ultrasound|probe|doppler|transducer/.test(txt)) aiCategory = 'Echo / Diagnostic Malfunction';
  else if (/bp|monitor|oximeter|defibrillator|ventilator|sensor/.test(txt)) aiCategory = 'Medical Equipment Malfunction';
  else if (/software|portal|login|crash|server|error|network|sync/.test(txt)) aiCategory = 'Hospital Software / System Error';
  else if (/unavailable|shortage|stock|calibration|out of service/.test(txt)) aiCategory = 'Diagnostic Unavailability';

  let aiSuggestedPriority = 'Medium';
  if (/down|failed|not working|stopped|fire|shock|defibrillator|urgent|critical|completely/.test(txt)) {
    aiSuggestedPriority = 'Critical';
  } else if (/ecg|echo|malfunction|broken|no power|unreadable|error|outage/.test(txt)) {
    aiSuggestedPriority = 'High';
  } else if (/minor|slow|cosmetic|label|cable/.test(txt)) {
    aiSuggestedPriority = 'Low';
  }

  // Repeat-issue detection
  const recentSame = existingIssues.filter(
    (i) =>
      (equipmentName && i.equipmentName?.toLowerCase() === equipmentName.toLowerCase()) ||
      i.aiCategory === aiCategory
  );
  const repeatCount = recentSame.length + 1;

  if (repeatCount >= 3 && aiSuggestedPriority !== 'Critical') {
    aiSuggestedPriority = 'High';
  }

  return { aiCategory, aiSuggestedPriority, repeatCount };
}

/**
 * CareLink: Find all upcoming confirmed/pending appointments that depend on the reported equipment.
 * IMPORTANT (Privacy): Admin view receives appointment impact (alias, slot, type), NOT clinical records!
 */
function buildCareLinkAlerts(store, issue, equipment, makeId) {
  const affected = [];
  if (!equipment) return affected;

  const matchingAppointments = store.appointments.filter((a) => {
    if (a.status === 'cancelled' || a.status === 'completed') return false;
    const eqMatch = a.requiredEquipment && a.requiredEquipment.toLowerCase() === equipment.type.toLowerCase();
    const typeMatch =
      (equipment.type === 'ECG' && /ecg/i.test(a.type)) ||
      (equipment.type === 'Echo' && /echo/i.test(a.type)) ||
      (equipment.type === 'StressTest' && /stress|tmt/i.test(a.type));
    return eqMatch || typeMatch;
  });

  const alternateFacilities = {
    ECG: 'District Rural Heart Centre — Unit B (12 km) / Backup ECG Machine #2',
    Echo: 'Sahyadri Cardiac Imaging Wing — Room 204 (Partner Facility)',
    StressTest: 'City Heart Care Pavilion — Diagnostics Desk B',
    Monitor: 'OPD Cardiac Observation Bay #2',
  };

  for (const appt of matchingAppointments) {
    // Avoid duplicates for the same issue + appointment
    const exists = store.careLinkAlerts.find((cl) => cl.issueId === issue.id && cl.appointmentId === appt.id);
    if (exists) continue;

    const patient = store.users.find((u) => u.id === appt.patientId);
    const doctor = store.users.find((u) => u.id === appt.doctorId);

    // Suggest next day slot
    const nextDate = new Date(appt.date);
    nextDate.setDate(nextDate.getDate() + 2);
    const suggestedSlot = `${nextDate.toISOString().slice(0, 10)} at ${appt.time}`;

    const alert = {
      id: makeId('cl'),
      issueId: issue.id,
      ticketCode: issue.ticketCode,
      equipmentId: equipment.id,
      equipmentName: equipment.name,
      equipmentType: equipment.type,
      appointmentId: appt.id,
      patientId: appt.patientId,
      // Privacy-safe alias exposed to Admin (NO clinical diagnosis/reports!)
      patientAlias: patient ? `${patient.name.split(' ')[0]} (${patient.village || 'OPD'})` : 'Patient',
      doctorId: appt.doctorId,
      doctorName: doctor?.name || 'Assigned Cardiologist',
      appointmentDate: appt.date,
      appointmentTime: appt.time,
      appointmentType: appt.type,
      suggestedSlot,
      alternateFacility: alternateFacilities[equipment.type] || 'Alternate OPD Diagnostics Room',
      staffApproved: false,
      patientNotified: false,
      status: 'awaiting-approval',
      createdAt: new Date().toISOString(),
    };

    store.careLinkAlerts.unshift(alert);
    affected.push(alert);

    // Notify cardiologist
    store.notifications.unshift({
      id: makeId('ntf'),
      userId: appt.doctorId,
      type: 'carelink',
      title: `CareLink Alert: ${equipment.name} down`,
      message: `Impacts ${appt.type} on ${appt.date} at ${appt.time}. Review & approve patient reschedule.`,
      read: false,
      createdAt: new Date().toISOString(),
    });
  }

  return affected;
}

/**
 * Care-Gap Radar: transparent rule-based follow-up prioritization list for cardiologists.
 */
function computeCareGapRadar(store, doctorId) {
  const patients = store.users.filter((u) => u.role === 'patient');
  const results = [];

  for (const patient of patients) {
    const reasons = [];
    let urgencyScore = 0;

    // 1. Missed medicines
    const missedLogs = store.medicineLogs.filter((l) => l.patientId === patient.id && l.status === 'missed');
    if (missedLogs.length > 0) {
      reasons.push({
        type: 'missed-medicine',
        label: `${missedLogs.length} missed medicine dose${missedLogs.length > 1 ? 's' : ''}`,
        detail: missedLogs[0].medicineName || 'Check adherence log',
      });
      urgencyScore += missedLogs.length * 18;
    }

    // 2. Overdue check-ups
    const overdueCheckups = store.checkups.filter(
      (c) => c.patientId === patient.id && c.status !== 'completed' && new Date(c.dueDate) < new Date()
    );
    if (overdueCheckups.length > 0) {
      reasons.push({
        type: 'overdue-checkup',
        label: `${overdueCheckups.length} overdue check-up${overdueCheckups.length > 1 ? 's' : ''}`,
        detail: overdueCheckups[0].title,
      });
      urgencyScore += 28;
    }

    // 3. Logging silence (> 7 days since last progress log)
    const pLogs = store.progressLogs
      .filter((l) => l.patientId === patient.id)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    const daysSinceLog = pLogs.length
      ? Math.floor((Date.now() - new Date(pLogs[0].date).getTime()) / (24 * 60 * 60 * 1000))
      : 99;
    if (daysSinceLog > 7) {
      reasons.push({
        type: 'logging-silence',
        label: pLogs.length ? `No log for ${daysSinceLog} days` : 'No symptom logs yet',
        detail: 'Follow-up wellness check recommended',
      });
      urgencyScore += 15;
    }

    // 4. Flagged Teach-Back understanding check
    const flaggedTeachBack = store.teachBackChecks.filter(
      (tb) => tb.patientId === patient.id && tb.needsReExplanation
    );
    if (flaggedTeachBack.length > 0) {
      reasons.push({
        type: 'teachback-flagged',
        label: 'Teach-back needs re-explanation',
        detail: `Patient unsure about ${flaggedTeachBack[0].missedCount || 1} care-plan instruction(s)`,
      });
      urgencyScore += 24;
    }

    // 5. Pending AI risk review or High risk
    const unreviewedRisk = store.riskAssessments.find(
      (r) => r.patientId === patient.id && r.reviewStatus === 'pending'
    );
    if (unreviewedRisk) {
      reasons.push({
        type: 'ai-review-pending',
        label: `Unreviewed AI assessment (${unreviewedRisk.category})`,
        detail: 'Awaiting cardiologist validation',
      });
      urgencyScore += unreviewedRisk.category === 'High' ? 30 : 12;
    }

    // 6. Missed appointment
    const missedAppt = store.appointments.find((a) => a.patientId === patient.id && a.status === 'missed');
    if (missedAppt) {
      reasons.push({
        type: 'missed-appointment',
        label: `Missed ${missedAppt.type} (${missedAppt.date})`,
        detail: 'Rebooking outreach advised',
      });
      urgencyScore += 25;
    }

    // 7. Non-urgent reported symptom note
    const profile = store.profiles.find((p) => p.userId === patient.id);
    if (profile?.currentSymptoms?.length > 0) {
      reasons.push({
        type: 'symptoms',
        label: `Symptoms: ${profile.currentSymptoms.join(', ')}`,
        detail: 'Note: Urgent symptoms bypass Radar and trigger immediate 108 alert.',
      });
      urgencyScore += 16;
    }

    if (reasons.length > 0) {
      results.push({
        patientId: patient.id,
        patientName: patient.name,
        village: patient.village || '—',
        preferredLanguage: patient.preferredLanguage,
        phone: patient.phone,
        urgencyScore: Math.min(100, urgencyScore),
        priority: urgencyScore >= 55 ? 'High' : urgencyScore >= 30 ? 'Medium' : 'Routine',
        reasons,
        lastLogDate: pLogs[0]?.date || null,
      });
    }
  }

  results.sort((a, b) => b.urgencyScore - a.urgencyScore);
  return results;
}

module.exports = { classifyHospitalIssue, buildCareLinkAlerts, computeCareGapRadar };
