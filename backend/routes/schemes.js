const express = require('express');
const { getStore, persist } = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const SCHEMES = [
  {
    id: 'mjpjay-pmjay',
    name: 'MJPJAY + Ayushman Bharat PM-JAY (Maharashtra Integrated)',
    shortName: 'MJPJAY / PM-JAY',
    coverage: 'Reported cover up to ₹5 lakh per family per year (verify current packages on official portal)',
    scope: 'Maharashtra & National',
    heartProcedures: ['Angioplasty & Stent Procedures', 'Coronary Bypass Surgery (CABG)', 'Valve Repair / Replacement', 'Diagnostic Cardiac Work-up'],
    eligibilitySimple: {
      en: 'Eligible families under Maharashtra’s integrated MJPJAY and PM-JAY scheme categories (including yellow/orange ration card holders and eligible SECC/state categories). Final eligibility is confirmed by government authorities.',
      hi: 'महाराष्ट्र की एकीकृत MJPJAY और PM-JAY योजना के पात्र परिवार (पीला/केसरिया राशन कार्ड धारक और अन्य पात्र श्रेणियां)। अंतिम पात्रता सरकारी अधिकारी तय करते हैं।',
      mr: 'महाराष्ट्रातील एकत्रित MJPJAY व PM-JAY योजनेतील पात्र कुटुंबे (पिवळे/केशरी रेशन कार्ड धारक आणि इतर पात्र श्रेणी). अंतिम पात्रता सरकारी अधिकाऱ्यांकडून ठरवली जाते.',
    },
    documents: [
      { key: 'aadhaar', label: 'Aadhaar Card (patient & family head)' },
      { key: 'ration_card', label: 'Ration Card (Yellow / Orange / Antyodaya) or PM-JAY ID' },
      { key: 'hospital_slip', label: 'Doctor Referral / Diagnosis Report (ECG / Echo / Angiography)' },
      { key: 'income_cert', label: 'Income / Residence Proof (if requested by Arogyamitra desk)' },
    ],
    steps: [
      'Carry your Aadhaar card, ration card, and heart reports to an empanelled hospital.',
      'Meet the Arogyamitra help desk inside the hospital for free verification.',
      'Arogyamitra submits pre-authorisation online to the government portal.',
      'Receive cashless approved care once sanctioned by the authority.',
    ],
    officialUrl: 'https://www.jeevandayee.gov.in/',
    secondaryUrl: 'https://beneficiary.nha.gov.in/',
    lastVerified: 'December 2026 — Verify on official portal before applying',
  },
  {
    id: 'ran',
    name: 'Rashtriya Arogya Nidhi (RAN)',
    shortName: 'RAN Financial Aid',
    coverage: 'Financial assistance for major life-threatening cardiac conditions at designated government hospitals',
    scope: 'National (BPL / Eligible Low-Income)',
    heartProcedures: ['Major Cardiac Surgeries', 'Interventional Heart Procedures at Govt Tertiary Centres'],
    eligibilitySimple: {
      en: 'Below Poverty Line (BPL) patients suffering from major life-threatening heart diseases receiving treatment at super-speciality government hospitals.',
      hi: 'सरकारी सुपर-स्पेशलिटी अस्पतालों में गंभीर हृदय रोग का इलाज करा रहे गरीबी रेखा से नीचे (BPL) के मरीज।',
      mr: 'सरकारी सुपर-स्पेशालिटी रुग्णालयात गंभीर हृदयरोगावर उपचार घेणारे दारिद्र्यरेषेखालील (BPL) रुग्ण.',
    },
    documents: [
      { key: 'bpl_card', label: 'BPL / Income Certificate' },
      { key: 'aadhaar', label: 'Aadhaar Card' },
      { key: 'estimate', label: 'Hospital Treatment Estimate & Medical Certificate' },
      { key: 'ration_card', label: 'Ration Card Copy' },
    ],
    steps: [
      'Obtain a signed treatment cost estimate from the treating government hospital.',
      'Attach BPL/income proof and submit through the Medical Superintendent office.',
      'Approval and fund release are decided by the Ministry of Health & Family Welfare.',
    ],
    officialUrl: 'https://mohfw.gov.in/',
    secondaryUrl: 'https://pmjay.gov.in/',
    lastVerified: 'December 2026 — Verify on official portal before applying',
  },
  {
    id: 'cmrf-maharashtra',
    name: 'Chief Minister’s Relief Fund (CMRF) — Maharashtra',
    shortName: 'Maharashtra CMRF',
    coverage: 'Case-based financial aid for costly heart surgeries and emergencies for eligible Maharashtra residents',
    scope: 'Maharashtra',
    heartProcedures: ['Bypass Surgery', 'Pacemaker / Valve Surgery', 'Emergency Cardiac Care'],
    eligibilitySimple: {
      en: 'Economically weaker Maharashtra residents facing major medical expenses beyond other coverage.',
      hi: 'आर्थिक रूप से कमजोर महाराष्ट्र निवासी जिन्हें बड़े हृदय उपचार के लिए वित्तीय सहायता की आवश्यकता हो।',
      mr: 'मोठ्या हृदय उपचारांसाठी आर्थिक मदतीची गरज असलेले महाराष्ट्रातील आर्थिकदृष्ट्या दुर्बल रुग्ण.',
    },
    documents: [
      { key: 'aadhaar', label: 'Aadhaar Card & Maharashtra Domicile / Ration Card' },
      { key: 'income_cert', label: 'Tehsildar Income Certificate' },
      { key: 'estimate', label: 'Hospital Estimate Letter & Cardiac Reports' },
      { key: 'application', label: 'Signed CMRF Application Form' },
    ],
    steps: [
      'Collect the signed estimate letter from the treating hospital.',
      'Submit the application with income certificate on the official CMRF Maharashtra portal or Mantralaya desk.',
      'Track status via official SMS/portal reference number.',
    ],
    officialUrl: 'https://cmrf.maharashtra.gov.in/',
    secondaryUrl: 'https://abdm.gov.in/',
    lastVerified: 'December 2026 — Verify on official portal before applying',
  },
];

router.get('/', (req, res) => {
  res.json({
    schemes: SCHEMES,
    disclaimer: 'This platform helps patients discover potentially relevant schemes and prepare documents. Final eligibility, package coverage, and approval remain solely with official government authorities.',
  });
});

// Feature 30: Scheme Readiness Checklist (saved per patient)
router.get('/readiness', authenticate, (req, res) => {
  const store = getStore();
  const checks = store.schemeChecks.filter((sc) => sc.patientId === req.user.id);
  res.json({ checks });
});

router.put('/readiness/:schemeId', authenticate, (req, res) => {
  const store = getStore();
  const { checkedDocs = [] } = req.body || {};
  let rec = store.schemeChecks.find((sc) => sc.patientId === req.user.id && sc.schemeId === req.params.schemeId);
  if (!rec) {
    rec = { patientId: req.user.id, schemeId: req.params.schemeId, checkedDocs };
    store.schemeChecks.push(rec);
  } else {
    rec.checkedDocs = checkedDocs;
  }
  rec.updatedAt = new Date().toISOString().slice(0, 10);
  persist();
  res.json({ check: rec });
});

module.exports = router;
