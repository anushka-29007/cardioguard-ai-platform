import React, { useState } from 'react';
import { Wrench, AlertTriangle, Plus } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';

export default function ReportIssueTab({ equipment = [], issues = [], onRefresh }) {
  const { notify } = useApp();
  const [form, setForm] = useState({
    equipmentId: equipment[0]?.id || '',
    category: 'ECG Machine Failure',
    priority: 'High',
    description: '',
  });
  const [result, setResult] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/cardiologist/issues', { method: 'POST', body: form });
      setResult(res);
      notify(
        res.careLinkAlerts?.length > 0
          ? `Ticket ${res.issue.ticketCode} created! CareLink found ${res.careLinkAlerts.length} affected appointment(s).`
          : `Ticket ${res.issue.ticketCode} sent to Hospital Admin.`,
        res.careLinkAlerts?.length > 0 ? 'warning' : 'success'
      );
      setForm({ ...form, description: '' });
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="grid-2" style={{ alignItems: 'start' }}>
      <form className="card" onSubmit={submit}>
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <Wrench size={18} style={{ color: 'var(--primary)' }} /> Report Hospital Equipment / System Issue
            </h3>
            <p className="card-subtitle">
              Reporting ECG or Echo downtime automatically triggers <strong>CareLink</strong> to identify impacted patients!
            </p>
          </div>
        </div>
        <div className="flex" style={{ flexDirection: 'column', gap: 12 }}>
          <div className="field">
            <label>Affected Equipment</label>
            <select className="select" value={form.equipmentId} onChange={(e) => setForm({ ...form, equipmentId: e.target.value })}>
              {equipment.map((eq) => (
                <option key={eq.id} value={eq.id}>{eq.name} ({eq.location}) — {eq.status}</option>
              ))}
              <option value="">General Software / Other</option>
            </select>
          </div>
          <div className="grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label>Category</label>
              <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option>ECG Machine Failure</option>
                <option>Echo / Diagnostic Malfunction</option>
                <option>Medical Equipment Malfunction</option>
                <option>Hospital Software / System Error</option>
                <option>Diagnostic Unavailability</option>
              </select>
            </div>
            <div className="field">
              <label>Priority</label>
              <select className="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label>Issue Description</label>
            <textarea
              className="textarea"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g. Echo Scanner probe stopped working — down for today's appointments."
            />
          </div>
          <button type="submit" className="btn btn-primary w-full">
            <Plus size={15} /> Create Support Ticket & Run CareLink
          </button>
        </div>

        {result && (
          <div className="alert alert-warning mt-3">
            <AlertTriangle size={17} style={{ flexShrink: 0 }} />
            <div className="text-xs">
              <strong>{result.issue.ticketCode}</strong> categorized by AI as <strong>{result.nlp?.aiCategory}</strong> (Suggested: {result.nlp?.aiSuggestedPriority}, Repeat count: {result.nlp?.repeatCount}).
              {result.careLinkAlerts?.length > 0 && (
                <div className="mt-1"><strong>CareLink alerted {result.careLinkAlerts.length} dependent appointment(s)!</strong></div>
              )}
            </div>
          </div>
        )}
      </form>

      <div className="card">
        <h3 className="card-title mb-3">Reported Issues & Resolution Status</h3>
        <div className="flex" style={{ flexDirection: 'column', gap: 10 }}>
          {issues.map((iss) => (
            <div key={iss.id} className="card-soft">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <strong>{iss.ticketCode} · {iss.equipmentName}</strong>
                <span className={`badge ${iss.status === 'resolved' ? 'badge-emerald' : iss.status === 'in-progress' ? 'badge-amber' : 'badge-rose'}`}>
                  {iss.status}
                </span>
              </div>
              <p className="text-sm text-muted" style={{ margin: '4px 0' }}>{iss.description}</p>
              <div className="text-xs text-muted">
                Priority: <strong>{iss.priority}</strong> · Assigned: {iss.assignedTo} {iss.resolutionNotes ? `· Note: ${iss.resolutionNotes}` : ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
