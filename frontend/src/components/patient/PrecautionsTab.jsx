import React, { useState } from 'react';
import { Salad, Footprints, ShieldCheck, CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { ReadAloudButton } from '../common/VoiceControls';

const TEACH_BACK_QUESTIONS = {
  en: [
    {
      q: 'When should you take your daily morning blood pressure tablet?',
      options: ['After breakfast every day as prescribed', 'Only when feeling dizzy', 'Not sure'],
      correctIndex: 0,
    },
    {
      q: 'If you suddenly feel chest pain or breathlessness, what should you do?',
      options: ['Wait for an online AI reply', 'Call 108 or go to emergency care immediately', 'Not sure'],
      correctIndex: 1,
    },
    {
      q: 'Which habit best helps protect your blood pressure?',
      options: ['Reducing salt (pickles/papad) & regular gentle walking', 'Eating extra salty snacks daily', 'Not sure'],
      correctIndex: 0,
    },
  ],
  hi: [
    {
      q: 'आपको सुबह की ब्लड प्रेशर की दवा कब लेनी चाहिए?',
      options: ['हर दिन नाश्ते के बाद डॉक्टर की सलाह अनुसार', 'सिर्फ चक्कर आने पर', 'पता नहीं'],
      correctIndex: 0,
    },
    {
      q: 'अगर अचानक सीने में दर्द या सांस लेने में तकलीफ हो तो क्या करें?',
      options: ['AI के जवाब का इंतजार करें', 'तुरंत 108 पर कॉल करें या इमरजेंसी जाएं', 'पता नहीं'],
      correctIndex: 1,
    },
    {
      q: 'ब्लड प्रेशर नियंत्रण में कौन सी आदत मदद करती है?',
      options: ['नमक कम खाना और रोज हल्की सैर करना', 'रोज अचार और पापड़ खाना', 'पता नहीं'],
      correctIndex: 0,
    },
  ],
  mr: [
    {
      q: 'तुम्ही सकाळची रक्तदाबाची गोळी कधी घ्यावी?',
      options: ['दररोज नाश्त्यानंतर डॉक्टरांच्या सल्ल्यानुसार', 'फक्त चक्कर आल्यावरच', 'खात्री नाही'],
      correctIndex: 0,
    },
    {
      q: 'अचानक छातीत दुखणे किंवा दम लागणे सुरू झाल्यास काय करावे?',
      options: ['AI उत्तराची वाट पहावी', 'तात्काळ 108 वर कॉल करावा किंवा इमर्जन्सीत जावे', 'खात्री नाही'],
      correctIndex: 1,
    },
    {
      q: 'रक्तदाब नियंत्रणात ठेवण्यासाठी कोणती सवय चांगली आहे?',
      options: ['मीठ कमी खाणे व नियमित हलके चालणे', 'रोज लोणचे-पापड जास्त खाणे', 'खात्री नाही'],
      correctIndex: 0,
    },
  ],
};

export default function PrecautionsTab({ carePlans = [], teachBackChecks = [], onRefresh }) {
  const { language, notify } = useApp();
  const questions = TEACH_BACK_QUESTIONS[language] || TEACH_BACK_QUESTIONS.en;
  const [selected, setSelected] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const plan = carePlans[0];

  const submitTeachBack = async (e) => {
    e.preventDefault();
    const answers = questions.map((item, idx) => ({
      question: item.q,
      selected: item.options[selected[idx] ?? 2],
      correct: selected[idx] === item.correctIndex,
    }));
    setBusy(true);
    try {
      const res = await apiRequest('/patient/teach-back', {
        method: 'POST',
        body: { carePlanId: plan?.id || 'general', language, answers },
      });
      setResult(res.check);
      notify(
        res.check.needsReExplanation
          ? 'Thank you! Unsure answers were flagged for your care team to explain again simply.'
          : 'Great job! All care-plan instructions understood clearly.',
        res.check.needsReExplanation ? 'warning' : 'success'
      );
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      {/* Doctor Care Plan */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <ShieldCheck size={18} style={{ color: 'var(--emerald)' }} />
              {plan ? plan.title : 'Heart-Healthy Precautions, Diet & Exercise'}
            </h3>
            <p className="card-subtitle">
              {plan ? `Approved by ${plan.doctorName} · Updated ${plan.updatedAt}` : 'General preventive guidance — follow your doctor’s plan.'}
            </p>
          </div>
          <ReadAloudButton
            text={`${plan?.title || 'Heart Care Guidance'}. ${(plan?.precautions || []).join('. ')}. ${(plan?.dietGuidance || []).join('. ')}`}
          />
        </div>

        <div className="grid-3">
          <div className="card-soft">
            <div className="flex items-center gap-2 font-bold mb-2" style={{ color: 'var(--emerald)' }}>
              <Salad size={17} /> Heart-Healthy Diet
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              {(plan?.dietGuidance || [
                'Prefer dals, seasonal vegetables, fruits, and whole grains (jowar, bajra, oats).',
                'Reduce added salt, pickles, papad, and packaged snacks.',
                'Limit oil & avoid deep-fried trans-fat foods.',
              ]).map((d, i) => (
                <li key={i} style={{ marginBottom: 6 }}>{d}</li>
              ))}
            </ul>
          </div>

          <div className="card-soft">
            <div className="flex items-center gap-2 font-bold mb-2" style={{ color: 'var(--primary)' }}>
              <Footprints size={17} /> Doctor-Approved Activity
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              {(plan?.exerciseGuidance || [
                'Gentle walking as approved by your cardiologist (stop if dizzy or breathless).',
                'Warm up slowly and stay hydrated.',
              ]).map((e, i) => (
                <li key={i} style={{ marginBottom: 6 }}>{e}</li>
              ))}
            </ul>
          </div>

          <div className="card-soft" style={{ background: '#fffaf0', borderColor: '#f2d9a0' }}>
            <div className="flex items-center gap-2 font-bold mb-2" style={{ color: 'var(--amber)' }}>
              <AlertTriangle size={17} /> Key Precautions
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', color: '#5c4316' }}>
              {(plan?.precautions || [
                'Never stop prescribed BP/sugar/heart medicines without consulting your doctor.',
                'Track home BP regularly and bring records to check-ups.',
                'Call 108 immediately for chest pain or sudden breathlessness.',
              ]).map((pr, i) => (
                <li key={i} style={{ marginBottom: 6 }}>{pr}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Feature 26: Teach-Back Understanding Check */}
      <form className="card" onSubmit={submitTeachBack}>
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <HelpCircle size={18} style={{ color: 'var(--violet)' }} /> Teach-Back Understanding Check [NEW]
            </h3>
            <p className="card-subtitle">
              Confirms instructions were truly understood — not only delivered. Unsure answers alert your care team to explain again in your language.
            </p>
          </div>
          <span className="badge badge-violet">Marathi / Hindi / English</span>
        </div>

        <div className="flex" style={{ flexDirection: 'column', gap: 14 }}>
          {questions.map((item, idx) => (
            <div key={idx} className="card-soft">
              <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <strong className="text-sm">
                  {idx + 1}. {item.q}
                </strong>
                <ReadAloudButton text={`${item.q}. Options: ${item.options.join(', ')}`} />
              </div>
              <div className="flex flex-wrap gap-2">
                {item.options.map((opt, oIdx) => (
                  <button
                    key={oIdx}
                    type="button"
                    className={`btn btn-sm ${selected[idx] === oIdx ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setSelected({ ...selected, [idx]: oIdx })}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3 mt-4">
          <button type="submit" className="btn btn-emerald" disabled={busy}>
            <CheckCircle2 size={15} /> {busy ? 'Checking...' : 'Submit Understanding Check'}
          </button>
          {teachBackChecks[0] && (
            <span className={`badge ${teachBackChecks[0].needsReExplanation ? 'badge-amber' : 'badge-emerald'}`}>
              Last check: {teachBackChecks[0].correctCount}/{teachBackChecks[0].totalCount} understood
              {teachBackChecks[0].needsReExplanation ? ' (Flagged for re-explanation)' : ''}
            </span>
          )}
        </div>

        {result && (
          <div className={`alert mt-3 ${result.needsReExplanation ? 'alert-warning' : 'alert-success'}`}>
            {result.needsReExplanation ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
            <span className="text-sm">
              {result.needsReExplanation
                ? `You got ${result.correctCount}/${result.totalCount} right. We have gently flagged this for your cardiologist’s care team to explain the ${result.missedCount} remaining item(s) clearly during follow-up.`
                : `Excellent! You confirmed all ${result.totalCount}/${result.totalCount} instructions clearly.`}
            </span>
          </div>
        )}
      </form>
    </div>
  );
}
