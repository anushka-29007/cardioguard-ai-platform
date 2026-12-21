import React, { useEffect, useState, useCallback } from 'react';
import { QrCode, Printer, ShieldOff, Users, Plus, Trash2, Accessibility, Phone } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';

export default function SafetyCircleTab() {
  const { notify, assistedMode, toggleAssistedMode } = useApp();
  const [cardData, setCardData] = useState(null);
  const [caregivers, setCaregivers] = useState([]);
  const [newCg, setNewCg] = useState({ name: '', relation: 'Spouse', phone: '', missedMedicineAlerts: true, appointmentAlerts: true });

  const load = useCallback(async () => {
    try {
      const [cRes, gRes] = await Promise.all([apiRequest('/patient/emergency-card'), apiRequest('/patient/caregivers')]);
      setCardData(cRes);
      setCaregivers(gRes.caregivers || []);
    } catch (err) {
      notify(err.message, 'error');
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const updateCard = async (patch) => {
    try {
      await apiRequest('/patient/emergency-card', { method: 'PUT', body: patch });
      notify('Emergency Heart Card privacy settings updated.', 'success');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const addCaregiver = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/patient/caregivers', { method: 'POST', body: newCg });
      notify('Family caregiver added with consent.', 'success');
      setNewCg({ name: '', relation: 'Spouse', phone: '', missedMedicineAlerts: true, appointmentAlerts: true });
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleCaregiver = async (cg, field) => {
    try {
      await apiRequest(`/patient/caregivers/${cg.id}`, { method: 'PATCH', body: { [field]: !cg[field] } });
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const removeCaregiver = async (id) => {
    try {
      await apiRequest(`/patient/caregivers/${id}`, { method: 'DELETE' });
      notify('Caregiver access revoked & removed.', 'info');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const card = cardData?.card;
  const payload = cardData?.payload;
  const qrValue = card?.active
    ? JSON.stringify({
        app: 'CARDIOGUARD AI Emergency Heart Card',
        token: card.token,
        name: payload?.name,
        bloodGroup: payload?.bloodGroup,
        allergies: payload?.allergies,
        medicines: payload?.medicines,
        emergencyContact: payload?.emergencyContact?.phone || 'Call 108',
        lastVerifiedECG: payload?.lastVerifiedECG,
      })
    : 'REVOKED BY PATIENT';

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      {/* Feature 28: Emergency Heart Card */}
      <div className="card">
        <div className="card-header no-print">
          <div>
            <h3 className="card-title">
              <QrCode size={18} style={{ color: 'var(--rose)' }} /> Emergency Heart Card (Printable QR) [NEW]
            </h3>
            <p className="card-subtitle">You choose exactly what the QR reveals and can revoke it anytime.</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print Card
            </button>
            <button
              className={`btn btn-sm ${card?.active ? 'btn-outline' : 'btn-emerald'}`}
              onClick={() => updateCard({ active: !card?.active })}
            >
              <ShieldOff size={14} /> {card?.active ? 'Revoke Card' : 'Reactivate Card'}
            </button>
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: 'center' }}>
          <div className="heart-card">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <div className="badge badge-rose">EMERGENCY HEART CARD · CALL 108</div>
                <h2 style={{ margin: '6px 0 2px', fontSize: '1.3rem' }}>{payload?.name || 'Patient'}</h2>
                <div className="text-xs text-muted">Blood Group: <strong>{payload?.bloodGroup}</strong> · Token: {card?.token}</div>
              </div>
              <div style={{ background: '#ffffff', padding: 10, borderRadius: 12, border: '1px solid #d6e4f0' }}>
                <QRCodeSVG value={qrValue} size={108} fgColor="#102a43" bgColor="#ffffff" />
              </div>
            </div>

            {!card?.active ? (
              <div className="alert alert-danger">
                <strong>Card Revoked:</strong> This QR code no longer shares any health information.
              </div>
            ) : (
              <div className="grid-2" style={{ gap: 8, fontSize: '0.82rem' }}>
                <div><strong>Allergies:</strong> {(payload?.allergies || []).join(', ') || 'None'}</div>
                <div><strong>Last Verified ECG:</strong> {payload?.lastVerifiedECG}</div>
                <div style={{ gridColumn: '1 / -1' }}><strong>Conditions:</strong> {(payload?.conditions || []).join(', ') || 'None'}</div>
                <div style={{ gridColumn: '1 / -1' }}><strong>Active Medicines:</strong> {(payload?.medicines || []).join(', ') || 'None'}</div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <strong>Emergency Contact:</strong>{' '}
                  {payload?.emergencyContact ? `${payload.emergencyContact.name} (${payload.emergencyContact.relation}) — ${payload.emergencyContact.phone}` : 'Hidden by patient'}
                </div>
              </div>
            )}
          </div>

          <div className="card-soft no-print">
            <strong className="text-sm">Privacy Controls (Opt-In & Revocable)</strong>
            <p className="text-xs text-muted" style={{ margin: '4px 0 10px' }}>Choose what paramedics or doctors see when scanning this card:</p>
            <div className="flex" style={{ flexDirection: 'column', gap: 8 }}>
              {[
                { key: 'showMedicines', label: 'Reveal Active Medicines' },
                { key: 'showAllergies', label: 'Reveal Allergies' },
                { key: 'showConditions', label: 'Reveal Key Conditions' },
                { key: 'showEmergencyContact', label: 'Reveal Emergency Contact' },
                { key: 'showLastECG', label: 'Reveal Last Verified ECG Date' },
              ].map((opt) => (
                <label key={opt.key} className="flex items-center gap-2 text-sm font-bold">
                  <input
                    type="checkbox"
                    checked={Boolean(card?.[opt.key])}
                    onChange={(e) => updateCard({ [opt.key]: e.target.checked })}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
            <button className="btn btn-soft btn-sm mt-3" onClick={() => updateCard({ regenerateToken: true })}>
              Regenerate QR Token
            </button>
          </div>
        </div>
      </div>

      {/* Feature 29: Family Caregiver Circle */}
      <div className="grid-2 no-print" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Users size={18} style={{ color: 'var(--primary)' }} /> Family Caregiver Circle [NEW]
              </h3>
              <p className="card-subtitle">Trusted relatives receive opt-in alerts; revoke anytime.</p>
            </div>
          </div>
          <div className="flex" style={{ flexDirection: 'column', gap: 10 }}>
            {caregivers.map((cg) => (
              <div key={cg.id} className="card-soft">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <strong>{cg.name}</strong> <span className="badge badge-teal">{cg.relation}</span>
                    <div className="text-xs text-muted">{cg.phone} · Added {cg.consentDate}</div>
                  </div>
                  <button className="btn btn-outline btn-sm" style={{ color: 'var(--rose)' }} onClick={() => removeCaregiver(cg.id)}>
                    <Trash2 size={13} /> Revoke
                  </button>
                </div>
                <div className="flex flex-wrap gap-3 mt-2 text-xs font-bold">
                  <label className="flex items-center gap-1">
                    <input type="checkbox" checked={cg.missedMedicineAlerts} onChange={() => toggleCaregiver(cg, 'missedMedicineAlerts')} />
                    Missed-Medicine Alerts
                  </label>
                  <label className="flex items-center gap-1">
                    <input type="checkbox" checked={cg.appointmentAlerts} onChange={() => toggleCaregiver(cg, 'appointmentAlerts')} />
                    Appointment Alerts
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex" style={{ flexDirection: 'column', gap: 16 }}>
          <form className="card" onSubmit={addCaregiver}>
            <h3 className="card-title mb-3">
              <Plus size={18} style={{ color: 'var(--emerald)' }} /> Add Trusted Family Member
            </h3>
            <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="field">
                <label>Name</label>
                <input className="input" required value={newCg.name} onChange={(e) => setNewCg({ ...newCg, name: e.target.value })} />
              </div>
              <div className="field">
                <label>Relation</label>
                <input className="input" value={newCg.relation} onChange={(e) => setNewCg({ ...newCg, relation: e.target.value })} />
              </div>
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label>Phone Number (SMS / IVR Alerts)</label>
                <input className="input" required value={newCg.phone} onChange={(e) => setNewCg({ ...newCg, phone: e.target.value })} placeholder="+91 98..." />
              </div>
            </div>
            <button type="submit" className="btn btn-primary w-full mt-3">
              Grant Opt-In Alert Access
            </button>
          </form>

          {/* Feature 27: Assisted & Basic-Phone Mode */}
          <div className="card">
            <h3 className="card-title mb-2">
              <Accessibility size={18} style={{ color: 'var(--emerald)' }} /> Basic-Phone & Assisted Mode [NEW]
            </h3>
            <p className="text-xs text-muted">
              Supports voice-call (IVR) & SMS reminders for non-smartphone users, offline queueing with auto-sync, and larger readable buttons for ASHA-assisted entry.
            </p>
            <div className="flex gap-2 flex-wrap mt-2">
              <button className={`btn btn-sm ${assistedMode ? 'btn-emerald' : 'btn-outline'}`} onClick={toggleAssistedMode}>
                <Accessibility size={14} /> {assistedMode ? 'Assisted Simple Mode: ON' : 'Enable Simple Mode'}
              </button>
              <span className="badge badge-teal"><Phone size={12} /> IVR/SMS Ready</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
