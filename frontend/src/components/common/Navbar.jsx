import React from 'react';
import { HeartPulse, PhoneCall, Accessibility, RefreshCw, LogOut, ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function Navbar({ onRoleHint }) {
  const { user, language, setLanguage, assistedMode, toggleAssistedMode, offlineCount, syncOffline, logout, triggerEmergency, tr } = useApp();

  const roleLabel =
    user?.role === 'patient'
      ? tr('rolePatient')
      : user?.role === 'cardiologist'
      ? tr('roleDoctor')
      : tr('roleAdmin');

  return (
    <>
      <div className="emergency-strip no-print">
        <div className="flex items-center gap-2">
          <ShieldAlert size={15} />
          <span>{tr('emergencyStrip')}</span>
        </div>
        <button className="btn btn-danger btn-sm" onClick={() => triggerEmergency()}>
          <PhoneCall size={13} />
          <span>{tr('call108')}</span>
        </button>
      </div>

      <header className="topbar no-print">
        <div className="brand">
          <div className="brand-mark">
            <HeartPulse size={22} />
          </div>
          <div>
            <div className="brand-title">
              CARDIOGUARD <span>AI</span>
            </div>
            <div className="brand-sub">{tr('tagline')}</div>
          </div>
        </div>

        <div className="topbar-controls">
          <div className="lang-pills" role="group" aria-label="Language selector">
            <button className={`lang-pill ${language === 'en' ? 'active' : ''}`} onClick={() => setLanguage('en')}>
              EN
            </button>
            <button className={`lang-pill ${language === 'hi' ? 'active' : ''}`} onClick={() => setLanguage('hi')}>
              हिन्दी
            </button>
            <button className={`lang-pill ${language === 'mr' ? 'active' : ''}`} onClick={() => setLanguage('mr')}>
              मराठी
            </button>
          </div>

          <button
            className={`btn btn-sm ${assistedMode ? 'btn-emerald' : 'btn-outline'}`}
            onClick={toggleAssistedMode}
            title="Toggle larger text & high-contrast buttons for rural / assisted users"
          >
            <Accessibility size={14} />
            <span>{tr('assistedMode')}</span>
          </button>

          {offlineCount > 0 && (
            <button className="btn btn-soft btn-sm" onClick={syncOffline}>
              <RefreshCw size={13} />
              <span>
                {tr('offlineQueue')} ({offlineCount}) · {tr('syncNow')}
              </span>
            </button>
          )}

          {user && (
            <>
              <div className="badge badge-teal" style={{ padding: '6px 11px' }}>
                {roleLabel}: <strong style={{ marginLeft: 3 }}>{user.name}</strong>
              </div>
              <button className="btn btn-outline btn-sm" onClick={logout}>
                <LogOut size={14} />
                <span>{tr('logout')}</span>
              </button>
            </>
          )}
        </div>
      </header>
    </>
  );
}
