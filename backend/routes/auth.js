const express = require('express');
const bcrypt = require('bcryptjs');
const { getStore, persist, makeId } = require('../config/db');
const { signToken, authenticate, logAudit, sanitizeUser } = require('../middleware/auth');

const router = express.Router();

// Register new user (patient, cardiologist, or admin)
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role = 'patient', preferredLanguage = 'en', phone = '', village = '', hospital = '', specialization = '' } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (!['patient', 'cardiologist', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified.' });
    }
    const store = getStore();
    if (store.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = {
      id: makeId(role === 'patient' ? 'pat' : role === 'cardiologist' ? 'doc' : 'adm'),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role,
      preferredLanguage,
      phone,
      village,
      hospital: hospital || 'Sahyadri Rural-Connected Heart Centre, Pune',
      specialization: role === 'cardiologist' ? specialization || 'Cardiologist' : undefined,
      assistedMode: false,
      consentGiven: true,
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);

    if (role === 'patient') {
      store.profiles.push({
        userId: user.id,
        age: null,
        sex: null,
        heightCm: null,
        weightKg: null,
        bloodGroup: '',
        smoking: 'never',
        diabetes: false,
        hypertension: false,
        knownCVD: false,
        physicalActivity: 'moderate',
        dietType: '',
        allergies: [],
        conditions: [],
        familyHistory: [],
        currentSymptoms: [],
        emergencyContact: { name: '', phone: '', relation: '' },
        ashaWorker: { name: '', phone: '', consent: false },
      });
      store.emergencyCards.push({
        patientId: user.id,
        active: true,
        token: `CG-HEART-${user.id.toUpperCase()}`,
        showMedicines: true,
        showAllergies: true,
        showConditions: true,
        showEmergencyContact: true,
        showLastECG: true,
        updatedAt: new Date().toISOString(),
      });
    }

    persist();
    logAudit(user.id, user.role, 'REGISTER', user.email);
    const token = signToken(user);
    return res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Registration failed: ' + err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const store = getStore();
    const user = store.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    logAudit(user.id, user.role, 'LOGIN', user.email);
    const token = signToken(user);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Login failed: ' + err.message });
  }
});

// Demo quick-login for prototype presentation
router.post('/demo-login', (req, res) => {
  const { role = 'patient' } = req.body || {};
  const store = getStore();
  const user = store.users.find((u) => u.role === role);
  if (!user) return res.status(404).json({ error: 'Demo user not found.' });
  const token = signToken(user);
  logAudit(user.id, user.role, 'DEMO_LOGIN', role);
  return res.json({ token, user: sanitizeUser(user) });
});

// Current authenticated user
router.get('/me', authenticate, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// Update user language or assisted mode
router.patch('/preferences', authenticate, (req, res) => {
  const { preferredLanguage, assistedMode } = req.body || {};
  if (preferredLanguage && ['en', 'hi', 'mr'].includes(preferredLanguage)) {
    req.user.preferredLanguage = preferredLanguage;
  }
  if (typeof assistedMode === 'boolean') {
    req.user.assistedMode = assistedMode;
  }
  persist();
  res.json({ user: sanitizeUser(req.user) });
});

module.exports = router;
