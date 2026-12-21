const bcrypt = require('bcryptjs');
const { calculatePreliminaryRisk, calculateWho10YearRisk } = require('../services/riskEngine');
const { buildCareLinkAlerts } = require('../services/careLinkEngine');

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

async function seedDemoData(store, makeId) {
  const pw = await bcrypt.hash('Demo@123', 10);

  // Users: 3 Patients, 2 Cardiologists, 1 Hospital Administrator
  const patient1 = {
    id: 'pat_ramesh',
    name: 'Ramesh Patil',
    email: 'patient@cardioguard.ai',
    passwordHash: pw,
    role: 'patient',
    preferredLanguage: 'mr',
    phone: '+91 98220 44101',
    village: 'Baramati, Pune (Rural)',
    assistedMode: false,
    consentGiven: true,
    createdAt: new Date().toISOString(),
  };

  const patient2 = {
    id: 'pat_sunita',
    name: 'Sunita Deshmukh',
    email: 'sunita@cardioguard.ai',
    passwordHash: pw,
    role: 'patient',
    preferredLanguage: 'hi',
    phone: '+91 98220 44102',
    village: 'Khed, Satara',
    assistedMode: true,
    consentGiven: true,
    createdAt: new Date().toISOString(),
  };

  const patient3 = {
    id: 'pat_imran',
    name: 'Imran Shaikh',
    email: 'imran@cardioguard.ai',
    passwordHash: pw,
    role: 'patient',
    preferredLanguage: 'en',
    phone: '+91 98220 44103',
    village: 'Indapur, Pune',
    assistedMode: false,
    consentGiven: true,
    createdAt: new Date().toISOString(),
  };

  const doctor1 = {
    id: 'doc_mehta',
    name: 'Dr. Ananya Mehta',
    email: 'doctor@cardioguard.ai',
    passwordHash: pw,
    role: 'cardiologist',
    preferredLanguage: 'en',
    phone: '+91 98500 11220',
    specialization: 'Interventional Cardiologist (MD, DM)',
    hospital: 'Sahyadri Rural-Connected Heart Centre, Pune',
    consentGiven: true,
    createdAt: new Date().toISOString(),
  };

  const doctor2 = {
    id: 'doc_kulkarni',
    name: 'Dr. Rajesh Kulkarni',
    email: 'kulkarni@cardioguard.ai',
    passwordHash: pw,
    role: 'cardiologist',
    preferredLanguage: 'mr',
    phone: '+91 98500 11221',
    specialization: 'Preventive Cardiologist (MD)',
    hospital: 'District Heart Care Wing, Satara',
    consentGiven: true,
    createdAt: new Date().toISOString(),
  };

  const admin1 = {
    id: 'adm_joshi',
    name: 'Vikram Joshi',
    email: 'admin@cardioguard.ai',
    passwordHash: pw,
    role: 'admin',
    preferredLanguage: 'en',
    phone: '+91 98500 99001',
    hospital: 'Sahyadri Rural-Connected Heart Centre, Pune',
    consentGiven: true,
    createdAt: new Date().toISOString(),
  };

  store.users.push(patient1, patient2, patient3, doctor1, doctor2, admin1);

  // Profiles with explicit Trust Labels (Feature 24)
  const profile1 = {
    userId: patient1.id,
    age: 56,
    sex: 'male',
    heightCm: 168,
    weightKg: 76,
    bmi: { value: 26.9, source: 'patient-entered', date: daysAgo(12) },
    bloodGroup: 'B+',
    systolicBP: { value: 146, source: 'doctor-verified', date: daysAgo(10), verifiedBy: 'Dr. Ananya Mehta' },
    diastolicBP: { value: 92, source: 'doctor-verified', date: daysAgo(10), verifiedBy: 'Dr. Ananya Mehta' },
    heartRate: { value: 82, source: 'ocr-extracted', date: daysAgo(20), confidence: 0.88 },
    cholesterol: { value: 224, source: 'ocr-extracted', date: daysAgo(20), confidence: 0.91 },
    hdl: { value: 41, source: 'ocr-extracted', date: daysAgo(20), confidence: 0.68 },
    ldl: { value: 148, source: 'ocr-extracted', date: daysAgo(20), confidence: 0.86 },
    fastingGlucose: { value: 132, source: 'patient-entered', date: daysAgo(35) },
    smoking: 'current',
    diabetes: true,
    hypertension: true,
    knownCVD: false,
    physicalActivity: 'low',
    dietType: 'Vegetarian — high salt snacks reported',
    allergies: ['Penicillin'],
    conditions: ['High Blood Pressure', 'Type 2 Diabetes'],
    familyHistory: ['Father had heart attack at age 60'],
    currentSymptoms: ['Mild fatigue on climbing stairs'],
    emergencyContact: { name: 'Savita Patil', phone: '+91 98220 44199', relation: 'Spouse' },
    ashaWorker: { name: 'Meera Kale (ASHA)', phone: '+91 97650 11022', consent: true },
  };

  const profile2 = {
    userId: patient2.id,
    age: 62,
    sex: 'female',
    heightCm: 155,
    weightKg: 64,
    bmi: { value: 26.6, source: 'patient-entered', date: daysAgo(25) },
    bloodGroup: 'O+',
    systolicBP: { value: 154, source: 'patient-entered', date: daysAgo(4) },
    diastolicBP: { value: 94, source: 'patient-entered', date: daysAgo(4) },
    heartRate: { value: 88, source: 'ocr-extracted', date: daysAgo(40), confidence: 0.84 },
    cholesterol: { value: 242, source: 'ocr-extracted', date: daysAgo(210), confidence: 0.82 }, // intentionally outdated!
    hdl: { value: 46, source: 'ocr-extracted', date: daysAgo(210), confidence: 0.79 },
    ldl: { value: 162, source: 'ocr-extracted', date: daysAgo(210), confidence: 0.81 },
    fastingGlucose: { value: 112, source: 'patient-entered', date: daysAgo(15) },
    smoking: 'never',
    diabetes: false,
    hypertension: true,
    knownCVD: false,
    physicalActivity: 'low',
    dietType: 'Mixed',
    allergies: ['None reported'],
    conditions: ['Hypertension'],
    familyHistory: ['Mother had stroke at age 68'],
    currentSymptoms: ['Occasional dizziness'],
    emergencyContact: { name: 'Prakash Deshmukh', phone: '+91 98220 44888', relation: 'Son' },
    ashaWorker: { name: 'Lata Pawar (ASHA)', phone: '+91 97650 22033', consent: true },
  };

  const profile3 = {
    userId: patient3.id,
    age: 44,
    sex: 'male',
    heightCm: 174,
    weightKg: 71,
    bmi: { value: 23.4, source: 'doctor-verified', date: daysAgo(8), verifiedBy: 'Dr. Ananya Mehta' },
    bloodGroup: 'A+',
    systolicBP: { value: 126, source: 'doctor-verified', date: daysAgo(8), verifiedBy: 'Dr. Ananya Mehta' },
    diastolicBP: { value: 82, source: 'doctor-verified', date: daysAgo(8), verifiedBy: 'Dr. Ananya Mehta' },
    heartRate: { value: 72, source: 'doctor-verified', date: daysAgo(8), verifiedBy: 'Dr. Ananya Mehta' },
    cholesterol: { value: 184, source: 'doctor-verified', date: daysAgo(14), verifiedBy: 'Dr. Ananya Mehta' },
    hdl: { value: 52, source: 'doctor-verified', date: daysAgo(14), verifiedBy: 'Dr. Ananya Mehta' },
    ldl: { value: 112, source: 'doctor-verified', date: daysAgo(14), verifiedBy: 'Dr. Ananya Mehta' },
    fastingGlucose: { value: 94, source: 'doctor-verified', date: daysAgo(14), verifiedBy: 'Dr. Ananya Mehta' },
    smoking: 'former',
    diabetes: false,
    hypertension: false,
    knownCVD: false,
    physicalActivity: 'active',
    dietType: 'Balanced home meals',
    allergies: ['None reported'],
    conditions: [],
    familyHistory: [],
    currentSymptoms: [],
    emergencyContact: { name: 'Amina Shaikh', phone: '+91 98220 44777', relation: 'Spouse' },
    ashaWorker: { name: '', phone: '', consent: false },
  };

  store.profiles.push(profile1, profile2, profile3);

  // Digital Medical Reports (Feature 2 + Feature 20 OCR Extraction)
  store.reports.push(
    {
      id: 'rep_1',
      patientId: patient1.id,
      title: '12-Lead Resting ECG Report',
      category: 'ECG',
      reportDate: daysAgo(20),
      fileName: 'ramesh_ecg_2026.pdf',
      fileUrl: null,
      mimeType: 'application/pdf',
      ocrStatus: 'doctor-verified',
      sharedWithDoctor: true,
      verifiedByDoctor: 'Dr. Ananya Mehta',
      notes: 'Normal sinus rhythm, mild left ventricular strain — follow up in 4 weeks.',
      extractedValues: [
        { field: 'heartRate', label: 'Heart Rate', value: 82, unit: 'bpm', confidence: 0.94, source: 'doctor-verified', unclear: false },
        { field: 'qtc', label: 'QTc Interval', value: 422, unit: 'ms', confidence: 0.91, source: 'doctor-verified', unclear: false },
        { field: 'rhythm', label: 'Rhythm', value: 'Normal Sinus Rhythm', unit: '', confidence: 0.92, source: 'doctor-verified', unclear: false },
      ],
      createdAt: daysAgo(20),
    },
    {
      id: 'rep_2',
      patientId: patient1.id,
      title: 'Lipid Profile & Blood Sugar Panel',
      category: 'Cholesterol',
      reportDate: daysAgo(20),
      fileName: 'ramesh_lipid_panel.png',
      fileUrl: null,
      mimeType: 'image/png',
      ocrStatus: 'extracted',
      sharedWithDoctor: true,
      verifiedByDoctor: null,
      notes: 'Uploaded from rural PHC lab scan. HDL value slightly faint — verify before clinical action.',
      extractedValues: [
        { field: 'cholesterol', label: 'Total Cholesterol', value: 224, unit: 'mg/dL', confidence: 0.91, source: 'ocr-extracted', unclear: false },
        { field: 'ldl', label: 'LDL Cholesterol', value: 148, unit: 'mg/dL', confidence: 0.86, source: 'ocr-extracted', unclear: false },
        { field: 'hdl', label: 'HDL Cholesterol', value: 41, unit: 'mg/dL', confidence: 0.68, source: 'ocr-extracted', unclear: true },
        { field: 'fastingGlucose', label: 'Fasting Blood Sugar', value: 132, unit: 'mg/dL', confidence: 0.89, source: 'ocr-extracted', unclear: false },
      ],
      createdAt: daysAgo(20),
    },
    {
      id: 'rep_3',
      patientId: patient2.id,
      title: 'Previous Lipid Profile (Satara Lab)',
      category: 'Cholesterol',
      reportDate: daysAgo(210),
      fileName: 'sunita_lipid_old.pdf',
      fileUrl: null,
      mimeType: 'application/pdf',
      ocrStatus: 'extracted',
      sharedWithDoctor: true,
      verifiedByDoctor: null,
      notes: 'Older than 6 months — repeat lipid test recommended.',
      extractedValues: [
        { field: 'cholesterol', label: 'Total Cholesterol', value: 242, unit: 'mg/dL', confidence: 0.82, source: 'ocr-extracted', unclear: false },
        { field: 'ldl', label: 'LDL Cholesterol', value: 162, unit: 'mg/dL', confidence: 0.81, source: 'ocr-extracted', unclear: false },
      ],
      createdAt: daysAgo(210),
    }
  );

  // Preliminary AI Risk Assessments (Feature 3)
  const risk1 = calculatePreliminaryRisk({}, profile1);
  store.riskAssessments.push({
    id: 'ra_1',
    patientId: patient1.id,
    ...risk1,
    reviewStatus: 'pending',
    doctorNotes: '',
    reviewedBy: null,
    createdAt: daysAgo(5),
  });

  const risk2 = calculatePreliminaryRisk({}, profile2);
  store.riskAssessments.push({
    id: 'ra_2',
    patientId: patient2.id,
    ...risk2,
    reviewStatus: 'pending',
    doctorNotes: '',
    reviewedBy: null,
    createdAt: daysAgo(3),
  });

  const risk3 = calculatePreliminaryRisk({}, profile3);
  store.riskAssessments.push({
    id: 'ra_3',
    patientId: patient3.id,
    ...risk3,
    reviewStatus: 'approved',
    doctorNotes: 'Low preliminary risk. Maintain active lifestyle and annual lipid check.',
    reviewedBy: 'Dr. Ananya Mehta',
    reviewedAt: daysAgo(7),
    createdAt: daysAgo(8),
  });

  // Feature 31: WHO South Asia 10-Year Risk Assessments
  const who1 = calculateWho10YearRisk({ mode: 'lab' }, profile1);
  store.whoAssessments.push({
    id: 'who_1',
    patientId: patient1.id,
    ...who1,
    reviewStatus: 'pending',
    doctorNotes: '',
    createdAt: daysAgo(4),
  });

  // Medicines & Adherence Logs (Feature 4)
  store.medicines.push(
    {
      id: 'med_1',
      patientId: patient1.id,
      name: 'Telmisartan 40 mg (Sample Rx)',
      dosage: '1 Tablet',
      frequency: 'Once Daily',
      times: ['08:00'],
      foodTiming: 'After Breakfast',
      prescribedBy: 'Dr. Ananya Mehta',
      active: true,
      notes: 'Blood pressure control — never stop without doctor advice.',
    },
    {
      id: 'med_2',
      patientId: patient1.id,
      name: 'Atorvastatin 10 mg (Sample Rx)',
      dosage: '1 Tablet',
      frequency: 'Once Daily',
      times: ['21:00'],
      foodTiming: 'After Dinner',
      prescribedBy: 'Dr. Ananya Mehta',
      active: true,
      notes: 'Cholesterol management.',
    },
    {
      id: 'med_3',
      patientId: patient1.id,
      name: 'Metformin 500 mg (Sample Rx)',
      dosage: '1 Tablet',
      frequency: 'Twice Daily',
      times: ['08:30', '20:30'],
      foodTiming: 'With Meals',
      prescribedBy: 'Dr. Ananya Mehta',
      active: true,
      notes: 'Sugar control.',
    },
    {
      id: 'med_4',
      patientId: patient2.id,
      name: 'Amlodipine 5 mg (Sample Rx)',
      dosage: '1 Tablet',
      frequency: 'Once Daily',
      times: ['08:00'],
      foodTiming: 'After Breakfast',
      prescribedBy: 'Dr. Rajesh Kulkarni',
      active: true,
      notes: 'Take at the same time every morning.',
    }
  );

  store.medicineLogs.push(
    { id: 'ml_1', patientId: patient1.id, medicineId: 'med_1', medicineName: 'Telmisartan 40 mg', date: daysAgo(2), time: '08:00', status: 'taken' },
    { id: 'ml_2', patientId: patient1.id, medicineId: 'med_2', medicineName: 'Atorvastatin 10 mg', date: daysAgo(2), time: '21:00', status: 'missed' },
    { id: 'ml_3', patientId: patient1.id, medicineId: 'med_1', medicineName: 'Telmisartan 40 mg', date: daysAgo(1), time: '08:00', status: 'taken' },
    { id: 'ml_4', patientId: patient1.id, medicineId: 'med_2', medicineName: 'Atorvastatin 10 mg', date: daysAgo(1), time: '21:00', status: 'taken' },
    { id: 'ml_5', patientId: patient2.id, medicineId: 'med_4', medicineName: 'Amlodipine 5 mg', date: daysAgo(2), time: '08:00', status: 'missed' },
    { id: 'ml_6', patientId: patient2.id, medicineId: 'med_4', medicineName: 'Amlodipine 5 mg', date: daysAgo(1), time: '08:00', status: 'missed' }
  );

  // Doctor Slots
  store.doctorSlots.push(
    { id: 'slot_1', doctorId: doctor1.id, date: daysFromNow(1), slots: ['09:30', '10:30', '11:30', '15:00'] },
    { id: 'slot_2', doctorId: doctor1.id, date: daysFromNow(2), slots: ['09:30', '11:00', '14:30', '16:00'] },
    { id: 'slot_3', doctorId: doctor2.id, date: daysFromNow(1), slots: ['10:00', '11:30', '15:30'] },
    { id: 'slot_4', doctorId: doctor2.id, date: daysFromNow(3), slots: ['09:00', '12:00', '16:00'] }
  );

  // Appointments (Features 5 & 23 — connected to ECG Machine #1 for CareLink demo!)
  store.appointments.push(
    {
      id: 'appt_1',
      patientId: patient1.id,
      doctorId: doctor1.id,
      date: daysFromNow(1),
      time: '10:30',
      type: 'ECG Check',
      requiredEquipment: 'ECG',
      status: 'confirmed',
      reason: 'Scheduled follow-up ECG & BP review',
      notes: 'Bring previous paper reports if any.',
      createdAt: daysAgo(3),
    },
    {
      id: 'appt_2',
      patientId: patient2.id,
      doctorId: doctor1.id,
      date: daysFromNow(1),
      time: '11:30',
      type: 'ECG Check',
      requiredEquipment: 'ECG',
      status: 'confirmed',
      reason: 'Routine cardiac rhythm screening (travelling from Khed)',
      notes: 'Rural patient — inform before departure if machine unavailable!',
      createdAt: daysAgo(4),
    },
    {
      id: 'appt_3',
      patientId: patient3.id,
      doctorId: doctor2.id,
      date: daysFromNow(2),
      time: '10:00',
      type: 'Echo Test',
      requiredEquipment: 'Echo',
      status: 'pending',
      reason: 'Preventive baseline echocardiogram',
      notes: '',
      createdAt: daysAgo(1),
    },
    {
      id: 'appt_4',
      patientId: patient2.id,
      doctorId: doctor2.id,
      date: daysAgo(14),
      time: '11:00',
      type: 'Follow-up',
      requiredEquipment: '',
      status: 'missed',
      reason: 'Blood pressure check-up',
      notes: 'Missed due to transport issue.',
      createdAt: daysAgo(21),
    }
  );

  // Regular Check-ups (Feature 6)
  store.checkups.push(
    {
      id: 'chk_1',
      patientId: patient1.id,
      doctorId: doctor1.id,
      title: 'HbA1c & Lipid Profile Repeat',
      dueDate: daysFromNow(10),
      status: 'upcoming',
      notes: 'Fasting 10–12 hours prior to blood sample.',
    },
    {
      id: 'chk_2',
      patientId: patient1.id,
      doctorId: doctor1.id,
      title: 'ECG Rhythm Verification',
      dueDate: daysAgo(2),
      status: 'overdue',
      notes: 'Compare with previous ECG dated 20 days ago.',
    },
    {
      id: 'chk_3',
      patientId: patient2.id,
      doctorId: doctor2.id,
      title: 'Repeat Cholesterol Panel',
      dueDate: daysAgo(30),
      status: 'overdue',
      notes: 'Last cholesterol test is over 6 months old.',
    },
    {
      id: 'chk_4',
      patientId: patient1.id,
      doctorId: doctor1.id,
      title: 'Baseline Consultation',
      dueDate: daysAgo(20),
      status: 'completed',
      notes: 'Medication started; lifestyle plan discussed.',
    }
  );

  // Recovery & Progress Logs (Feature 8 — NO guaranteed recovery percentages!)
  store.progressLogs.push(
    { id: 'pl_1', patientId: patient1.id, date: daysAgo(60), systolicBP: 158, diastolicBP: 98, cholesterol: 240, heartRate: 88, weightKg: 78, symptomNote: 'Mild tiredness in evening', doctorObservation: 'Initiated BP & lipid care plan' },
    { id: 'pl_2', patientId: patient1.id, date: daysAgo(40), systolicBP: 152, diastolicBP: 95, cholesterol: 232, heartRate: 85, weightKg: 77.2, symptomNote: 'Walked 20 min daily', doctorObservation: 'Gradual BP improvement noted' },
    { id: 'pl_3', patientId: patient1.id, date: daysAgo(20), systolicBP: 148, diastolicBP: 92, cholesterol: 224, heartRate: 82, weightKg: 76.5, symptomNote: 'Reduced salt in meals', doctorObservation: 'Continue current plan; verify HDL' },
    { id: 'pl_4', patientId: patient1.id, date: daysAgo(5), systolicBP: 146, diastolicBP: 92, cholesterol: 224, heartRate: 82, weightKg: 76, symptomNote: 'Feeling steady; mild stair fatigue', doctorObservation: 'Review at next ECG visit' },
    { id: 'pl_5', patientId: patient2.id, date: daysAgo(19), systolicBP: 154, diastolicBP: 94, cholesterol: 242, heartRate: 88, weightKg: 64, symptomNote: 'Occasional dizziness', doctorObservation: 'Pending follow-up' },
    { id: 'pl_6', patientId: patient3.id, date: daysAgo(3), systolicBP: 126, diastolicBP: 82, cholesterol: 184, heartRate: 72, weightKg: 71, symptomNote: 'Active and symptom-free', doctorObservation: 'Stable baseline' }
  );

  // Doctor Care Plan (Feature 7 + Feature 15)
  store.carePlans.push({
    id: 'cp_1',
    patientId: patient1.id,
    doctorId: doctor1.id,
    doctorName: doctor1.name,
    title: 'Blood Pressure, Diabetes & Heart Protection Care Plan',
    observations: 'Patient shows steady progress on home salt reduction. Prioritize verifying OCR-extracted HDL value and tobacco cessation support.',
    dietGuidance: [
      'Limit added salt to less than 1 teaspoon (5 g) per day; avoid papad, pickles, and packaged mixtures.',
      'Prefer whole jowar/bajra/wheat bhakri, dals, seasonal leafy vegetables, and 1–2 fresh fruits daily.',
      'Use minimal cooking oil and avoid repeated frying or trans fats.',
    ],
    exerciseGuidance: [
      'Doctor-approved gentle walking: 25–30 minutes on 5 days/week (stop if breathless or chest feels heavy).',
      'Include 5 minutes of slow warm-up and gentle stretching.',
    ],
    precautions: [
      'Take morning BP tablet after breakfast every day — do not skip doses without asking your doctor.',
      'Keep a written BP log twice a week and bring it to your follow-up.',
      'Call 108 immediately if you ever experience chest pain, cold sweating, or sudden breathlessness.',
    ],
    followUpDate: daysFromNow(14),
    status: 'active',
    updatedAt: daysAgo(10),
  });

  // Feature 26: Teach-Back Understanding Check (One flagged for Doctor!)
  store.teachBackChecks.push({
    id: 'tb_1',
    patientId: patient2.id,
    carePlanId: 'cp_1',
    language: 'hi',
    answers: [
      { question: 'When should you take your morning BP medicine?', selected: 'Only when feeling dizzy', correct: false },
      { question: 'What should you do if you have chest pain?', selected: 'Call 108 immediately', correct: true },
      { question: 'Should you eat salty pickles daily?', selected: 'Not sure', correct: false },
    ],
    correctCount: 1,
    totalCount: 3,
    missedCount: 2,
    needsReExplanation: true,
    checkedAt: daysAgo(2),
  });

  // Secure Messages (Feature 16)
  store.messages.push(
    {
      id: 'msg_1',
      patientId: patient1.id,
      doctorId: doctor1.id,
      senderRole: 'cardiologist',
      senderName: doctor1.name,
      text: 'Namaskar Ramesh ji. Please confirm your lipid profile HDL value from your paper slip, and bring your BP log to your upcoming ECG visit.',
      createdAt: daysAgo(3),
    },
    {
      id: 'msg_2',
      patientId: patient1.id,
      doctorId: doctor1.id,
      senderRole: 'patient',
      senderName: patient1.name,
      text: 'Thank you Doctor. I will bring the original slip tomorrow. Should I come fasting?',
      createdAt: daysAgo(2),
    },
    {
      id: 'msg_3',
      patientId: patient1.id,
      doctorId: doctor1.id,
      senderRole: 'cardiologist',
      senderName: doctor1.name,
      text: 'ECG does not require fasting. Eat your normal light breakfast and take your morning BP tablet as scheduled.',
      createdAt: daysAgo(1),
    }
  );

  // Hospital Equipment Registry
  const eqEcg1 = {
    id: 'eq_ecg_1',
    name: 'ECG Machine #1 (GE MAC 2000)',
    type: 'ECG',
    location: 'OPD Cardiology Wing — Room 102',
    status: 'down',
    lastServiced: daysAgo(90),
  };
  const eqEcho1 = {
    id: 'eq_echo_1',
    name: 'Echo Scanner #1 (Philips HD11)',
    type: 'Echo',
    location: 'Cardiac Imaging — Room 204',
    status: 'operational',
    lastServiced: daysAgo(20),
  };
  const eqEcg2 = {
    id: 'eq_ecg_2',
    name: 'Backup Portable ECG #2',
    type: 'ECG',
    location: 'Rural Outreach Mobile Unit',
    status: 'operational',
    lastServiced: daysAgo(12),
  };
  const eqBpMon = {
    id: 'eq_mon_1',
    name: 'Multi-Para Cardiac Monitor Bay #1',
    type: 'Monitor',
    location: 'Observation Bay #1',
    status: 'maintenance',
    lastServiced: daysAgo(140),
  };
  store.equipment.push(eqEcg1, eqEcho1, eqEcg2, eqBpMon);

  // Hospital Issues (Feature 18 — includes LIVE demo issue triggering CareLink!)
  const issue1 = {
    id: 'iss_1',
    ticketCode: 'CG-TKT-1042',
    reportedBy: doctor1.id,
    reportedByName: doctor1.name,
    equipmentId: eqEcg1.id,
    equipmentName: eqEcg1.name,
    category: 'ECG Machine Failure',
    aiCategory: 'ECG Machine Failure',
    priority: 'Critical',
    aiSuggestedPriority: 'Critical',
    description: 'ECG Machine #1 stopped printing traces and shows Lead II sensor error — down for morning OPD appointments.',
    status: 'in-progress',
    assignedTo: 'Biomedical Team A (Eng. Suresh)',
    resolutionNotes: 'Replacement lead cable ordered; ETA 36 hours.',
    repeatCount: 2,
    createdAt: daysAgo(1),
  };
  const issue2 = {
    id: 'iss_2',
    ticketCode: 'CG-TKT-1039',
    reportedBy: doctor2.id,
    reportedByName: doctor2.name,
    equipmentId: eqBpMon.id,
    equipmentName: eqBpMon.name,
    category: 'Medical Equipment Malfunction',
    aiCategory: 'Medical Equipment Malfunction',
    priority: 'Medium',
    aiSuggestedPriority: 'Medium',
    description: 'NIBP cuff reading fluctuating intermittently on bay monitor #1.',
    status: 'pending',
    assignedTo: 'Unassigned',
    resolutionNotes: '',
    repeatCount: 1,
    createdAt: daysAgo(4),
  };
  const issue3 = {
    id: 'iss_3',
    ticketCode: 'CG-TKT-1031',
    reportedBy: doctor1.id,
    reportedByName: doctor1.name,
    equipmentId: eqEcho1.id,
    equipmentName: eqEcho1.name,
    category: 'Hospital Software / System Error',
    aiCategory: 'Hospital Software / System Error',
    priority: 'Low',
    aiSuggestedPriority: 'Low',
    description: 'Echo DICOM export portal slowed down briefly during afternoon sync.',
    status: 'resolved',
    assignedTo: 'Hospital IT Desk',
    resolutionNotes: 'Restarted export queue and cleared cache.',
    repeatCount: 1,
    createdAt: daysAgo(12),
  };
  store.issues.push(issue1, issue2, issue3);

  // Trigger Flagship Feature 23: CareLink Impact Alerts for ECG Machine #1!
  buildCareLinkAlerts(store, issue1, eqEcg1, makeId);

  // Feature 29: Family Caregiver Circle
  store.caregivers.push(
    {
      id: 'cg_1',
      patientId: patient1.id,
      name: 'Savita Patil',
      relation: 'Spouse',
      phone: '+91 98220 44199',
      missedMedicineAlerts: true,
      appointmentAlerts: true,
      active: true,
      consentDate: daysAgo(18),
    },
    {
      id: 'cg_2',
      patientId: patient1.id,
      name: 'Nikhil Patil',
      relation: 'Son',
      phone: '+91 98220 44200',
      missedMedicineAlerts: false,
      appointmentAlerts: true,
      active: true,
      consentDate: daysAgo(10),
    }
  );

  // Feature 28: Emergency Heart Card
  store.emergencyCards.push({
    patientId: patient1.id,
    active: true,
    token: 'CG-HEART-PAT-RAMESH-8821',
    showMedicines: true,
    showAllergies: true,
    showConditions: true,
    showEmergencyContact: true,
    showLastECG: true,
    updatedAt: daysAgo(5),
  });

  // Feature 30: Scheme Readiness Checklist
  store.schemeChecks.push({
    patientId: patient1.id,
    schemeId: 'mjpjay-pmjay',
    checkedDocs: ['aadhaar', 'ration_card', 'hospital_slip'],
    updatedAt: daysAgo(6),
  });

  // Notifications
  store.notifications.push(
    {
      id: 'ntf_pat_1',
      userId: patient1.id,
      type: 'carelink',
      title: 'Action Pending: ECG Machine #1 Under Maintenance',
      message: 'Hospital staff are reviewing your upcoming ECG Check appointment so you are notified before travelling.',
      read: false,
      createdAt: daysAgo(1),
    },
    {
      id: 'ntf_pat_2',
      userId: patient1.id,
      type: 'medicine',
      title: 'Evening Medicine Reminder',
      message: 'Atorvastatin 10 mg — scheduled for 21:00 after dinner.',
      read: false,
      createdAt: new Date().toISOString(),
    }
  );
}

module.exports = { seedDemoData };
