import React, { useEffect, useState } from 'react';
import { Landmark, ExternalLink, CheckSquare, Square, Info } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { ReadAloudButton } from '../common/VoiceControls';

export default function SchemesTab() {
  const { language, notify } = useApp();
  const [schemes, setSchemes] = useState([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [checks, setChecks] = useState({});

  useEffect(() => {
    Promise.all([apiRequest('/schemes'), apiRequest('/schemes/readiness')])
      .then(([sRes, cRes]) => {
        setSchemes(sRes.schemes || []);
        setDisclaimer(sRes.disclaimer || '');
        const map = {};
        for (const rec of cRes.checks || []) {
          map[rec.schemeId] = rec.checkedDocs || [];
        }
        setChecks(map);
      })
      .catch((err) => notify(err.message, 'error'));
  }, [notify]);

  const toggleDoc = async (schemeId, docKey) => {
    const cur = checks[schemeId] || [];
    const next = cur.includes(docKey) ? cur.filter((k) => k !== docKey) : [...cur, docKey];
    setChecks({ ...checks, [schemeId]: next });
    try {
      await apiRequest(`/schemes/readiness/${schemeId}`, {
        method: 'PUT',
        body: { checkedDocs: next },
      });
    } catch {}
  };

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      <div className="alert alert-info">
        <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <span className="text-sm">
          <strong>Important Disclaimer:</strong> {disclaimer || 'Final eligibility and approval remain with official government authorities. This readiness checklist guides document preparation only.'}
        </span>
      </div>

      {schemes.map((s) => {
        const checked = checks[s.id] || [];
        const readyPct = Math.round((checked.length / s.documents.length) * 100);
        const eligibility = s.eligibilitySimple?.[language] || s.eligibilitySimple?.en;

        return (
          <div key={s.id} className="card">
            <div className="card-header">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="badge badge-teal">{s.scope}</span>
                  <span className="badge badge-emerald">Readiness: {readyPct}% ({checked.length}/{s.documents.length})</span>
                </div>
                <h3 className="card-title">
                  <Landmark size={18} style={{ color: 'var(--primary)' }} /> {s.name}
                </h3>
                <p className="card-subtitle"><strong>Coverage:</strong> {s.coverage}</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <ReadAloudButton text={`${s.name}. ${s.coverage}. ${eligibility}`} />
                <a className="btn btn-primary btn-sm" href={s.officialUrl} target="_blank" rel="noreferrer">
                  Official Portal <ExternalLink size={13} />
                </a>
              </div>
            </div>

            <div className="grid-2" style={{ gap: 16 }}>
              <div>
                <div className="card-soft mb-3">
                  <strong className="text-sm">Simple Eligibility Guide</strong>
                  <p className="text-sm text-muted" style={{ margin: '6px 0 0' }}>{eligibility}</p>
                </div>

                <strong className="text-sm">How to Apply</strong>
                <ol style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {s.steps.map((st, i) => (
                    <li key={i} style={{ marginBottom: 4 }}>{st}</li>
                  ))}
                </ol>
                <div className="text-xs text-muted mt-2">
                  Last checked: {s.lastVerified} ·{' '}
                  <a href={s.secondaryUrl} target="_blank" rel="noreferrer">Alternate Official Link</a>
                </div>
              </div>

              {/* Feature 30: Scheme Readiness Checklist */}
              <div className="card-soft" style={{ background: '#f7fbfd' }}>
                <strong className="text-sm">Scheme Readiness Checker [NEW]</strong>
                <p className="text-xs text-muted" style={{ margin: '2px 0 10px' }}>
                  Tick documents you already have ready (guides preparation; does not approve eligibility).
                </p>
                <div className="flex" style={{ flexDirection: 'column', gap: 8 }}>
                  {s.documents.map((doc) => {
                    const isChecked = checked.includes(doc.key);
                    return (
                      <button
                        key={doc.key}
                        type="button"
                        onClick={() => toggleDoc(s.id, doc.key)}
                        className="btn btn-outline"
                        style={{
                          justifyContent: 'flex-start',
                          textAlign: 'left',
                          borderColor: isChecked ? 'var(--emerald)' : 'var(--border)',
                          background: isChecked ? 'var(--emerald-soft)' : '#ffffff',
                          color: isChecked ? '#0b5d47' : 'var(--text-primary)',
                        }}
                      >
                        {isChecked ? <CheckSquare size={16} /> : <Square size={16} />}
                        <span className="text-sm">{doc.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
