import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, getToken, setToken, getOfflineQueue, flushOfflineQueue } from '../api/client';
import { t } from '../i18n/translations';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [language, setLanguageState] = useState('en');
  const [assistedMode, setAssistedModeState] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [emergencyModal, setEmergencyModal] = useState(null);
  const [offlineCount, setOfflineCount] = useState(getOfflineQueue().length);
  const [speaking, setSpeaking] = useState(false);

  const notify = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('assisted-mode', assistedMode);
  }, [assistedMode]);

  useEffect(() => {
    const handleOnline = async () => {
      const res = await flushOfflineQueue();
      setOfflineCount(getOfflineQueue().length);
      if (res.synced > 0) notify(`Synced ${res.synced} offline action(s) to server.`, 'success');
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [notify]);

  useEffect(() => {
    const bootstrap = async () => {
      const token = getToken();
      if (!token) {
        setLoadingAuth(false);
        return;
      }
      try {
        const data = await apiRequest('/auth/me');
        setUser(data.user);
        setLanguageState(data.user.preferredLanguage || 'en');
        setAssistedModeState(Boolean(data.user.assistedMode));
      } catch {
        setToken(null);
      } finally {
        setLoadingAuth(false);
      }
    };
    bootstrap();
  }, []);

  const setLanguage = async (lang) => {
    setLanguageState(lang);
    if (user) {
      try {
        const data = await apiRequest('/auth/preferences', { method: 'PATCH', body: { preferredLanguage: lang } });
        setUser(data.user);
      } catch {}
    }
  };

  const toggleAssistedMode = async () => {
    const next = !assistedMode;
    setAssistedModeState(next);
    if (user) {
      try {
        const data = await apiRequest('/auth/preferences', { method: 'PATCH', body: { assistedMode: next } });
        setUser(data.user);
      } catch {}
    }
    notify(next ? 'Simple / Assisted Mode enabled (larger text & buttons).' : 'Standard mode restored.', 'info');
  };

  const login = async (email, password) => {
    const data = await apiRequest('/auth/login', { method: 'POST', body: { email, password } });
    setToken(data.token);
    setUser(data.user);
    setLanguageState(data.user.preferredLanguage || 'en');
    setAssistedModeState(Boolean(data.user.assistedMode));
    notify(`Welcome, ${data.user.name}`, 'success');
    return data.user;
  };

  const demoLogin = async (role) => {
    const data = await apiRequest('/auth/demo-login', { method: 'POST', body: { role } });
    setToken(data.token);
    setUser(data.user);
    setLanguageState(data.user.preferredLanguage || 'en');
    setAssistedModeState(Boolean(data.user.assistedMode));
    notify(`Signed in to demo ${role} dashboard.`, 'success');
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiRequest('/auth/register', { method: 'POST', body: payload });
    setToken(data.token);
    setUser(data.user);
    setLanguageState(data.user.preferredLanguage || 'en');
    notify('Account created successfully!', 'success');
    return data.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    stopSpeaking();
    notify('Signed out safely.', 'info');
  };

  const syncOffline = async () => {
    const res = await flushOfflineQueue();
    setOfflineCount(getOfflineQueue().length);
    if (res.synced > 0) notify(`Synced ${res.synced} saved offline record(s).`, 'success');
    else notify('All data is already synced.', 'info');
  };

  const triggerEmergency = (emergencyObj = null) => {
    setEmergencyModal(
      emergencyObj || {
        isEmergency: true,
        helpline: '108',
        messages: {
          en: {
            title: 'Seek Emergency Care Immediately — Call 108',
            body: 'If you or someone nearby has chest pain, pressure, breathlessness, cold sweat, left arm/jaw pain, or sudden fainting, do NOT wait for an online appointment or AI result.',
            steps: [
              'Call 108 (Ambulance) immediately or go to the nearest emergency hospital.',
              'Stop exertion and sit calmly with back supported.',
              'Do not drive yourself.',
              'Bring your Emergency Heart Card and current medicine strip if handy.',
            ],
          },
          hi: {
            title: 'तुरंत आपातकालीन चिकित्सा सहायता लें — 108 पर कॉल करें',
            body: 'यदि सीने में दर्द, दबाव, सांस लेने में तकलीफ, ठंडा पसीना या अचानक चक्कर आ रहे हों, तो ऑनलाइन अपॉइंटमेंट या AI परिणाम का इंतजार न करें।',
            steps: [
              'तुरंत 108 पर कॉल करें या नजदीकी अस्पताल जाएं।',
              'काम रोककर शांत बैठ जाएं।',
              'स्वयं वाहन न चलाएं।',
              'पास हो तो इमरजेंसी हार्ट कार्ड साथ रखें।',
            ],
          },
          mr: {
            title: 'तातडीने आपत्कालीन वैद्यकीय मदत घ्या — 108 वर कॉल करा',
            body: 'छातीत दुखणे, जडपणा, श्वास घेण्यास त्रास, थंड घाम किंवा चक्कर येत असल्यास AI किंवा ऑनलाइन अपॉइंटमेंटची वाट पाहू नका.',
            steps: [
              'तात्काळ 108 वर कॉल करा किंवा जवळच्या रुग्णालयात जा.',
              'शांतपणे बसा व कोणतेही काम थांबवा.',
              'स्वतः गाडी चालवू नका.',
              'जवळ असल्यास इमर्जन्सी हार्ट कार्ड सोबत ठेवा.',
            ],
          },
        },
      }
    );
  };

  const speakText = (text) => {
    if (!('speechSynthesis' in window)) {
      notify('Voice playback is not supported in this browser.', 'warning');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
    utter.rate = 0.92;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const tr = useCallback((path) => t(language, path), [language]);

  return (
    <AppContext.Provider
      value={{
        user,
        loadingAuth,
        language,
        setLanguage,
        assistedMode,
        toggleAssistedMode,
        login,
        demoLogin,
        register,
        logout,
        notify,
        emergencyModal,
        setEmergencyModal,
        triggerEmergency,
        offlineCount,
        setOfflineCount,
        syncOffline,
        speakText,
        stopSpeaking,
        speaking,
        tr,
      }}
    >
      {children}
      <div className="toast-container no-print">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            {toast.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
