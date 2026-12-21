/**
 * Feature 21: Smart Data Quality Checker
 * Feature 22: Emergency Warning and Safety Guidance (108 trigger)
 */

const { isOutdated } = require('./riskEngine');

const EMERGENCY_KEYWORDS = [
  'chest pain', 'chest pressure', 'chest tightness', 'heavy chest', 'crushing pain',
  'breathless', 'shortness of breath', 'difficulty breathing', 'can\'t breathe', 'gasping',
  'pain in left arm', 'left arm pain', 'jaw pain', 'cold sweat', 'sweating heavily',
  'fainted', 'unconscious', 'collapsed', 'heart attack', 'severe dizziness', 'stroke',
  'slurred speech', 'face drooping', 'weakness one side',
  // Hindi terms
  'सीने में दर्द', 'छाती में दर्द', 'सांस लेने में तकलीफ', 'सांस फूलना', 'बेहोशी', 'दिल का दौरा', 'पसीना',
  // Marathi terms
  'छातीत दुखणे', 'छाती दुखत', 'छातीत जडपणा', 'श्वास घेण्यास त्रास', 'दम लागणे', 'बेशुद्ध', 'हृदयविकाराचा झटका', 'घाम येणे',
];

function checkEmergencySymptoms(textOrList) {
  const combined = Array.isArray(textOrList)
    ? textOrList.join(' ').toLowerCase()
    : String(textOrList || '').toLowerCase();

  const matched = [];
  for (const kw of EMERGENCY_KEYWORDS) {
    if (combined.includes(kw.toLowerCase())) {
      matched.push(kw);
    }
  }

  if (matched.length === 0) {
    return { isEmergency: false, matched: [] };
  }

  return {
    isEmergency: true,
    matched,
    helpline: '108',
    messages: {
      en: {
        title: 'Seek Emergency Care Immediately — Call 108',
        body: 'Your reported symptoms could indicate a serious cardiac emergency. Do NOT wait for an online appointment, AI assessment, or reply from the app. Call 108 (Ambulance) or go to the nearest hospital emergency department immediately.',
        steps: [
          'Call 108 or ask a family member to take you to the nearest emergency hospital.',
          'Stop physical exertion immediately and sit or rest comfortably.',
          'Do not drive yourself.',
          'Keep your Emergency Heart Card / medicine list ready if easily reachable.',
        ],
      },
      hi: {
        title: 'तुरंत आपातकालीन चिकित्सा सहायता लें — 108 पर कॉल करें',
        body: 'आपके द्वारा बताए गए लक्षण गंभीर हृदय समस्या का संकेत हो सकते हैं। ऑनलाइन अपॉइंटमेंट या AI रिपोर्ट की प्रतीक्षा न करें। तुरंत 108 (एम्बुलेंस) पर कॉल करें या नजदीकी अस्पताल जाएं।',
        steps: [
          'तुरंत 108 पर कॉल करें या किसी परिजन से नजदीकी अस्पताल ले जाने को कहें।',
          'सभी काम रोककर तुरंत आराम से बैठ जाएं।',
          'खुद गाड़ी न चलाएं।',
          'पास हो तो अपना इमरजेंसी हार्ट कार्ड / दवाइयों की सूची साथ रखें।',
        ],
      },
      mr: {
        title: 'तातडीने आपत्कालीन वैद्यकीय मदत घ्या — 108 वर कॉल करा',
        body: 'तुम्ही सांगितलेली लक्षणे गंभीर हृदयविकाराची असू शकतात. ऑनलाइन अपॉइंटमेंट किंवा AI अहवालाची वाट पाहू नका. त्वरित 108 (रुग्णवाहिका) ला कॉल करा किंवा जवळच्या रुग्णालयात जा.',
        steps: [
          'तात्काळ 108 वर कॉल करा किंवा कुटुंबातील सदस्याला जवळच्या रुग्णालयात नेण्यास सांगा.',
          'सर्व कामे थांबवून शांतपणे बसा.',
          'स्वतः वाहन चालवू नका.',
          'जवळ असल्यास तुमचे इमर्जन्सी हार्ट कार्ड / औषधांची यादी सोबत ठेवा.',
        ],
      },
    },
  };
}

function runDataQualityCheck(profile, reports = []) {
  const issues = [];
  if (!profile) {
    return {
      score: 0,
      status: 'Incomplete',
      issues: [{ severity: 'high', field: 'Profile', message: 'No health profile found. Please complete your basic details.' }],
    };
  }

  const requiredFields = [
    { key: 'age', label: 'Age' },
    { key: 'sex', label: 'Biological Sex' },
    { key: 'systolicBP', label: 'Systolic Blood Pressure' },
    { key: 'diastolicBP', label: 'Diastolic Blood Pressure' },
    { key: 'cholesterol', label: 'Total Cholesterol' },
    { key: 'fastingGlucose', label: 'Fasting Blood Sugar' },
    { key: 'emergencyContact', label: 'Emergency Contact' },
  ];

  const getVal = (f) => {
    const v = profile[f];
    if (v && typeof v === 'object' && 'value' in v) return v.value;
    if (f === 'emergencyContact') return v?.phone;
    return v;
  };

  let presentCount = 0;
  for (const item of requiredFields) {
    const v = getVal(item.key);
    if (v === undefined || v === null || v === '') {
      issues.push({
        severity: 'medium',
        field: item.label,
        type: 'missing',
        message: `${item.label} is missing. AI will NOT assume this value is normal.`,
      });
    } else {
      presentCount++;
    }
  }

  // Consistency checks
  const sbp = Number(getVal('systolicBP'));
  const dbp = Number(getVal('diastolicBP'));
  if (sbp && dbp) {
    if (sbp <= dbp) {
      issues.push({
        severity: 'high',
        field: 'Blood Pressure',
        type: 'inconsistent',
        message: `Inconsistent BP entry: Systolic (${sbp}) should be higher than Diastolic (${dbp}). Please verify.`,
      });
    }
    if (sbp > 240 || sbp < 70 || dbp > 150 || dbp < 40) {
      issues.push({
        severity: 'high',
        field: 'Blood Pressure',
        type: 'outlier',
        message: `Unusual BP reading (${sbp}/${dbp} mmHg). Please re-check your monitor or ask your doctor.`,
      });
    }
  }

  const chol = Number(getVal('cholesterol'));
  if (chol && (chol < 80 || chol > 450)) {
    issues.push({
      severity: 'high',
      field: 'Cholesterol',
      type: 'outlier',
      message: `Unusual cholesterol value (${chol} mg/dL). Please confirm the unit (mg/dL vs mmol/L).`,
    });
  }

  const hr = Number(getVal('heartRate'));
  if (hr && (hr < 35 || hr > 190)) {
    issues.push({
      severity: 'high',
      field: 'Heart Rate',
      type: 'outlier',
      message: `Unusual resting heart rate (${hr} bpm). Please verify.`,
    });
  }

  // Outdated & trust checks
  for (const field of ['systolicBP', 'cholesterol', 'fastingGlucose']) {
    const obj = profile[field];
    if (obj && typeof obj === 'object' && obj.value) {
      if (isOutdated(obj.date, 180)) {
        issues.push({
          severity: 'medium',
          field,
          type: 'outdated',
          message: `${field} reading dated ${obj.date || 'unknown'} is older than 6 months. Consider updating.`,
        });
      }
      if (obj.source !== 'doctor-verified') {
        issues.push({
          severity: 'low',
          field,
          type: 'unverified',
          message: `${field} is marked "${obj.source || 'patient-entered'}" and awaits cardiologist verification.`,
        });
      }
    }
  }

  // Reports check
  const ecgReports = reports.filter((r) => r.category === 'ECG');
  if (ecgReports.length === 0) {
    issues.push({
      severity: 'low',
      field: 'ECG Report',
      type: 'missing',
      message: 'No ECG report uploaded yet. Adding a recent ECG helps your cardiologist review your heart rhythm.',
    });
  } else {
    const latest = ecgReports.sort((a, b) => new Date(b.reportDate) - new Date(a.reportDate))[0];
    if (isOutdated(latest.reportDate, 365)) {
      issues.push({
        severity: 'medium',
        field: 'ECG Report',
        type: 'outdated',
        message: `Latest ECG (${latest.reportDate}) is over 1 year old. Ask your cardiologist if a repeat ECG is needed.`,
      });
    }
  }

  const baseScore = Math.round((presentCount / requiredFields.length) * 100);
  const highPenalty = issues.filter((i) => i.severity === 'high').length * 15;
  const score = Math.max(10, Math.min(100, baseScore - highPenalty));
  const status = score >= 80 ? 'Good' : score >= 55 ? 'Needs Review' : 'Incomplete';

  return { score, status, issues };
}

module.exports = { checkEmergencySymptoms, runDataQualityCheck };
