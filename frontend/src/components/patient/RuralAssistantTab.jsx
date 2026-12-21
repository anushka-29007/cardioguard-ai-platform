import React, { useEffect, useState } from 'react';
import { MessageSquareHeart, Send, BookOpen, Languages } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { ReadAloudButton, VoiceInputButton } from '../common/VoiceControls';

export default function RuralAssistantTab() {
  const { language, setLanguage, notify, triggerEmergency } = useApp();
  const [glossary, setGlossary] = useState([]);
  const [input, setInput] = useState('');
  const [chat, setChat] = useState([
    {
      role: 'assistant',
      text:
        language === 'hi'
          ? 'नमस्ते! मैं कार्डियोगार्ड AI स्वास्थ्य सहायक हूँ। मुझसे ब्लड प्रेशर, कोलेस्ट्रॉल, ECG रिपोर्ट, आहार या सरकारी योजनाओं (MJPJAY / PM-JAY) के बारे में सरल भाषा में पूछें।'
          : language === 'mr'
          ? 'नमस्कार! मी कार्डिओगार्ड AI आरोग्य सहाय्यक आहे. मला रक्तदाब, कोलेस्ट्रॉल, ECG अहवाल, आहार किंवा सरकारी योजनांबद्दल (MJPJAY / PM-JAY) सोप्या भाषेत विचारा.'
          : 'Hello! I am the CARDIOGUARD AI Health Assistant. Ask me about blood pressure, cholesterol, ECG reports, heart-healthy food, government schemes, or questions to ask your cardiologist.',
      suggestions: [
        'Explain blood pressure numbers simply',
        'What is cholesterol (LDL & HDL)?',
        'How does MJPJAY / PM-JAY help?',
        'Help me prepare questions for my doctor',
      ],
    },
  ]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    apiRequest('/assistant/glossary').then((res) => setGlossary(res.glossary || [])).catch(() => {});
  }, []);

  const sendQuestion = async (questionText) => {
    const q = (questionText ?? input).trim();
    if (!q) return;
    setChat((prev) => [...prev, { role: 'user', text: q }]);
    setInput('');
    setSending(true);
    try {
      const res = await apiRequest('/assistant/chat', {
        method: 'POST',
        body: { question: q, language },
      });
      if (res.isEmergency && res.emergency) {
        triggerEmergency(res.emergency);
      }
      setChat((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.answer,
          disclaimer: res.disclaimer,
          suggestions: res.suggestedQuestions || [],
        },
      ]);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid-2" style={{ alignItems: 'start' }}>
      {/* Feature 19: Explainable AI Health Assistant */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="card-header" style={{ marginBottom: 4 }}>
          <div>
            <h3 className="card-title">
              <MessageSquareHeart size={18} style={{ color: 'var(--primary)' }} /> Multilingual AI Health Assistant
            </h3>
            <p className="card-subtitle">Voice-enabled guidance in English, Hindi & Marathi (emergency keywords trigger 108 bypass)</p>
          </div>
          <div className="lang-pills">
            <button className={`lang-pill ${language === 'en' ? 'active' : ''}`} onClick={() => setLanguage('en')}>EN</button>
            <button className={`lang-pill ${language === 'hi' ? 'active' : ''}`} onClick={() => setLanguage('hi')}>हिन्दी</button>
            <button className={`lang-pill ${language === 'mr' ? 'active' : ''}`} onClick={() => setLanguage('mr')}>मराठी</button>
          </div>
        </div>

        <div
          className="card-soft"
          style={{ maxHeight: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          {chat.map((m, idx) => (
            <div
              key={idx}
              style={{
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                background: m.role === 'user' ? 'var(--primary-soft)' : '#ffffff',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '10px 13px',
                maxWidth: '92%',
              }}
            >
              <div style={{ fontSize: '0.88rem', whiteSpace: 'pre-line' }}>{m.text}</div>
              {m.role === 'assistant' && (
                <div className="flex items-center gap-2 flex-wrap mt-2">
                  <ReadAloudButton text={m.text} />
                  {m.disclaimer && <span className="text-xs text-muted">{m.disclaimer}</span>}
                </div>
              )}
              {m.suggestions?.length > 0 && (
                <div className="chip-list mt-2">
                  {m.suggestions.map((sg, i) => (
                    <button key={i} className="btn btn-outline btn-sm" onClick={() => sendQuestion(sg)}>
                      {sg}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion();
          }}
          className="flex gap-2 flex-wrap"
        >
          <input
            className="input"
            style={{ flex: 1, minWidth: 180 }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={language === 'mr' ? 'तुमचा प्रश्न विचारा...' : language === 'hi' ? 'अपना सवाल पूछें...' : 'Ask about BP, ECG, diet, schemes...'}
          />
          <VoiceInputButton onTranscript={(txt) => setInput(txt)} size="md" />
          <button type="submit" className="btn btn-primary" disabled={sending}>
            <Send size={15} /> {sending ? '...' : 'Ask'}
          </button>
        </form>
      </div>

      {/* Feature 9 & 11: Simple-Language Medical Glossary */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <BookOpen size={18} style={{ color: 'var(--emerald)' }} /> Simple Medical Terms & Rural Guide
            </h3>
            <p className="card-subtitle">Plain-language audio explanations for patients & families</p>
          </div>
          <span className="badge badge-emerald"><Languages size={12} /> {language.toUpperCase()}</span>
        </div>

        <div className="flex" style={{ flexDirection: 'column', gap: 10 }}>
          {glossary.map((g, i) => {
            const explanation = g[language] || g.en;
            return (
              <div key={i} className="card-soft" style={{ padding: 12 }}>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <strong className="text-sm" style={{ color: 'var(--primary)' }}>{g.term}</strong>
                  <ReadAloudButton text={`${g.term}. ${explanation}`} />
                </div>
                <p className="text-sm text-muted" style={{ margin: 0 }}>{explanation}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
