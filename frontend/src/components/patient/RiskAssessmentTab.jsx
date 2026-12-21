import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  PhoneCall,
  Info,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ReferenceLine } from 'recharts';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { ReadAloudButton } from '../common/VoiceControls';

const WHO_BANDS = [
  { key: 'Very Low', range: '<5%', bg: '#e3f6f0', color: '#0b5d47' },
  { key: 'Low', range: '5–<10%', bg: '#e3f2f9', color: '#0a5577' },
  { key: 'Moderate', range: '10–<20%', bg: '#fef4dd', color: '#8a4c04' },
  { key: 'High', range: '20–<30%', bg: '#fef0e4', color: '#9c4009' },
  { key: 'Very High', range: '≥30%', bg: '#fdecef', color: '#981f2b' },
];

export default function RiskAssessmentTab({ data, onRefresh }) {
  const { notify, triggerEmergency } = useApp();
  const p = data?.profile || {};
  const [subtab, setSubtab] = useState('who'); // highlight NEW Feature 31 + Feature 3 side by side!

  // Feature 3: Preliminary UCI-style Risk State
  const [uciForm, setUciForm] = useState({
    age: p.age ?? 56,
    sex: p.sex ?? 'male',
    systolicBP: p.systolicBP?.value ?? 146,
    cholesterol: p.cholesterol?.value ?? 224,
    fastingGlucose: p.fastingGlucose?.value ?? 132,
    heartRate: p.heartRate?.value ?? 82,
    smoking: p.smoking ?? 'current',
    diabetes: Boolean(p.diabetes),
    familyHistory: (p.familyHistory || []).length > 0,
    physicalActivity: p.physicalActivity ?? 'low',
    chestPainType: 'none',
  });
  const [uciResult, setUciResult] = useState(data?.latestRisk || null);
  const [busyUci, setBusyUci] = useState(false);

  // Feature 31: WHO South Asia 10-Year Heart Risk Predictor State
  const [whoForm, setWhoForm] = useState({
    mode: 'lab',
    age: p.age ?? 56,
    sex: p.sex ?? 'male',
    smoking: p.smoking === 'current',
    systolicBP: p.systolicBP?.value ?? 146,
    cholesterol: p.cholesterol?.value ?? 224,
    cholesterolUnit: 'mg/dL',
    diabetes: Boolean(p.diabetes),
    bmi: p.bmi?.value ?? 26.9,
    knownCVD: Boolean(p.knownCVD),
  });
  const [whoResult, setWhoResult] = useState(data?.latestWho || null);
  const [busyWho, setBusyWho] = useState(false);

  const runUci = async (e) => {
    e.preventDefault();
    setBusyUci(true);
    try {
      const res = await apiRequest('/patient/risk-assessment', {
        method: 'POST',
        body: uciForm,
      });
      setUciResult(res.assessment);
      if (res.emergencyCheck?.isEmergency) triggerEmergency(res.emergencyCheck);
      notify('Preliminary AI risk assessment generated (sent to doctor review queue).', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusyUci(false);
    }
  };

  const runWho = async (e) => {
    e.preventDefault();
    setBusyWho(true);
    try {
      const res = await apiRequest('/patient/who-risk', {
        method: 'POST',
        body: whoForm,
      });
      setWhoResult(res.assessment);
      notify('WHO South Asia 10-year risk estimate updated & queued for cardiologist review.', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusyWho(false);
    }
  };

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      {/* Emergency Note */}
      <div className="alert alert-danger">
        <PhoneCall size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ flex: 1 }}>
          <strong>Emergency Note:</strong> Anyone with chest pain, breathlessness, or other warning symptoms should call{' '}
          <strong>108</strong> or seek emergency care immediately, <strong>without waiting for a risk result.</strong>
        </div>
        <button className="btn btn-danger btn-sm" onClick={() => triggerEmergency()}>
          108 Guide
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="subtabs">
          <button className={`subtab ${subtab === 'who' ? 'active' : ''}`} onClick={() => setSubtab('who')}>
            <Sparkles size={15} /> Feature 31: 10-Year WHO South Asia Predictor [NEW]
          </button>
          <button className={`subtab ${subtab === 'uci' ? 'active' : ''}`} onClick={() => setSubtab('uci')}>
            <Activity size={15} /> Feature 3: Preliminary AI Assessment (UCI Demo)
          </button>
        </div>
      </div>

      {/* ==================== FEATURE 31: WHO SOUTH ASIA 10-YEAR ==================== */}
      {subtab === 'who' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <form className="card" onSubmit={runWho}>
            <div className="card-header">
              <div>
                <h3 className="card-title">10-Year Heart Attack / Stroke Risk (WHO South Asia)</h3>
                <p className="card-subtitle">Adults aged 40–74 without known heart disease or stroke</p>
              </div>
              <span className="badge badge-violet">NEW</span>
            </div>

            {/* Lab vs Non-Lab selector */}
            <div className="subtabs w-full mb-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
              <button
                type="button"
                className={`subtab ${whoForm.mode === 'lab' ? 'active' : ''}`}
                onClick={() => setWhoForm({ ...whoForm, mode: 'lab' })}
              >
                With Blood Test (Lab)
              </button>
              <button
                type="button"
                className={`subtab ${whoForm.mode === 'non-lab' ? 'active' : ''}`}
                onClick={() => setWhoForm({ ...whoForm, mode: 'non-lab' })}
              >
                No Blood Test (BMI)
              </button>
            </div>

            {whoForm.mode === 'non-lab' && (
              <div className="alert alert-warning mb-3" style={{ padding: 10 }}>
                <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                <span className="text-xs">
                  The non-laboratory version (without blood tests) can <strong>underestimate risk in people with diabetes</strong>.
                </span>
              </div>
            )}

            <div className="form-grid">
              <div className="field">
                <label>Age (40–74 yrs)</label>
                <input
                  className="input"
                  type="number"
                  value={whoForm.age}
                  onChange={(e) => setWhoForm({ ...whoForm, age: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label>Sex</label>
                <select className="select" value={whoForm.sex} onChange={(e) => setWhoForm({ ...whoForm, sex: e.target.value })}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div className="field">
                <label>Systolic Blood Pressure (mmHg)</label>
                <input
                  className="input"
                  type="number"
                  value={whoForm.systolicBP}
                  onChange={(e) => setWhoForm({ ...whoForm, systolicBP: Number(e.target.value) })}
                />
              </div>

              {whoForm.mode === 'lab' ? (
                <>
                  <div className="field">
                    <label>Total Cholesterol</label>
                    <input
                      className="input"
                      type="number"
                      step="0.1"
                      value={whoForm.cholesterol}
                      onChange={(e) => setWhoForm({ ...whoForm, cholesterol: Number(e.target.value) })}
                    />
                  </div>
                  <div className="field">
                    <label>Cholesterol Unit</label>
                    <select
                      className="select"
                      value={whoForm.cholesterolUnit}
                      onChange={(e) => setWhoForm({ ...whoForm, cholesterolUnit: e.target.value })}
                    >
                      <option value="mg/dL">mg/dL</option>
                      <option value="mmol/L">mmol/L</option>
                    </select>
                  </div>
                </>
              ) : (
                <div className="field">
                  <label>BMI (kg/m²)</label>
                  <input
                    className="input"
                    type="number"
                    step="0.1"
                    value={whoForm.bmi}
                    onChange={(e) => setWhoForm({ ...whoForm, bmi: Number(e.target.value) })}
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-4 mt-3">
              <label className="flex items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={whoForm.smoking}
                  onChange={(e) => setWhoForm({ ...whoForm, smoking: e.target.checked })}
                />
                Current Smoker / Tobacco User
              </label>
              {whoForm.mode === 'lab' && (
                <label className="flex items-center gap-2 text-sm font-bold">
                  <input
                    type="checkbox"
                    checked={whoForm.diabetes}
                    onChange={(e) => setWhoForm({ ...whoForm, diabetes: e.target.checked })}
                  />
                  Diabetes
                </label>
              )}
              <label className="flex items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={whoForm.knownCVD}
                  onChange={(e) => setWhoForm({ ...whoForm, knownCVD: e.target.checked })}
                />
                Known Heart Disease / Stroke
              </label>
            </div>

            <button type="submit" className="btn btn-primary w-full mt-4" disabled={busyWho}>
              <Sparkles size={15} />
              <span>{busyWho ? 'Calculating...' : 'Estimate 10-Year Risk & Send for Doctor Review'}</span>
            </button>
          </form>

          {/* WHO Result Card */}
          <div className="card">
            {!whoResult ? (
              <div style={{ textAlign: 'center', padding: 36 }} className="text-muted">
                Enter your values and click <strong>Estimate 10-Year Risk</strong> to see the WHO South Asia risk band and modifiable factors.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="text-xs font-bold text-muted" style={{ textTransform: 'uppercase' }}>
                      WHO South Asia 10-Yr Estimate ({whoResult.variant === 'lab' ? 'Lab-based' : 'Non-lab BMI'})
                    </div>
                    <div style={{ fontSize: '2.1rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1 }}>
                      {whoResult.category}{' '}
                      <span style={{ fontSize: '1.15rem', color: 'var(--text-secondary)' }}>({whoResult.percent}%)</span>
                    </div>
                  </div>
                  <ReadAloudButton
                    text={`Your estimated 10-year WHO South Asia risk category is ${whoResult.category}, around ${whoResult.percent} percent. Remember this is an estimate and must be reviewed by a cardiologist.`}
                  />
                </div>

                {/* 5-Band Risk Scale */}
                <div className="risk-scale">
                  {WHO_BANDS.map((b) => (
                    <div
                      key={b.key}
                      className={`risk-scale-seg ${whoResult.category === b.key ? 'active' : ''}`}
                      style={{ background: b.bg, color: b.color }}
                    >
                      <div>{b.key}</div>
                      <div style={{ fontWeight: 500 }}>{b.range}</div>
                    </div>
                  ))}
                </div>

                {!whoResult.eligible && (
                  <div className="alert alert-danger mt-3">
                    <ShieldAlert size={18} style={{ flexShrink: 0 }} />
                    <div>
                      {(whoResult.eligibleWarnings || []).map((w, i) => (
                        <div key={i} className="text-xs" style={{ marginBottom: 3 }}>
                          <strong>{w}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Modifiable comparison */}
                <div className="card-soft mt-3">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm">What-If Prevention Potential</strong>
                    <span className="badge badge-emerald">
                      Up to -{whoResult.potentialReduction}% lower estimated risk
                    </span>
                  </div>
                  <div className="text-xs text-muted mt-1">
                    Current estimate: <strong>{whoResult.percent}%</strong> → With smoke-free life, optimal BP & healthy cholesterol/weight:{' '}
                    <strong>{whoResult.improvedPercent}%</strong> (illustrative only; discuss targets with your doctor).
                  </div>
                </div>

                <h4 className="mt-3 mb-2" style={{ fontSize: '0.88rem' }}>Risk Factors You Can Improve</h4>
                {(whoResult.modifiableFactors || []).length === 0 ? (
                  <div className="alert alert-success">
                    <CheckCircle2 size={16} />
                    <span className="text-xs">No major modifiable risk flags in the entered values — keep up preventive check-ups!</span>
                  </div>
                ) : (
                  <div className="flex" style={{ flexDirection: 'column', gap: 8 }}>
                    {whoResult.modifiableFactors.map((mf, i) => (
                      <div key={i} className="card-soft" style={{ padding: 10 }}>
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-sm">{mf.factor}</strong>
                          <span className="badge badge-amber">{mf.current} → {mf.target}</span>
                        </div>
                        <div className="text-xs text-muted mt-1">{mf.impact}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Review status */}
                <div className="alert alert-info mt-3" style={{ padding: 10 }}>
                  <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div className="text-xs">
                    <strong>Cardiologist Review Status:</strong> {whoResult.reviewStatus?.toUpperCase() || 'PENDING'}
                    {whoResult.doctorNotes ? ` — "${whoResult.doctorNotes}"` : ' — Sent to your cardiologist dashboard for review.'}
                  </div>
                </div>

                {/* Mandatory Limitations */}
                <div className="card-soft mt-3" style={{ background: '#fffaf0', borderColor: '#f2d9a0' }}>
                  <strong className="text-xs" style={{ color: '#8a4c04' }}>Limitations of Feature 31 (WHO South Asia Chart)</strong>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '0.76rem', color: '#5c4316' }}>
                    {(whoResult.limitations || []).map((l, i) => (
                      <li key={i} style={{ marginBottom: 3 }}>
                        {l}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ==================== FEATURE 3: PRELIMINARY AI (UCI DEMO + SHAP) ==================== */}
      {subtab === 'uci' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <form className="card" onSubmit={runUci}>
            <div className="card-header">
              <div>
                <h3 className="card-title">Preliminary AI Heart-Risk Assessment</h3>
                <p className="card-subtitle">UCI-inspired demo classification with SHAP-style factor breakdown</p>
              </div>
              <span className="badge badge-amber">Demo Only</span>
            </div>

            <div className="form-grid">
              <div className="field">
                <label>Age</label>
                <input className="input" type="number" value={uciForm.age} onChange={(e) => setUciForm({ ...uciForm, age: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Sex</label>
                <select className="select" value={uciForm.sex} onChange={(e) => setUciForm({ ...uciForm, sex: e.target.value })}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div className="field">
                <label>Systolic BP (mmHg)</label>
                <input className="input" type="number" value={uciForm.systolicBP} onChange={(e) => setUciForm({ ...uciForm, systolicBP: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Cholesterol (mg/dL)</label>
                <input className="input" type="number" value={uciForm.cholesterol} onChange={(e) => setUciForm({ ...uciForm, cholesterol: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Fasting Sugar (mg/dL)</label>
                <input className="input" type="number" value={uciForm.fastingGlucose} onChange={(e) => setUciForm({ ...uciForm, fastingGlucose: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Resting Heart Rate</label>
                <input className="input" type="number" value={uciForm.heartRate} onChange={(e) => setUciForm({ ...uciForm, heartRate: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Smoking</label>
                <select className="select" value={uciForm.smoking} onChange={(e) => setUciForm({ ...uciForm, smoking: e.target.value })}>
                  <option value="never">Never</option>
                  <option value="former">Former</option>
                  <option value="current">Current</option>
                </select>
              </div>
              <div className="field">
                <label>Chest Discomfort</label>
                <select className="select" value={uciForm.chestPainType} onChange={(e) => setUciForm({ ...uciForm, chestPainType: e.target.value })}>
                  <option value="none">None</option>
                  <option value="atypical">Occasional mild</option>
                  <option value="exertional">On exertion (urgent warning)</option>
                  <option value="typical">Chest pain / pressure (108!)</option>
                </select>
              </div>
            </div>

            <div className="flex gap-4 mt-3 flex-wrap">
              <label className="flex items-center gap-2 text-sm font-bold">
                <input type="checkbox" checked={uciForm.diabetes} onChange={(e) => setUciForm({ ...uciForm, diabetes: e.target.checked })} />
                Diabetes
              </label>
              <label className="flex items-center gap-2 text-sm font-bold">
                <input type="checkbox" checked={uciForm.familyHistory} onChange={(e) => setUciForm({ ...uciForm, familyHistory: e.target.checked })} />
                Family History
              </label>
            </div>

            <button type="submit" className="btn btn-primary w-full mt-4" disabled={busyUci}>
              <Activity size={15} />
              <span>{busyUci ? 'Analysing...' : 'Run Explainable AI Assessment'}</span>
            </button>
          </form>

          <div className="card">
            {!uciResult ? (
              <div className="text-muted" style={{ textAlign: 'center', padding: 36 }}>
                Run the assessment to see contributing factors and missing-data trust warnings.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="text-xs font-bold text-muted" style={{ textTransform: 'uppercase' }}>
                      Preliminary Category (UCI Demonstration)
                    </div>
                    <div style={{ fontSize: '1.9rem', fontWeight: 800 }}>
                      {uciResult.category} Risk{' '}
                      <span style={{ fontSize: '1.05rem', color: 'var(--text-muted)' }}>({uciResult.score}/100 index)</span>
                    </div>
                  </div>
                  <span className={`badge ${uciResult.category === 'High' ? 'badge-rose' : uciResult.category === 'Moderate' ? 'badge-amber' : 'badge-emerald'}`}>
                    Review: {uciResult.reviewStatus}
                  </span>
                </div>

                {/* SHAP-style contribution chart */}
                <h4 className="mt-3 mb-2" style={{ fontSize: '0.88rem' }}>
                  Why? Explainable Factor Contributions (SHAP-style)
                </h4>
                <div style={{ width: '100%', height: 250 }}>
                  <ResponsiveContainer>
                    <BarChart
                      data={(uciResult.factors || []).slice(0, 7)}
                      layout="vertical"
                      margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                    >
                      <XAxis type="number" fontSize={11} stroke="#627d98" />
                      <YAxis type="category" dataKey="factor" width={130} fontSize={11} stroke="#415c74" />
                      <Tooltip />
                      <ReferenceLine x={0} stroke="#b7cde0" />
                      <Bar dataKey="impact" radius={[4, 4, 4, 4]}>
                        {(uciResult.factors || []).slice(0, 7).map((entry, idx) => (
                          <Cell key={idx} fill={entry.impact >= 0 ? '#c62e3d' : '#0d8a6b'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="text-xs text-muted mb-2">
                  Red bars push preliminary risk upward; green bars lower it.
                </div>

                <div className="alert alert-info mt-2">
                  <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span className="text-xs"><strong>Next Step:</strong> {uciResult.recommendation}</span>
                </div>

                <div className="card-soft mt-3" style={{ background: '#fffaf0', borderColor: '#f2d9a0' }}>
                  <strong className="text-xs" style={{ color: '#8a4c04' }}>Limitations of Feature 3</strong>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '0.76rem', color: '#5c4316' }}>
                    {(uciResult.warnings || []).map((w, i) => (
                      <li key={i} style={{ marginBottom: 3 }}>{w}</li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
