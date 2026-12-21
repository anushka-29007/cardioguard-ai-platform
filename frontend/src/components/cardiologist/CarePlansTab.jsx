import React, { useEffect, useState, useCallback } from 'react';
import { FileHeart, Send, Printer, MessageSquare } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';

export default function CarePlansTab({ patients = [], selectedPatientId, onSelectPatient, onRefresh }) {
  const { notify } = useApp();
  const [detail, setDetail] = useState(null);
  const [msgText, setMsgText] = useState('');
  const [planForm, setPlanForm] = useState({
    title: 'Heart Protection & Follow-Up Plan',
    observations: '',
    dietGuidance: 'Limit salt below 5g/day; avoid pickles & papad.\nPrefer seasonal vegetables, dals, whole grains.',
    exerciseGuidance: '25 minutes gentle walking 5 days/week (stop if breathless).',
    precautions: 'Take prescribed BP medicine daily.\nCall 108 immediately for chest pain or breathlessness.',
    followUpDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  });

  const pid = selectedPatientId || patients[0]?.id;

  const load = useCallback(async () => {
    if (!pid) return;
    try {
      const res = await apiRequest(`/cardiologist/patients/${pid}`);
      setDetail(res);
    } catch {}
  }, [pid]);

  useEffect(() => {
    load();
  }, [load]);

  const savePlan = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/cardiologist/care-plans', {
        method: 'POST',
        body: { patientId: pid, ...planForm },
      });
      notify('Care plan saved & follow-up check-up scheduled! Patient prompted for Teach-Back.', 'success');
      load();
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    try {
      await apiRequest('/cardiologist/messages', {
        method: 'POST',
        body: { patientId: pid, text: msgText },
      });
      setMsgText('');
      notify('Message sent to patient.', 'success');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      <div className="flex items-center justify-between flex-wrap gap-2 no-print">
        <div className="flex items-center gap-2">
          <strong className="text-sm">Patient:</strong>
          <select className="select" style={{ width: 240 }} value={pid || ''} onChange={(e) => onSelectPatient(e.target.value)}>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.village})</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
          <Printer size={14} /> Print / Save Digital Health Summary
        </button>
      </div>

      {/* Printable Feature 17: Digital Report Summary */}
      {detail && (
        <div className="card">
          <div className="card-header">
            <div>
              <span className="badge badge-emerald mb-1">CARDIOGUARD AI · DIGITAL CARDIAC SUMMARY</span>
              <h3 className="card-title">{detail.patient.name} — Chronological Summary</h3>
              <p className="card-subtitle">
                BP: {detail.profile?.systolicBP?.value || '—'}/{detail.profile?.diastolicBP?.value || '—'} mmHg ·
                Cholesterol: {detail.profile?.cholesterol?.value || '—'} mg/dL ·
                Reports: {detail.reports?.length || 0}
              </p>
            </div>
          </div>
          <div className="text-sm text-muted">
            <strong>Active Care Plans:</strong>{' '}
            {(detail.carePlans || []).map((c) => `${c.title} (Follow-up: ${c.followUpDate})`).join(' · ') || 'None yet'}
          </div>
        </div>
      )}

      <div className="grid-2 no-print" style={{ alignItems: 'start' }}>
        <form className="card" onSubmit={savePlan}>
          <h3 className="card-title mb-3">
            <FileHeart size={18} style={{ color: 'var(--emerald)' }} /> Create / Update Patient Care Plan
          </h3>
          <div className="flex" style={{ flexDirection: 'column', gap: 10 }}>
            <div className="field">
              <label>Plan Title</label>
              <input className="input" value={planForm.title} onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })} />
            </div>
            <div className="field">
              <label>Consultation Observations</label>
              <textarea className="textarea" value={planForm.observations} onChange={(e) => setPlanForm({ ...planForm, observations: e.target.value })} placeholder="Clinical notes & recovery observations..." />
            </div>
            <div className="field">
              <label>Diet Guidance (one per line)</label>
              <textarea className="textarea" value={planForm.dietGuidance} onChange={(e) => setPlanForm({ ...planForm, dietGuidance: e.target.value })} />
            </div>
            <div className="field">
              <label>Doctor-Approved Exercise (one per line)</label>
              <textarea className="textarea" value={planForm.exerciseGuidance} onChange={(e) => setPlanForm({ ...planForm, exerciseGuidance: e.target.value })} />
            </div>
            <div className="field">
              <label>Precautions & Red Flags (one per line)</label>
              <textarea className="textarea" value={planForm.precautions} onChange={(e) => setPlanForm({ ...planForm, precautions: e.target.value })} />
            </div>
            <div className="field">
              <label>Next Follow-Up Date</label>
              <input className="input" type="date" value={planForm.followUpDate} onChange={(e) => setPlanForm({ ...planForm, followUpDate: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary w-full">Save Care Plan & Schedule Check-Up</button>
          </div>
        </form>

        {/* Feature 16: Secure Messaging */}
        <div className="card">
          <h3 className="card-title mb-3">
            <MessageSquare size={18} style={{ color: 'var(--primary)' }} /> Secure Patient Communication
          </h3>
          <div className="card-soft mb-3" style={{ maxHeight: 330, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(detail?.messages || []).map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.senderRole === 'cardiologist' ? 'flex-end' : 'flex-start',
                  background: m.senderRole === 'cardiologist' ? 'var(--primary-soft)' : '#ffffff',
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: '8px 12px',
                  maxWidth: '88%',
                }}
              >
                <div className="text-xs font-bold text-muted">{m.senderName}</div>
                <div className="text-sm">{m.text}</div>
              </div>
            ))}
          </div>
          <form onSubmit={sendMessage} className="flex gap-2">
            <input className="input" value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="Send medical instruction or follow-up reminder..." />
            <button type="submit" className="btn btn-primary"><Send size={15} /> Send</button>
          </form>
        </div>
      </div>
    </div>
  );
}
