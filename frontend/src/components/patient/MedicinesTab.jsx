import React, { useState } from 'react';
import { Pill, Plus, CheckCircle2, XCircle, BellRing, Trash2, Phone } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';

export default function MedicinesTab({ medicines = [], logs = [], onRefresh }) {
  const { notify, speakText } = useApp();
  const [form, setForm] = useState({
    name: '',
    dosage: '1 Tablet',
    frequency: 'Once Daily',
    times: '08:00',
    foodTiming: 'After Breakfast',
    prescribedBy: 'Dr. Ananya Mehta',
  });

  const addMedicine = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/patient/medicines', {
        method: 'POST',
        body: { ...form, times: form.times.split(',').map((t) => t.trim()).filter(Boolean) },
      });
      notify('Medicine added to daily reminder schedule.', 'success');
      setForm({ ...form, name: '' });
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const logDose = async (med, status) => {
    try {
      await apiRequest(`/patient/medicines/${med.id}/log`, {
        method: 'POST',
        body: { status, time: med.times?.[0] || '08:00' },
      });
      notify(
        status === 'taken'
          ? `Marked ${med.name} as Taken.`
          : `Marked ${med.name} as Missed. Family Caregiver Circle (if enabled) & Care-Gap Radar notified.`,
        status === 'taken' ? 'success' : 'warning'
      );
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteMed = async (id) => {
    try {
      await apiRequest(`/patient/medicines/${id}`, { method: 'DELETE' });
      notify('Medicine removed.', 'info');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const testAlarm = (med) => {
    speakText(`Medicine reminder: Please take ${med.name}, ${med.dosage}, ${med.foodTiming}.`);
    notify(`Alarm preview played for ${med.name}.`, 'info');
  };

  const takenCount = logs.filter((l) => l.status === 'taken').length;
  const totalCount = logs.length;
  const adherence = totalCount ? Math.round((takenCount / totalCount) * 100) : 0;

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      <div className="alert alert-info">
        <Phone size={17} style={{ flexShrink: 0, marginTop: 2 }} />
        <div className="text-sm">
          <strong>Basic-Phone IVR & SMS Mode (Feature 27):</strong> For patients without smartphones, CARDIOGUARD AI supports automated voice-call (IVR) and SMS reminders at scheduled times. Always take medicines strictly per your doctor’s prescription.
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Pill size={18} style={{ color: 'var(--primary)' }} /> Daily Medicine Schedule
              </h3>
              <p className="card-subtitle">Logged adherence: <strong>{adherence}%</strong> ({takenCount}/{totalCount} doses)</p>
            </div>
          </div>

          <div className="flex" style={{ flexDirection: 'column', gap: 10 }}>
            {medicines.map((med) => (
              <div key={med.id} className="card-soft">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <strong style={{ fontSize: '0.96rem' }}>{med.name}</strong>
                    <div className="text-xs text-muted">
                      {med.dosage} · {med.frequency} · {med.foodTiming} · Time: <strong>{(med.times || []).join(', ')}</strong>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn btn-soft btn-sm" onClick={() => testAlarm(med)} title="Play voice alarm preview">
                      <BellRing size={13} /> Alarm
                    </button>
                    <button className="btn btn-outline btn-sm" onClick={() => deleteMed(med.id)} title="Remove">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <div className="flex gap-2 mt-2 flex-wrap">
                  <button className="btn btn-emerald btn-sm" onClick={() => logDose(med, 'taken')}>
                    <CheckCircle2 size={14} /> Mark Taken
                  </button>
                  <button className="btn btn-outline btn-sm" style={{ color: 'var(--rose)' }} onClick={() => logDose(med, 'missed')}>
                    <XCircle size={14} /> Mark Missed
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form className="card" onSubmit={addMedicine}>
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Plus size={18} style={{ color: 'var(--emerald)' }} /> Add Prescribed Medicine
              </h3>
              <p className="card-subtitle">Enter medicines from your cardiologist’s prescription</p>
            </div>
          </div>

          <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label>Medicine Name</label>
              <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Aspirin 75 mg" />
            </div>
            <div className="field">
              <label>Dosage</label>
              <input className="input" required value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} />
            </div>
            <div className="field">
              <label>Frequency</label>
              <select className="select" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
                <option>Once Daily</option>
                <option>Twice Daily</option>
                <option>Thrice Daily</option>
              </select>
            </div>
            <div className="field">
              <label>Times (comma separated)</label>
              <input className="input" value={form.times} onChange={(e) => setForm({ ...form, times: e.target.value })} placeholder="08:00, 20:00" />
            </div>
            <div className="field">
              <label>Food Timing</label>
              <select className="select" value={form.foodTiming} onChange={(e) => setForm({ ...form, foodTiming: e.target.value })}>
                <option>After Breakfast</option>
                <option>Before Breakfast</option>
                <option>With Meals</option>
                <option>After Dinner</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-full mt-3">
            <Plus size={15} /> Add Medicine Reminder
          </button>

          <h4 className="mt-4 mb-2" style={{ fontSize: '0.88rem' }}>Recent Medicine History</h4>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Medicine</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 6).map((l) => (
                  <tr key={l.id}>
                    <td>{l.date} {l.time}</td>
                    <td>{l.medicineName}</td>
                    <td>
                      <span className={`badge ${l.status === 'taken' ? 'badge-emerald' : 'badge-rose'}`}>
                        {l.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </form>
      </div>
    </div>
  );
}
