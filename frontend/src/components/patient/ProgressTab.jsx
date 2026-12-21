import React, { useState } from 'react';
import { TrendingUp, Plus, Info } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { VoiceInputButton } from '../common/VoiceControls';

export default function ProgressTab({ logs = [], onRefresh }) {
  const { notify, triggerEmergency } = useApp();
  const [form, setForm] = useState({
    systolicBP: '',
    diastolicBP: '',
    heartRate: '',
    weightKg: '',
    symptomNote: '',
  });

  const submitLog = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/patient/progress', { method: 'POST', body: form });
      if (res.offlineQueued) {
        notify('Offline: progress entry saved locally to sync later.', 'warning');
      } else {
        notify('Progress entry added to your cardiac timeline.', 'success');
        if (res.emergencyCheck?.isEmergency) triggerEmergency(res.emergencyCheck);
        setForm({ systolicBP: '', diastolicBP: '', heartRate: '', weightKg: '', symptomNote: '' });
        onRefresh();
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      <div className="alert alert-info">
        <Info size={17} style={{ flexShrink: 0, marginTop: 2 }} />
        <span className="text-sm">
          <strong>Important Clinical Policy:</strong> CARDIOGUARD AI tracks your measurements and observations over time. It does{' '}
          <strong>not</strong> independently provide guaranteed recovery percentages or survival predictions — clinical recovery assessment remains the responsibility of your cardiologist.
        </span>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title mb-3">
            <TrendingUp size={18} style={{ color: 'var(--primary)' }} /> Blood Pressure & Heart Rate Trend
          </h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <LineChart data={logs}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dce7f1" />
                <XAxis dataKey="date" fontSize={11} stroke="#627d98" />
                <YAxis fontSize={11} stroke="#627d98" />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="systolicBP" name="Systolic BP" stroke="#0a6b94" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="diastolicBP" name="Diastolic BP" stroke="#0d8a6b" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="heartRate" name="Heart Rate" stroke="#c62e3d" strokeWidth={2} strokeDasharray="4 4" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <form className="card" onSubmit={submitLog}>
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Plus size={18} style={{ color: 'var(--emerald)' }} /> Log Today’s Reading / Symptom
              </h3>
              <p className="card-subtitle">Helps prevent logging-silence flags on your doctor’s Care-Gap Radar</p>
            </div>
          </div>
          <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="field">
              <label>Systolic BP (mmHg)</label>
              <input className="input" type="number" value={form.systolicBP} onChange={(e) => setForm({ ...form, systolicBP: e.target.value })} placeholder="e.g. 136" />
            </div>
            <div className="field">
              <label>Diastolic BP (mmHg)</label>
              <input className="input" type="number" value={form.diastolicBP} onChange={(e) => setForm({ ...form, diastolicBP: e.target.value })} placeholder="e.g. 84" />
            </div>
            <div className="field">
              <label>Heart Rate (bpm)</label>
              <input className="input" type="number" value={form.heartRate} onChange={(e) => setForm({ ...form, heartRate: e.target.value })} placeholder="e.g. 76" />
            </div>
            <div className="field">
              <label>Weight (kg)</label>
              <input className="input" type="number" step="0.1" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} placeholder="e.g. 75.5" />
            </div>
          </div>
          <div className="field mt-3">
            <label>
              <span>How are you feeling today?</span>
              <VoiceInputButton onTranscript={(txt) => setForm((f) => ({ ...f, symptomNote: f.symptomNote ? `${f.symptomNote} ${txt}` : txt }))} />
            </label>
            <textarea className="textarea" value={form.symptomNote} onChange={(e) => setForm({ ...form, symptomNote: e.target.value })} placeholder="e.g. Walked 25 minutes comfortably (chest pain triggers instant 108 guidance)" />
          </div>
          <button type="submit" className="btn btn-primary w-full mt-3">
            Save Progress Entry
          </button>
        </form>
      </div>

      <div className="card">
        <h3 className="card-title mb-3">Chronological Progress & Doctor Observations</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>BP (mmHg)</th>
                <th>Heart Rate</th>
                <th>Cholesterol</th>
                <th>Patient Update</th>
                <th>Doctor Observation</th>
              </tr>
            </thead>
            <tbody>
              {[...logs].reverse().map((l) => (
                <tr key={l.id}>
                  <td className="font-bold">{l.date}</td>
                  <td>{l.systolicBP ? `${l.systolicBP}/${l.diastolicBP || '—'}` : '—'}</td>
                  <td>{l.heartRate || '—'}</td>
                  <td>{l.cholesterol || '—'}</td>
                  <td className="text-sm">{l.symptomNote || '—'}</td>
                  <td className="text-sm text-muted">{l.doctorObservation || 'Pending review'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
