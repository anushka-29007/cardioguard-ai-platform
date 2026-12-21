import React, { useState } from 'react';
import {
  HeartPulse,
  Stethoscope,
  Building2,
  UserRound,
  ShieldCheck,
  Languages,
  Activity,
  PhoneCall,
  Sparkles,
  FileText,
  Landmark,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function AuthLanding() {
  const { login, demoLogin, register, language, setLanguage, triggerEmergency, notify } = useApp();
  const [mode, setMode] = useState('login');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: 'patient@cardioguard.ai',
    password: '',
    role: 'patient',
    preferredLanguage: language,
    village: '',
    phone: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register({ ...form, preferredLanguage: language });
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async (role) => {
    setBusy(true);
    try {
      await demoLogin(role);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-container">
        {/* Top bar */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="brand">
            <div className="brand-mark">
              <HeartPulse size={24} />
            </div>
            <div>
              <div className="brand-title" style={{ fontSize: '1.25rem' }}>
                CARDIOGUARD <span>AI</span>
              </div>
              <div className="brand-sub">Understand the Risk. Connect the Care. Protect the Heart.</div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="lang-pills">
              <button className={`lang-pill ${language === 'en' ? 'active' : ''}`} onClick={() => setLanguage('en')}>
                English
              </button>
              <button className={`lang-pill ${language === 'hi' ? 'active' : ''}`} onClick={() => setLanguage('hi')}>
                हिन्दी
              </button>
              <button className={`lang-pill ${language === 'mr' ? 'active' : ''}`} onClick={() => setLanguage('mr')}>
                मराठी
              </button>
            </div>
            <button className="btn btn-danger btn-sm" onClick={() => triggerEmergency()}>
              <PhoneCall size={13} />
              <span>Emergency 108</span>
            </button>
          </div>
        </div>

        {/* Hero + Auth Grid */}
        <div className="auth-grid">
          <div>
            <div className="badge badge-teal mb-3">
              <Sparkles size={13} />
              <span>Closed Heart-Care Loop · Multilingual · Doctor-Connected</span>
            </div>
            <h1 style={{ fontSize: '2.2rem', lineHeight: 1.15, margin: '0 0 12px', letterSpacing: '-0.03em' }}>
              Smarter, Accessible <span style={{ color: 'var(--primary)' }}>Heart Healthcare</span> for Patients, Cardiologists & Hospitals
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', margin: '0 0 20px' }}>
              A unified, medical-grade platform connecting AI-supported preliminary risk checks, the{' '}
              <strong>WHO South Asia 10-Year Risk Predictor</strong>, digital OCR medical reports with{' '}
              <strong>Health Data Trust Labels</strong>, daily medicine reminders, Marathi/Hindi/English voice support,
              government schemes (MJPJAY / PM-JAY), and <strong>CareLink</strong> equipment-to-patient alerts.
            </p>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="card-soft">
                <div className="flex items-center gap-2 font-bold mb-1" style={{ color: 'var(--primary)' }}>
                  <Activity size={16} /> Explainable AI + WHO 10-Yr Chart
                </div>
                <p className="text-sm text-muted" style={{ margin: 0 }}>
                  Factor-by-factor explanations, lab & non-lab South Asia risk modes, and mandatory doctor review.
                </p>
              </div>
              <div className="card-soft">
                <div className="flex items-center gap-2 font-bold mb-1" style={{ color: 'var(--emerald)' }}>
                  <Languages size={16} /> Rural & Multilingual Support
                </div>
                <p className="text-sm text-muted" style={{ margin: 0 }}>
                  English, Hindi & Marathi UI, voice input/audio playback, Assisted Mode, IVR/SMS & ASHA support.
                </p>
              </div>
              <div className="card-soft">
                <div className="flex items-center gap-2 font-bold mb-1" style={{ color: 'var(--violet)' }}>
                  <FileText size={16} /> Trust-Labelled Reports & CareLink
                </div>
                <p className="text-sm text-muted" style={{ margin: 0 }}>
                  Every value shows source & date. Down ECG/Echo machines warn affected patients before travel.
                </p>
              </div>
              <div className="card-soft">
                <div className="flex items-center gap-2 font-bold mb-1" style={{ color: 'var(--amber)' }}>
                  <Landmark size={16} /> MJPJAY / PM-JAY & Readiness
                </div>
                <p className="text-sm text-muted" style={{ margin: 0 }}>
                  Plain-language scheme guidance, official portals & interactive document readiness checklist.
                </p>
              </div>
            </div>

            <div className="alert alert-warning mt-4">
              <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Clinical Safety Notice:</strong> AI features act strictly as educational decision-support
                demonstrations and do <strong>not</strong> replace a cardiologist’s diagnosis or treatment. For chest
                pain or breathlessness, call <strong>108</strong> immediately.
              </div>
            </div>
          </div>

          {/* Auth Card */}
          <div className="card clinical-pattern" style={{ padding: 24, boxShadow: 'var(--shadow-lg)' }}>
            <div className="subtabs w-full mb-4" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
              <button className={`subtab ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>
                Sign In
              </button>
              <button className={`subtab ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex" style={{ flexDirection: 'column', gap: 12 }}>
              {mode === 'register' && (
                <>
                  <div className="field">
                    <label>Full Name</label>
                    <input
                      className="input"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Ramesh Patil"
                    />
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field">
                      <label>Role</label>
                      <select
                        className="select"
                        value={form.role}
                        onChange={(e) => setForm({ ...form, role: e.target.value })}
                      >
                        <option value="patient">Patient</option>
                        <option value="cardiologist">Cardiologist</option>
                        <option value="admin">Hospital Admin</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Village / City</label>
                      <input
                        className="input"
                        value={form.village}
                        onChange={(e) => setForm({ ...form, village: e.target.value })}
                        placeholder="e.g. Baramati, Pune"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="field">
                <label>Email Address</label>
                <input
                  className="input"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@hospital.org"
                />
              </div>

              <div className="field">
                <label>Password</label>
                <input
                  className="input"
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={mode === 'login' ? 'Demo password: Demo@123' : 'Create a password'}
                />
              </div>

              <button type="submit" className="btn btn-primary w-full mt-2" disabled={busy}>
                <CheckCircle2 size={16} />
                <span>{busy ? 'Please wait...' : mode === 'login' ? 'Sign In to Dashboard' : 'Register & Continue'}</span>
              </button>
            </form>

            <div style={{ borderTop: '1px solid var(--border)', marginTop: 18, paddingTop: 14 }}>
              <div className="text-xs font-bold text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Instant Prototype Demo Access (Password: Demo@123)
              </div>
              <div className="demo-role-grid">
                <button className="demo-role-btn" disabled={busy} onClick={() => handleDemo('patient')}>
                  <UserRound size={20} style={{ color: 'var(--primary)' }} />
                  <div className="font-bold text-sm mt-1">Patient</div>
                  <div className="text-xs text-muted">Ramesh Patil</div>
                </button>
                <button className="demo-role-btn" disabled={busy} onClick={() => handleDemo('cardiologist')}>
                  <Stethoscope size={20} style={{ color: 'var(--emerald)' }} />
                  <div className="font-bold text-sm mt-1">Cardiologist</div>
                  <div className="text-xs text-muted">Dr. Ananya Mehta</div>
                </button>
                <button className="demo-role-btn" disabled={busy} onClick={() => handleDemo('admin')}>
                  <Building2 size={20} style={{ color: 'var(--violet)' }} />
                  <div className="font-bold text-sm mt-1">Hospital Admin</div>
                  <div className="text-xs text-muted">Vikram Joshi</div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
