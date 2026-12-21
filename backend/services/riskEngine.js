/**
 * CARDIOGUARD AI Risk Engines
 * 1) Feature 3: Preliminary AI Heart-Risk Assessment (UCI-style demo model with SHAP-style factor breakdown)
 * 2) Feature 31: 10-Year Heart Risk Predictor (WHO South Asia risk chart approximation - lab & non-lab)
 *
 * IMPORTANT: Prototype / decision-support demonstrations ONLY.
 * Must be checked against official WHO charts and clinically validated before real-world use.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

function isOutdated(dateStr, maxDays = 180) {
  if (!dateStr) return true;
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return true;
  return Date.now() - dt.getTime() > maxDays * DAY_MS;
}

function extractTrustMeta(profile, fieldKeys) {
  const missingFields = [];
  const unverifiedFields = [];
  const outdatedFields = [];

  for (const key of fieldKeys) {
    const raw = profile ? profile[key] : undefined;
    if (raw === undefined || raw === null || raw === '') {
      missingFields.push(key);
      continue;
    }
    if (typeof raw === 'object' && 'value' in raw) {
      if (raw.value === undefined || raw.value === null || raw.value === '') {
        missingFields.push(key);
        continue;
      }
      if (raw.source !== 'doctor-verified') {
        unverifiedFields.push(`${key} (${raw.source || 'patient-entered'})`);
      }
      if (isOutdated(raw.date)) {
        outdatedFields.push(`${key} (${raw.date || 'no date'})`);
      }
    }
  }
  return { missingFields, unverifiedFields, outdatedFields };
}

function valOf(field, fallback = null) {
  if (field === undefined || field === null) return fallback;
  if (typeof field === 'object' && 'value' in field) {
    return field.value === '' || field.value === undefined || field.value === null ? fallback : Number(field.value);
  }
  const n = Number(field);
  return Number.isNaN(n) ? fallback : n;
}

/**
 * Feature 3: Preliminary AI-Based Heart-Risk Assessment (UCI-inspired SHAP-style linear log-odds demo)
 */
function calculatePreliminaryRisk(input = {}, profile = null) {
  const age = Number(input.age ?? profile?.age ?? 0) || null;
  const sex = input.sex ?? profile?.sex ?? null;
  const systolicBP = Number(input.systolicBP ?? valOf(profile?.systolicBP)) || null;
  const cholesterol = Number(input.cholesterol ?? valOf(profile?.cholesterol)) || null;
  const fastingGlucose = Number(input.fastingGlucose ?? valOf(profile?.fastingGlucose)) || null;
  const heartRate = Number(input.heartRate ?? valOf(profile?.heartRate)) || null;
  const smoking = input.smoking ?? profile?.smoking ?? 'never';
  const diabetes = Boolean(input.diabetes ?? profile?.diabetes);
  const familyHistory = Boolean(
    input.familyHistory ?? (Array.isArray(profile?.familyHistory) && profile.familyHistory.length > 0)
  );
  const chestPainType = input.chestPainType ?? 'none';
  const physicalActivity = input.physicalActivity ?? profile?.physicalActivity ?? 'moderate';

  const contributions = [];
  let logit = -2.1; // base intercept

  if (age !== null) {
    const c = (age - 45) * 0.045;
    logit += c;
    contributions.push({
      factor: 'Age',
      value: `${age} yrs`,
      impact: Number(c.toFixed(2)),
      direction: c >= 0 ? 'increases' : 'decreases',
      explanation: age >= 55 ? 'Age 55+ increases baseline cardiovascular screening priority.' : 'Younger age reduces baseline risk contribution.',
    });
  }

  if (systolicBP !== null) {
    const c = systolicBP >= 160 ? 1.15 : systolicBP >= 140 ? 0.72 : systolicBP >= 130 ? 0.35 : -0.25;
    logit += c;
    contributions.push({
      factor: 'Systolic Blood Pressure',
      value: `${systolicBP} mmHg`,
      impact: Number(c.toFixed(2)),
      direction: c >= 0 ? 'increases' : 'decreases',
      explanation: systolicBP >= 140 ? 'Elevated systolic BP places extra strain on arteries and the heart.' : 'Blood pressure is near the target range.',
    });
  }

  if (cholesterol !== null) {
    const c = cholesterol >= 240 ? 0.85 : cholesterol >= 200 ? 0.42 : -0.2;
    logit += c;
    contributions.push({
      factor: 'Total Cholesterol',
      value: `${cholesterol} mg/dL`,
      impact: Number(c.toFixed(2)),
      direction: c >= 0 ? 'increases' : 'decreases',
      explanation: cholesterol >= 200 ? 'Higher cholesterol can contribute to plaque build-up in blood vessels.' : 'Cholesterol level is within desirable range.',
    });
  }

  if (diabetes || (fastingGlucose !== null && fastingGlucose >= 126)) {
    const c = 0.78;
    logit += c;
    contributions.push({
      factor: 'Diabetes / Fasting Sugar',
      value: diabetes ? `Yes (${fastingGlucose ? `${fastingGlucose} mg/dL` : 'reported'})` : `${fastingGlucose} mg/dL`,
      impact: c,
      direction: 'increases',
      explanation: 'Elevated blood sugar or diabetes significantly adds to heart-disease risk.',
    });
  } else if (fastingGlucose !== null) {
    const c = fastingGlucose >= 100 ? 0.22 : -0.18;
    logit += c;
    contributions.push({
      factor: 'Fasting Blood Sugar',
      value: `${fastingGlucose} mg/dL`,
      impact: Number(c.toFixed(2)),
      direction: c >= 0 ? 'increases' : 'decreases',
      explanation: fastingGlucose >= 100 ? 'Borderline sugar level worth discussing with your doctor.' : 'Fasting sugar is in the normal range.',
    });
  }

  if (smoking === 'current') {
    logit += 0.9;
    contributions.push({
      factor: 'Smoking / Tobacco',
      value: 'Current',
      impact: 0.9,
      direction: 'increases',
      explanation: 'Active tobacco use damages blood vessels and raises heart attack risk.',
    });
  } else if (smoking === 'former') {
    logit += 0.22;
    contributions.push({
      factor: 'Smoking / Tobacco',
      value: 'Former',
      impact: 0.22,
      direction: 'increases',
      explanation: 'Quitting greatly helps; previous smoking still carries a small residual risk.',
    });
  } else {
    logit -= 0.15;
    contributions.push({
      factor: 'Smoking / Tobacco',
      value: 'Never',
      impact: -0.15,
      direction: 'decreases',
      explanation: 'Avoiding tobacco protects your blood vessels.',
    });
  }

  if (familyHistory) {
    logit += 0.45;
    contributions.push({
      factor: 'Family History',
      value: 'Yes',
      impact: 0.45,
      direction: 'increases',
      explanation: 'A family history of heart disease makes regular check-ups more important.',
    });
  }

  if (heartRate !== null) {
    const c = heartRate > 100 ? 0.35 : heartRate < 60 ? 0.1 : -0.1;
    logit += c;
    contributions.push({
      factor: 'Resting Heart Rate',
      value: `${heartRate} bpm`,
      impact: Number(c.toFixed(2)),
      direction: c >= 0 ? 'increases' : 'decreases',
      explanation: heartRate > 100 ? 'Elevated resting heart rate should be reviewed by a physician.' : 'Resting heart rate is within a typical range.',
    });
  }

  if (physicalActivity === 'low' || physicalActivity === 'sedentary') {
    logit += 0.3;
    contributions.push({
      factor: 'Physical Activity',
      value: 'Low / Sedentary',
      impact: 0.3,
      direction: 'increases',
      explanation: 'Regular doctor-approved walking or activity supports heart health.',
    });
  } else if (physicalActivity === 'high' || physicalActivity === 'active') {
    logit -= 0.25;
    contributions.push({
      factor: 'Physical Activity',
      value: 'Active',
      impact: -0.25,
      direction: 'decreases',
      explanation: 'Regular physical activity supports blood pressure and heart health.',
    });
  }

  if (chestPainType === 'typical' || chestPainType === 'exertional') {
    logit += 0.95;
    contributions.push({
      factor: 'Chest Discomfort Symptom',
      value: chestPainType,
      impact: 0.95,
      direction: 'increases',
      explanation: 'Reported chest discomfort warrants urgent medical evaluation. If active or severe, call 108 immediately.',
    });
  }

  if (sex === 'male') {
    logit += 0.2;
    contributions.push({
      factor: 'Biological Sex',
      value: 'Male',
      impact: 0.2,
      direction: 'increases',
      explanation: 'Statistical baseline in UCI prototype dataset is slightly higher for males.',
    });
  }

  const probability = 1 / (1 + Math.exp(-logit));
  const score = Math.round(probability * 100);
  const category = score >= 65 ? 'High' : score >= 35 ? 'Moderate' : 'Low';

  const trustMeta = extractTrustMeta(profile, ['systolicBP', 'diastolicBP', 'cholesterol', 'fastingGlucose', 'heartRate']);
  const missingFields = [...trustMeta.missingFields];
  if (!age && !missingFields.includes('age')) missingFields.push('age');
  if (!sex && !missingFields.includes('sex')) missingFields.push('sex');

  const warnings = [
    'Preliminary AI demonstration model inspired by the UCI Heart Disease dataset — NOT a confirmed medical diagnosis.',
    'The UCI dataset is small, not specific to India, and reflects presence of disease rather than future 10-year risk.',
  ];
  if (missingFields.length > 0) {
    warnings.push(`Incomplete inputs detected (${missingFields.join(', ')}). Missing values are NOT treated as confirmed normal data.`);
  }
  if (trustMeta.unverifiedFields.length > 0) {
    warnings.push(`Some values are unverified by a doctor: ${trustMeta.unverifiedFields.join(', ')}.`);
  }
  if (chestPainType === 'typical' || chestPainType === 'exertional') {
    warnings.unshift('URGENT: Active chest pain or breathlessness requires calling 108 immediately — do NOT wait for an AI result or online appointment.');
  }

  // Sort by absolute impact for SHAP-style waterfall chart
  contributions.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));

  return {
    type: 'preliminary-uci',
    variant: 'uci-demo',
    score,
    category,
    factors: contributions,
    inputs: { age, sex, systolicBP, cholesterol, fastingGlucose, heartRate, smoking, diabetes, familyHistory, physicalActivity, chestPainType },
    missingFields,
    unverifiedFields: trustMeta.unverifiedFields,
    outdatedFields: trustMeta.outdatedFields,
    warnings,
    recommendation:
      category === 'High'
        ? 'Book an early cardiologist consultation and share verified ECG/blood test reports.'
        : category === 'Moderate'
        ? 'Schedule a routine cardiologist review to verify key risk factors and discuss prevention.'
        : 'Continue healthy habits and routine preventive check-ups as recommended by your doctor.',
  };
}

/**
 * Feature 31: 10-Year Heart Risk Predictor (WHO South Asia Risk Chart approximation)
 * Supports BOTH:
 * - Lab-based (age 40–74, sex, smoking, SBP, total cholesterol mmol/L or mg/dL, diabetes)
 * - Non-lab-based (age 40–74, sex, smoking, SBP, BMI)
 */
function lookupWhoCategory(percent) {
  if (percent < 5) return { label: 'Very Low', range: '<5%', color: 'emerald' };
  if (percent < 10) return { label: 'Low', range: '5% to <10%', color: 'teal' };
  if (percent < 20) return { label: 'Moderate', range: '10% to <20%', color: 'amber' };
  if (percent < 30) return { label: 'High', range: '20% to <30%', color: 'orange' };
  return { label: 'Very High', range: '≥30%', color: 'rose' };
}

function computeWhoSouthAsiaPercent({ age, sex, smoking, systolicBP, totalCholesterolMgDl, diabetes, bmi, mode }) {
  // Age band midpoint progression calibrated to South Asia WHO CVD chart patterns (2019 WHO regions SEAR/South Asia)
  const ageStep = Math.max(0, Math.min(6, Math.floor((age - 40) / 5))); // 40-44=0 ... 70-74=6
  const sbpStep = systolicBP >= 180 ? 3 : systolicBP >= 160 ? 2 : systolicBP >= 140 ? 1 : systolicBP >= 120 ? 0.45 : 0;

  // Base risk % by age & sex (non-smoker, non-diabetic, normal BP, normal chol/BMI)
  let pct = sex === 'male' ? 2.4 + ageStep * 2.15 : 1.7 + ageStep * 1.55;

  // Multipliers inspired by WHO South Asia chart gradients
  let mult = 1.0;
  mult *= 1 + sbpStep * 0.48;
  if (smoking === 'current' || smoking === true) {
    mult *= sex === 'male' ? 1.62 : 1.58;
  }

  if (mode === 'lab') {
    const cholMmol = totalCholesterolMgDl / 38.67;
    if (cholMmol >= 7) mult *= 1.58;
    else if (cholMmol >= 6) mult *= 1.38;
    else if (cholMmol >= 5) mult *= 1.22;
    else if (cholMmol >= 4) mult *= 1.08;

    if (diabetes) {
      mult *= sex === 'male' ? 1.72 : 1.88;
    }
  } else {
    // Non-laboratory version uses BMI instead of cholesterol and diabetes
    if (bmi >= 35) mult *= 1.48;
    else if (bmi >= 30) mult *= 1.3;
    else if (bmi >= 25) mult *= 1.15;
    else if (bmi >= 20) mult *= 1.0;
  }

  pct = pct * mult;
  // South Asia calibration floor/ceiling
  return Math.max(1, Math.min(48, Math.round(pct * 10) / 10));
}

function calculateWho10YearRisk(input = {}, profile = null) {
  const age = Number(input.age ?? profile?.age ?? 0);
  const sex = (input.sex ?? profile?.sex ?? 'male').toLowerCase() === 'female' ? 'female' : 'male';
  const smoking = input.smoking === true || input.smoking === 'current' || (!input.smoking && profile?.smoking === 'current') ? 'current' : 'never';
  const systolicBP = Number(input.systolicBP ?? valOf(profile?.systolicBP, 0));
  const mode = input.mode === 'non-lab' ? 'non-lab' : 'lab';
  const cholesterolInput = input.cholesterol ?? valOf(profile?.cholesterol, 0);
  const cholesterolUnit = input.cholesterolUnit || 'mg/dL';
  const totalCholesterolMgDl = cholesterolUnit === 'mmol/L' ? Number(cholesterolInput) * 38.67 : Number(cholesterolInput);
  const diabetes = Boolean(input.diabetes ?? profile?.diabetes);
  const knownCVD = Boolean(input.knownCVD ?? profile?.knownCVD);

  let bmi = Number(input.bmi ?? valOf(profile?.bmi, 0));
  if (!bmi && profile?.heightCm && profile?.weightKg) {
    bmi = Number((profile.weightKg / Math.pow(profile.heightCm / 100, 2)).toFixed(1));
  }

  const eligibleWarnings = [];
  let eligible = true;
  if (knownCVD) {
    eligible = false;
    eligibleWarnings.push(
      'Not eligible for WHO 10-year primary prevention chart: This chart is only for people WITHOUT known heart disease or stroke. Please follow your cardiologist’s secondary prevention plan.'
    );
  }
  if (!age || age < 40 || age > 74) {
    eligible = false;
    eligibleWarnings.push(
      `Age out of chart range (${age || 'missing'} yrs): The WHO South Asia 10-year risk chart applies only to adults aged 40–74 years.`
    );
  }

  const missingFields = [];
  if (!age) missingFields.push('age');
  if (!systolicBP) missingFields.push('systolicBP');
  if (mode === 'lab' && !totalCholesterolMgDl) missingFields.push('cholesterol');
  if (mode === 'non-lab' && !bmi) missingFields.push('bmi');

  const safeAge = Math.min(74, Math.max(40, age || 45));
  const safeSbp = systolicBP || 120;
  const safeChol = totalCholesterolMgDl || 190;
  const safeBmi = bmi || 24;

  const percent = computeWhoSouthAsiaPercent({
    age: safeAge,
    sex,
    smoking,
    systolicBP: safeSbp,
    totalCholesterolMgDl: safeChol,
    diabetes,
    bmi: safeBmi,
    mode,
  });

  const band = lookupWhoCategory(percent);

  // What-if modifiable improvement comparison
  const improvedPercent = computeWhoSouthAsiaPercent({
    age: safeAge,
    sex,
    smoking: 'never',
    systolicBP: Math.min(safeSbp, 120),
    totalCholesterolMgDl: Math.min(safeChol, 175),
    diabetes,
    bmi: Math.min(safeBmi, 23.5),
    mode,
  });

  const modifiableFactors = [];
  if (smoking === 'current') {
    modifiableFactors.push({
      factor: 'Stop Tobacco / Smoking',
      current: 'Current smoker',
      target: 'Smoke-free',
      impact: 'High impact — one of the single biggest ways to lower 10-year risk.',
    });
  }
  if (systolicBP >= 130) {
    modifiableFactors.push({
      factor: 'Lower Systolic Blood Pressure',
      current: `${systolicBP} mmHg`,
      target: '120–129 mmHg (as advised by doctor)',
      impact: 'Reducing salt, regular walking, and prescribed BP medicine help protect arteries.',
    });
  }
  if (mode === 'lab' && totalCholesterolMgDl >= 200) {
    modifiableFactors.push({
      factor: 'Improve Cholesterol Profile',
      current: `${Math.round(totalCholesterolMgDl)} mg/dL (${(totalCholesterolMgDl / 38.67).toFixed(1)} mmol/L)`,
      target: '<190 mg/dL (<5.0 mmol/L)',
      impact: 'Limiting deep-fried/trans fats and following doctor-guided nutrition/therapy lowers risk.',
    });
  }
  if (mode === 'lab' && diabetes) {
    modifiableFactors.push({
      factor: 'Blood Sugar Control',
      current: 'Diabetes reported',
      target: 'Doctor-targeted HbA1c & fasting glucose',
      impact: 'Consistent diet, activity, and medication reduce long-term vessel damage.',
    });
  }
  if (mode === 'non-lab' && bmi >= 25) {
    modifiableFactors.push({
      factor: 'Healthy Weight / BMI',
      current: `BMI ${bmi}`,
      target: 'BMI 18.5–22.9 (South Asian guidance)',
      impact: 'Gradual weight management helps lower blood pressure and metabolic strain.',
    });
  }

  const limitations = [
    'Prototype estimate based on WHO South Asia risk chart structure — MUST be verified against the official WHO chart and clinically validated before real-world use.',
    'Applies only to people aged 40–74 without known heart disease or stroke.',
    'Gives a population-based 10-year estimate and CANNOT tell whether or when an individual will have a heart attack or stroke.',
    'A cardiologist should review this result before making any medical or medication decision.',
  ];
  if (mode === 'non-lab') {
    limitations.unshift('Non-laboratory (no blood test) version can underestimate risk in people with diabetes.');
  }
  if (missingFields.length > 0) {
    limitations.unshift(`Missing values (${missingFields.join(', ')}) were filled with neutral placeholder values for preview only — result is unreliable until entered.`);
  }

  const trustMeta = extractTrustMeta(profile, ['systolicBP', 'cholesterol', 'bmi']);

  return {
    type: 'who-south-asia-10yr',
    variant: mode,
    eligible,
    eligibleWarnings,
    percent,
    improvedPercent,
    potentialReduction: Number(Math.max(0, percent - improvedPercent).toFixed(1)),
    category: band.label,
    riskRange: band.range,
    bandColor: band.color,
    inputs: {
      age: age || null,
      sex,
      smoking,
      systolicBP: systolicBP || null,
      cholesterolMgDl: mode === 'lab' ? (totalCholesterolMgDl ? Math.round(totalCholesterolMgDl) : null) : null,
      cholesterolMmolL: mode === 'lab' ? (totalCholesterolMgDl ? Number((totalCholesterolMgDl / 38.67).toFixed(2)) : null) : null,
      diabetes: mode === 'lab' ? diabetes : null,
      bmi: mode === 'non-lab' ? (bmi || null) : null,
      knownCVD,
      mode,
    },
    modifiableFactors,
    missingFields,
    unverifiedFields: trustMeta.unverifiedFields,
    outdatedFields: trustMeta.outdatedFields,
    limitations,
    emergencyNote: 'Anyone with chest pain, breathlessness, or other warning symptoms should call 108 or seek emergency care immediately, without waiting for a result.',
  };
}

module.exports = {
  calculatePreliminaryRisk,
  calculateWho10YearRisk,
  isOutdated,
  extractTrustMeta,
};
