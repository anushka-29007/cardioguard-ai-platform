import React, { useState } from 'react';
import { UserRound, ShieldAlert, Save, CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import TrustBadge from '../common/TrustBadge';
import { VoiceInputButton } from '../common/VoiceControls';

export default function HealthProfileTab({ data, onRefresh }) {
  const { notify, triggerEmergency } = useApp();
  const p = data?.profile || {};
  const dq = data?.dataQuality || { score: 0, status: 'Incomplete', issues: [] };

  const [form, setForm] = useState({
    age: p.age ?? '',
    sex: p.sex ?? 'male',
    heightCm: p.heightCm ?? '',
    weightKg: p.weightKg ?? '',
    bloodGroup: p.bloodGroup ?? '',
    systolicBP: p.systolicBP?.value ?? '',
    diastolicBP: p.diastolicBP?.value ?? '',
    heartRate: p.heartRate?.value ?? '',
    cholesterol: p.cholesterol?.value ?? '',
    fastingGlucose: p.fastingGlucose?.value ?? '',
    smoking: p.smoking ?? 'never',
    diabetes: Boolean(p.diabetes),
    hypertension: Boolean(p.hypertension),
    knownCVD: Boolean(p.knownCVD),
    physicalActivity: p.physicalActivity ?? 'moderate',
    dietType: p.dietType ?? '',
    allergies: (p.allergies || []).join(', '),
    conditions: (p.conditions || []).join(', '),
    familyHistory: (p.familyHistory || []).join(', '),
    currentSymptoms: (p.currentSymptoms || []).join(', '),
    emName: p.emergencyContact?.name ?? '',
    emPhone: p.emergencyContact?.phone ?? '',
    emRelation: p.emergencyContact?.relation ?? '',
    ashaName: p.ashaWorker?.name ?? '',
    ashaPhone: p.ashaWorker?.phone ?? '',
    ashaConsent: Boolean(p.ashaWorker?.consent),
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const splitCSV = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
      const res = await apiRequest('/patient/profile', {
        method: 'PUT',
        body: {
          age: form.age ? Number(form.age) : null,
          sex: form.sex,
          heightCm: form.heightCm ? Number(form.heightCm) : null,
          weightKg: form.weightKg ? Number(form.weightKg) : null,
          bloodGroup: form.bloodGroup,
          systolicBP: form.systolicBP,
          diastolicBP: form.diastolicBP,
          heartRate: form.heartRate,
          cholesterol: form.cholesterol,
          fastingGlucose: form.fastingGlucose,
          smoking: form.smoking,
          diabetes: form.diabetes,
          hypertension: form.hypertension,
          knownCVD: form.knownCVD,
          physicalActivity: form.physicalActivity,
          dietType: form.dietType,
          allergies: splitCSV(form.allergies),
          conditions: splitCSV(form.conditions),
          familyHistory: splitCSV(form.familyHistory),
          currentSymptoms: splitCSV(form.currentSymptoms),
          emergencyContact: { name: form.emName, phone: form.emPhone, relation: form.emRelation },
          ashaWorker: { name: form.ashaName, phone: form.ashaPhone, consent: form.ashaConsent },
        },
      });
      if (res.offlineQueued) {
        notify('Offline: profile update saved locally and will sync automatically.', 'warning');
      } else {
        notify('Health profile saved with Patient-Entered trust label.', 'success');
        if (res.emergencyCheck?.isEmergency) triggerEmergency(res.emergencyCheck);
        onRefresh();
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      {/* Feature 21: Smart Data Quality Checker */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <ShieldAlert size={18} style={{ color: dq.score >= 80 ? 'var(--emerald)' : 'var(--amber)' }} />
              Smart Data Quality Checker
            </h3>
            <p className="card-subtitle">
              Prevents missing, outdated, or inconsistent entries from being treated as confirmed normal data.
            </p>
          </div>
          <span className={`badge ${dq.score >= 80 ? 'badge-emerald' : dq.score >= 55 ? 'badge-amber' : 'badge-rose'}`}>
            Completeness: {dq.score}% · {dq.status}
          </span>
        </div>

        {dq.issues.length === 0 ? (
          <div className="alert alert-success">
            <CheckCircle2 size={18} />
            <span>Profile looks complete and consistent!</span>
          </div>
        ) : (
          <div className="grid-2" style={{ gap: 10 }}>
            {dq.issues.map((iss, i) => (
              <div
                key={i}
                className={`alert ${iss.severity === 'high' ? 'alert-danger' : iss.severity === 'medium' ? 'alert-warning' : 'alert-info'}`}
                style={{ padding: 10 }}
              >
                <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong className="text-xs">{iss.field} ({iss.type || iss.severity})</strong>
                  <div className="text-xs">{iss.message}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Feature 1: Personal Health Profile */}
      <form className="card" onSubmit={handleSave}>
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <UserRound size={18} style={{ color: 'var(--primary)' }} /> Personal Health Profile
            </h3>
            <p className="card-subtitle">Every vital measurement keeps its source Trust Label & date (Feature 24).</p>
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} />
            <span>{saving ? 'Saving...' : 'Save Health Profile'}</span>
          </button>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Age (years)</label>
            <input className="input" type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
          </div>
          <div className="field">
            <label>Biological Sex</label>
            <select className="select" value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="field">
            <label>Height (cm)</label>
            <input className="input" type="number" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value })} />
          </div>
          <div className="field">
            <label>Weight (kg)</label>
            <input className="input" type="number" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} />
          </div>
          <div className="field">
            <label>Blood Group</label>
            <input className="input" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} placeholder="B+" />
          </div>
          <div className="field">
            <label>Smoking / Tobacco</label>
            <select className="select" value={form.smoking} onChange={(e) => setForm({ ...form, smoking: e.target.value })}>
              <option value="never">Never</option>
              <option value="former">Former</option>
              <option value="current">Current</option>
            </select>
          </div>
          <div className="field">
            <label>Physical Activity</label>
            <select className="select" value={form.physicalActivity} onChange={(e) => setForm({ ...form, physicalActivity: e.target.value })}>
              <option value="low">Low / Sedentary</option>
              <option value="moderate">Moderate</option>
              <option value="active">Active</option>
            </select>
          </div>
        </div>

        <h4 className="mt-4 mb-2" style={{ fontSize: '0.9rem' }}>Health Measurements & Trust Labels</h4>
        <div className="form-grid">
          {[
            { key: 'systolicBP', label: 'Systolic BP (mmHg)', src: p.systolicBP },
            { key: 'diastolicBP', label: 'Diastolic BP (mmHg)', src: p.diastolicBP },
            { key: 'heartRate', label: 'Heart Rate (bpm)', src: p.heartRate },
            { key: 'cholesterol', label: 'Total Cholesterol (mg/dL)', src: p.cholesterol },
            { key: 'fastingGlucose', label: 'Fasting Blood Sugar (mg/dL)', src: p.fastingGlucose },
          ].map((f) => (
            <div className="field" key={f.key}>
              <label>{f.label}</label>
              <input
                className="input"
                type="number"
                value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              />
              {f.src?.source && <TrustBadge source={f.src.source} date={f.src.date} />}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-4 mt-3">
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" checked={form.diabetes} onChange={(e) => setForm({ ...form, diabetes: e.target.checked })} />
            Diabetes
          </label>
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" checked={form.hypertension} onChange={(e) => setForm({ ...form, hypertension: e.target.checked })} />
            High Blood Pressure
          </label>
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" checked={form.knownCVD} onChange={(e) => setForm({ ...form, knownCVD: e.target.checked })} />
            Known Heart Disease / Previous Stroke
          </label>
        </div>

        <div className="grid-2 mt-4" style={{ gap: 12 }}>
          <div className="field">
            <label>Existing Conditions (comma separated)</label>
            <input className="input" value={form.conditions} onChange={(e) => setForm({ ...form, conditions: e.target.value })} />
          </div>
          <div className="field">
            <label>Allergies (comma separated)</label>
            <input className="input" value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} />
          </div>
          <div className="field">
            <label>Family Heart History</label>
            <input className="input" value={form.familyHistory} onChange={(e) => setForm({ ...form, familyHistory: e.target.value })} />
          </div>
          <div className="field">
            <label>
              <span>Current Symptoms</span>
              <VoiceInputButton
                onTranscript={(txt) =>
                  setForm((prev) => ({
                    ...prev,
                    currentSymptoms: prev.currentSymptoms ? `${prev.currentSymptoms}, ${txt}` : txt,
                  }))
                }
              />
            </label>
            <input
              className="input"
              value={form.currentSymptoms}
              onChange={(e) => setForm({ ...form, currentSymptoms: e.target.value })}
              placeholder="e.g. mild fatigue (chest pain triggers 108 alert!)"
            />
          </div>
        </div>

        <h4 className="mt-4 mb-2" style={{ fontSize: '0.9rem' }}>Emergency Contact & ASHA / Rural Helper (Consent-Based)</h4>
        <div className="form-grid">
          <div className="field">
            <label>Emergency Contact Name</label>
            <input className="input" value={form.emName} onChange={(e) => setForm({ ...form, emName: e.target.value })} />
          </div>
          <div className="field">
            <label>Emergency Contact Phone</label>
            <input className="input" value={form.emPhone} onChange={(e) => setForm({ ...form, emPhone: e.target.value })} />
          </div>
          <div className="field">
            <label>Relation</label>
            <input className="input" value={form.emRelation} onChange={(e) => setForm({ ...form, emRelation: e.target.value })} />
          </div>
          <div className="field">
            <label>ASHA Worker / Helper Name</label>
            <input className="input" value={form.ashaName} onChange={(e) => setForm({ ...form, ashaName: e.target.value })} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm mt-2">
          <input type="checkbox" checked={form.ashaConsent} onChange={(e) => setForm({ ...form, ashaConsent: e.target.checked })} />
          Consent to let assigned ASHA worker assist in entering updates (revocable anytime).
        </label>
      </form>
    </div>
  );
}
