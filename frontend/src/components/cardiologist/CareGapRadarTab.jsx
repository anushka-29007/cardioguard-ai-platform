import React from 'react';
import { Radar, HelpCircle, CheckCircle2, Phone } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';

export default function CareGapRadarTab({ radar = [], teachBackFlagged = [], onOpenPatient, onRefresh }) {
  const { notify } = useApp();

  const resolveTeachBack = async (id) => {
    try {
      await apiRequest(`/cardiologist/teach-back/${id}/resolve`, { method: 'PATCH' });
      notify('Teach-Back flag marked as re-explained.', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <Radar size={18} style={{ color: 'var(--rose)' }} /> Care-Gap Radar [NEW]
            </h3>
            <p className="card-subtitle">
              Transparent rule-based follow-up list built from missed medicines, overdue check-ups, logging silence & pending AI reviews. Urgent symptoms bypass this list and trigger 108 immediately.
            </p>
          </div>
          <span className="badge badge-rose">{radar.length} flagged patient(s)</span>
        </div>

        <div className="flex" style={{ flexDirection: 'column', gap: 12 }}>
          {radar.map((item) => (
            <div key={item.patientId} className="card-soft">
              <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                <div>
                  <strong style={{ fontSize: '1rem' }}>{item.patientName}</strong>{' '}
                  <span className="text-xs text-muted">· {item.village} · Prefers: {item.preferredLanguage?.toUpperCase()}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge ${item.priority === 'High' ? 'badge-rose' : item.priority === 'Medium' ? 'badge-amber' : 'badge-teal'}`}>
                    {item.priority} Priority (Score {item.urgencyScore})
                  </span>
                  <button className="btn btn-soft btn-sm" onClick={() => onOpenPatient(item.patientId)}>
                    Open Chart
                  </button>
                  <a className="btn btn-outline btn-sm" href={`tel:${item.phone}`}>
                    <Phone size={13} /> Call
                  </a>
                </div>
              </div>
              <div className="chip-list">
                {item.reasons.map((r, i) => (
                  <span key={i} className="badge badge-amber" title={r.detail}>
                    {r.label}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Flagged Teach-Back Understanding Checks */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <HelpCircle size={18} style={{ color: 'var(--violet)' }} /> Teach-Back Checks Needing Re-Explanation [NEW]
            </h3>
            <p className="card-subtitle">Patients who gave wrong or unsure answers to care-plan voice questions</p>
          </div>
        </div>
        {teachBackFlagged.length === 0 ? (
          <div className="alert alert-success">
            <CheckCircle2 size={17} /> <span>All patients have confirmed understanding of their care plans.</span>
          </div>
        ) : (
          teachBackFlagged.map((tb) => (
            <div key={tb.id} className="card-soft mb-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <strong>{tb.patientName}</strong> <span className="badge badge-violet">{tb.language?.toUpperCase()}</span>
                  <div className="text-xs text-muted">
                    {tb.correctCount}/{tb.totalCount} correct · Checked {tb.checkedAt}
                  </div>
                </div>
                <button className="btn btn-emerald btn-sm" onClick={() => resolveTeachBack(tb.id)}>
                  <CheckCircle2 size={13} /> Mark Re-Explained
                </button>
              </div>
              <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: '0.82rem' }}>
                {(tb.answers || []).map((a, i) => (
                  <li key={i} style={{ color: a.correct ? 'var(--emerald)' : 'var(--rose)' }}>
                    <strong>{a.question}</strong> → "{a.selected}" ({a.correct ? 'Correct' : 'Needs explanation'})
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
