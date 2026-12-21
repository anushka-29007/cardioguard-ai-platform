import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, Edit3, AlertTriangle, FileText } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import TrustBadge from '../common/TrustBadge';

export default function PatientsListTab({ patients = [], selectedPatientId, onSelectPatient, onRefresh }) {
  const { notify } = useApp();
  const [detail, setDetail] = useState(null);
  const [doctorNotes, setDoctorNotes] = useState('');
  const [editingReport, setEditingReport] = useState(null);
  const [editValues, setEditValues] = useState([]);

  const loadDetail = useCallback(async (pid) => {
    if (!pid) return;
    try {
      const res = await apiRequest(`/cardiologist/patients/${pid}`);
      setDetail(res);
    } catch (err) {
      notify(err.message, 'error');
    }
  }, [notify]);

  useEffect(() => {
    loadDetail(selectedPatientId || patients[0]?.id);
  }, [selectedPatientId, patients, loadDetail]);

  const reviewRisk = async (assessmentId, reviewStatus) => {
    try {
      await apiRequest(`/cardiologist/risk-assessments/${assessmentId}/review`, {
        method: 'PATCH',
        body: { reviewStatus, doctorNotes },
      });
      notify(`AI assessment marked ${reviewStatus.toUpperCase()}.`, 'success');
      setDoctorNotes('');
      loadDetail(detail.patient.id);
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const startEditReport = (rep) => {
    setEditingReport(rep.id);
    setEditValues((rep.extractedValues || []).map((v) => ({ ...v })));
  };

  const verifyReport = async (repId) => {
    try {
      await apiRequest(`/cardiologist/reports/${repId}/verify`, {
        method: 'PATCH',
        body: { extractedValues: editValues },
      });
      notify('Values verified & synced to patient profile with Doctor-Verified trust badge!', 'success');
      setEditingReport(null);
      loadDetail(detail.patient.id);
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="grid-2" style={{ gridTemplateColumns: '280px minmax(0, 1fr)', alignItems: 'start' }}>
      <div className="card" style={{ padding: 14 }}>
        <h3 className="card-title mb-2" style={{ fontSize: '0.96rem' }}>Assigned Patients</h3>
        <div className="flex" style={{ flexDirection: 'column', gap: 8 }}>
          {patients.map((p) => (
            <button
              key={p.id}
              onClick={() => onSelectPatient(p.id)}
              className={`nav-item ${detail?.patient?.id === p.id ? 'active' : ''}`}
              style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 3, border: '1px solid var(--border)' }}
            >
              <strong>{p.name}</strong>
              <span className="text-xs text-muted">{p.village} · Lang: {p.preferredLanguage?.toUpperCase()}</span>
              <span className="text-xs">Data Quality: <strong>{p.dataQuality?.score}%</strong></span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex" style={{ flexDirection: 'column', gap: 16 }}>
        {!detail ? (
          <div className="card">Select a patient to view records.</div>
        ) : (
          <>
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">{detail.patient.name}</h3>
                  <p className="card-subtitle">
                    Age {detail.profile?.age || '—'} · {detail.profile?.sex} · {detail.patient.village} · Phone: {detail.patient.phone}
                  </p>
                </div>
                <span className={`badge ${detail.dataQuality?.score >= 80 ? 'badge-emerald' : 'badge-amber'}`}>
                  Data Quality: {detail.dataQuality?.score}%
                </span>
              </div>

              <div className="grid-4" style={{ gap: 10 }}>
                {[
                  { label: 'BP (mmHg)', val: detail.profile?.systolicBP?.value ? `${detail.profile.systolicBP.value}/${detail.profile.diastolicBP?.value}` : '—', src: detail.profile?.systolicBP },
                  { label: 'Cholesterol', val: detail.profile?.cholesterol?.value || '—', src: detail.profile?.cholesterol },
                  { label: 'HDL / LDL', val: detail.profile?.hdl?.value ? `${detail.profile.hdl.value} / ${detail.profile.ldl?.value || '—'}` : '—', src: detail.profile?.hdl },
                  { label: 'Fasting Sugar', val: detail.profile?.fastingGlucose?.value || '—', src: detail.profile?.fastingGlucose },
                ].map((m, i) => (
                  <div key={i} className="card-soft" style={{ padding: 10 }}>
                    <div className="text-xs text-muted">{m.label}</div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800, margin: '2px 0' }}>{m.val}</div>
                    {m.src?.source && <TrustBadge source={m.src.source} date={m.src.date} />}
                  </div>
                ))}
              </div>
            </div>

            {/* Feature 13: AI Assessment Review (Feature 3 & Feature 31 WHO 10-Yr) */}
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">
                    <ShieldCheck size={18} style={{ color: 'var(--emerald)' }} /> Validate AI & WHO 10-Year Assessments
                  </h3>
                  <p className="card-subtitle">Approve, modify, or reject AI outputs — cardiologist retains complete clinical control.</p>
                </div>
              </div>

              <div className="field mb-3">
                <label>Clinical Observation / Validation Note</label>
                <input
                  className="input"
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  placeholder="Enter observation to share with the patient..."
                />
              </div>

              {[...(detail.whoAssessments || []), ...(detail.riskAssessments || [])].map((ra) => (
                <div key={ra.id} className="card-soft mb-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <strong>
                        {ra.type === 'who-south-asia-10yr'
                          ? `WHO South Asia 10-Yr (${ra.variant})`
                          : 'Preliminary AI Risk (UCI Demo)'}
                      </strong>{' '}
                      <span className={`badge ${ra.category === 'High' || ra.category === 'Very High' ? 'badge-rose' : ra.category === 'Moderate' ? 'badge-amber' : 'badge-emerald'}`}>
                        {ra.category} {ra.percent ? `(${ra.percent}%)` : `(${ra.score}/100)`}
                      </span>
                    </div>
                    <span className="badge badge-slate">Status: {ra.reviewStatus}</span>
                  </div>
                  {ra.unverifiedFields?.length > 0 && (
                    <div className="text-xs mt-1" style={{ color: 'var(--amber)' }}>
                      <AlertTriangle size={12} style={{ verticalAlign: 'middle' }} /> Unverified inputs: {ra.unverifiedFields.join(', ')}
                    </div>
                  )}
                  {ra.doctorNotes && <div className="text-xs text-muted mt-1">Doctor note: "{ra.doctorNotes}"</div>}
                  <div className="flex gap-2 flex-wrap mt-2">
                    <button className="btn btn-emerald btn-sm" onClick={() => reviewRisk(ra.id, 'approved')}>
                      <CheckCircle2 size={13} /> Approve
                    </button>
                    <button className="btn btn-soft btn-sm" onClick={() => reviewRisk(ra.id, 'modified')}>
                      <Edit3 size={13} /> Mark Modified
                    </button>
                    <button className="btn btn-outline btn-sm" style={{ color: 'var(--rose)' }} onClick={() => reviewRisk(ra.id, 'rejected')}>
                      <XCircle size={13} /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* OCR Report Verification (Feature 13 + 20) */}
            <div className="card">
              <h3 className="card-title mb-3">
                <FileText size={18} style={{ color: 'var(--primary)' }} /> Verify Uploaded Reports & Correct OCR Values
              </h3>
              {(detail.reports || []).map((rep) => (
                <div key={rep.id} className="card-soft mb-3">
                  <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                    <div>
                      <strong>{rep.title}</strong> <span className="badge badge-teal">{rep.category}</span>
                    </div>
                    <div className="flex gap-2">
                      <TrustBadge source={rep.ocrStatus === 'doctor-verified' ? 'doctor-verified' : 'ocr-extracted'} date={rep.reportDate} />
                      {editingReport === rep.id ? (
                        <button className="btn btn-emerald btn-sm" onClick={() => verifyReport(rep.id)}>
                          Save & Verify Values
                        </button>
                      ) : (
                        <button className="btn btn-primary btn-sm" onClick={() => startEditReport(rep)}>
                          <Edit3 size={13} /> Correct / Verify
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Field</th>
                          <th>Extracted Value</th>
                          <th>Trust Label</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(editingReport === rep.id ? editValues : rep.extractedValues || []).map((ev, idx) => (
                          <tr key={idx}>
                            <td className="font-bold">{ev.label}</td>
                            <td>
                              {editingReport === rep.id ? (
                                <input
                                  className="input"
                                  style={{ maxWidth: 130, padding: '4px 8px' }}
                                  value={ev.value}
                                  onChange={(e) => {
                                    const copy = [...editValues];
                                    copy[idx] = { ...copy[idx], value: e.target.value };
                                    setEditValues(copy);
                                  }}
                                />
                              ) : (
                                `${ev.value} ${ev.unit || ''}`
                              )}
                            </td>
                            <td>
                              <TrustBadge source={ev.source} confidence={ev.confidence} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
