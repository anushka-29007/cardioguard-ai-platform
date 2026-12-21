import React from 'react';
import { PhoneCall, AlertTriangle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ReadAloudButton } from './VoiceControls';

export default function EmergencyBanner() {
  const { emergencyModal, setEmergencyModal, language } = useApp();
  if (!emergencyModal) return null;

  const msg = emergencyModal.messages?.[language] || emergencyModal.messages?.en;

  return (
    <div className="modal-backdrop no-print" role="dialog" aria-modal="true">
      <div
        className="modal-panel"
        style={{
          border: '2px solid #c62e3d',
          background: 'linear-gradient(180deg, #fff6f7 0%, #ffffff 34%)',
        }}
      >
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: '#fdecef',
                color: '#c62e3d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AlertTriangle size={24} />
            </div>
            <div>
              <div className="badge badge-rose mb-1">EMERGENCY SAFETY BYPASS</div>
              <h2 style={{ margin: 0, fontSize: '1.18rem', color: '#8c1b27' }}>{msg?.title}</h2>
            </div>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => setEmergencyModal(null)}>
            <X size={16} />
          </button>
        </div>

        <p style={{ color: '#415c74', fontSize: '0.94rem', marginTop: 6 }}>{msg?.body}</p>

        <div className="card-soft mt-3" style={{ borderColor: '#f2c4cb', background: '#fff8f9' }}>
          <strong style={{ color: '#8c1b27', fontSize: '0.86rem' }}>Immediate Safety Steps:</strong>
          <ul style={{ margin: '8px 0 0', paddingLeft: 20, color: '#102a43', fontSize: '0.88rem' }}>
            {(msg?.steps || []).map((s, idx) => (
              <li key={idx} style={{ marginBottom: 4 }}>
                {s}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3 mt-4">
          <div className="flex items-center gap-2 flex-wrap">
            <a href="tel:108" className="btn btn-danger" style={{ fontSize: '1rem', padding: '11px 22px' }}>
              <PhoneCall size={18} />
              <span>Call 108 Ambulance Now</span>
            </a>
            <ReadAloudButton text={`${msg?.title}. ${msg?.body} ${(msg?.steps || []).join('. ')}`} size="md" />
          </div>
          <button className="btn btn-outline" onClick={() => setEmergencyModal(null)}>
            Close Notice
          </button>
        </div>
      </div>
    </div>
  );
}
