const express = require('express');
const { getStore, persist, makeId } = require('../config/db');
const { authenticate, authorize, logAudit, sanitizeUser } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('admin'));

// Admin Dashboard Overview — PRIVACY ENFORCED:
// Admins see operational tickets, CareLink appointment impact aliases, equipment status, and role counts.
// They DO NOT see clinical patient records, diagnoses, or uploaded medical reports!
router.get('/overview', (req, res) => {
  const store = getStore();
  const issues = store.issues;
  const equipment = store.equipment;
  const users = store.users.map(sanitizeUser);

  // Strip patientId/clinical context from CareLink before sending to Admin!
  const careLinkAlerts = store.careLinkAlerts.map((cl) => ({
    id: cl.id,
    issueId: cl.issueId,
    ticketCode: cl.ticketCode,
    equipmentName: cl.equipmentName,
    equipmentType: cl.equipmentType,
    patientAlias: cl.patientAlias,
    doctorName: cl.doctorName,
    appointmentDate: cl.appointmentDate,
    appointmentTime: cl.appointmentTime,
    appointmentType: cl.appointmentType,
    suggestedSlot: cl.suggestedSlot,
    alternateFacility: cl.alternateFacility,
    staffApproved: cl.staffApproved,
    patientNotified: cl.patientNotified,
    status: cl.status,
    approvedBy: cl.approvedBy,
    approvedAction: cl.approvedAction,
  }));

  const stats = {
    totalIssues: issues.length,
    pendingIssues: issues.filter((i) => i.status === 'pending').length,
    inProgressIssues: issues.filter((i) => i.status === 'in-progress').length,
    resolvedIssues: issues.filter((i) => i.status === 'resolved').length,
    equipmentDown: equipment.filter((e) => e.status === 'down').length,
    equipmentOperational: equipment.filter((e) => e.status === 'operational').length,
    affectedAppointments: careLinkAlerts.filter((c) => c.status === 'awaiting-approval').length,
    patientsCount: users.filter((u) => u.role === 'patient').length,
    doctorsCount: users.filter((u) => u.role === 'cardiologist').length,
  };

  res.json({
    stats,
    issues,
    equipment,
    careLinkAlerts,
    users,
    auditLogs: store.auditLogs.slice(0, 40),
  });
});

// Update hospital issue ticket status (Feature 18)
router.patch('/issues/:id', (req, res) => {
  const store = getStore();
  const issue = store.issues.find((i) => i.id === req.params.id);
  if (!issue) return res.status(404).json({ error: 'Issue not found.' });

  const { status, assignedTo, priority, resolutionNotes } = req.body || {};
  if (status && ['pending', 'in-progress', 'resolved'].includes(status)) issue.status = status;
  if (assignedTo !== undefined) issue.assignedTo = assignedTo;
  if (priority && ['Low', 'Medium', 'High', 'Critical'].includes(priority)) issue.priority = priority;
  if (resolutionNotes !== undefined) issue.resolutionNotes = resolutionNotes;
  issue.updatedAt = new Date().toISOString();

  // If resolved, restore equipment operational status and resolve linked CareLink alerts
  if (issue.status === 'resolved' && issue.equipmentId) {
    const eq = store.equipment.find((e) => e.id === issue.equipmentId);
    if (eq) eq.status = 'operational';
    for (const cl of store.careLinkAlerts.filter((c) => c.issueId === issue.id)) {
      if (cl.status !== 'resolved') cl.status = 'resolved';
    }
  }

  // Notify reporting doctor
  if (issue.reportedBy) {
    store.notifications.unshift({
      id: makeId('ntf'),
      userId: issue.reportedBy,
      type: 'issue',
      title: `Ticket ${issue.ticketCode} → ${issue.status.toUpperCase()}`,
      message: `${issue.equipmentName}: ${resolutionNotes || 'Updated by hospital maintenance team.'}`,
      read: false,
      createdAt: new Date().toISOString(),
    });
  }

  persist();
  logAudit(req.user.id, 'admin', 'UPDATE_ISSUE', `${issue.ticketCode}:${issue.status}`);
  res.json({ issue });
});

// Approve CareLink notification (staff approval step, privacy-safe!)
router.patch('/carelink/:id/approve', (req, res) => {
  const store = getStore();
  const alert = store.careLinkAlerts.find((c) => c.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'CareLink alert not found.' });
  const { action = 'reschedule' } = req.body || {};

  alert.staffApproved = true;
  alert.patientNotified = true;
  alert.status = 'approved-notified';
  alert.approvedBy = `${req.user.name} (Hospital Admin)`;
  alert.approvedAction = action;
  alert.approvedAt = new Date().toISOString();

  const appt = store.appointments.find((a) => a.id === alert.appointmentId);
  if (appt) {
    appt.status = 'reschedule-suggested';
    appt.notes = action === 'alternate'
      ? `CareLink: Shifted to ${alert.alternateFacility}`
      : `CareLink: Suggested reschedule to ${alert.suggestedSlot}`;
  }

  store.notifications.unshift({
    id: makeId('ntf'),
    userId: alert.patientId,
    type: 'carelink',
    title: `Pre-Travel Notice: ${alert.appointmentType} Update`,
    message:
      action === 'alternate'
        ? `${alert.equipmentName} is under maintenance. Alternate facility arranged: ${alert.alternateFacility}.`
        : `${alert.equipmentName} is under maintenance. Suggested reschedule: ${alert.suggestedSlot}. Please confirm before travelling.`,
    read: false,
    createdAt: new Date().toISOString(),
  });

  persist();
  logAudit(req.user.id, 'admin', 'APPROVE_CARELINK', alert.id);
  res.json({ alert });
});

module.exports = router;
