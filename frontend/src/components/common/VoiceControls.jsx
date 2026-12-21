import React, { useState } from 'react';
import { Volume2, VolumeX, Mic, MicOff } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ReadAloudButton({ text, size = 'sm', label }) {
  const { speakText, stopSpeaking, speaking, tr } = useApp();
  return (
    <button
      type="button"
      className={`btn btn-soft ${size === 'sm' ? 'btn-sm' : ''} no-print`}
      onClick={() => (speaking ? stopSpeaking() : speakText(text))}
      title="Audio explanation in selected language"
    >
      {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
      <span>{label || (speaking ? tr('stopVoice') : tr('readAloud'))}</span>
    </button>
  );
}

export function VoiceInputButton({ onTranscript, size = 'sm' }) {
  const { language, notify, tr } = useApp();
  const [listening, setListening] = useState(false);

  const startListening = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      notify('Voice typing is supported in Chrome / Edge browsers.', 'warning');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => {
      setListening(false);
      notify('Could not capture voice. Please try speaking again.', 'warning');
    };
    rec.onresult = (e) => {
      const txt = e.results?.[0]?.[0]?.transcript || '';
      if (txt && onTranscript) onTranscript(txt);
    };
    rec.start();
  };

  return (
    <button
      type="button"
      className={`btn ${listening ? 'btn-danger' : 'btn-outline'} ${size === 'sm' ? 'btn-sm' : ''} no-print`}
      onClick={startListening}
      title="Voice input (Marathi / Hindi / English)"
    >
      {listening ? <MicOff size={14} /> : <Mic size={14} />}
      <span>{listening ? 'Listening...' : tr('voiceInput')}</span>
    </button>
  );
}
