const express = require('express');
const { getStore } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { GLOSSARY, answerHealthQuery } = require('../services/assistantEngine');
const { checkEmergencySymptoms } = require('../services/safetyEngine');

const router = express.Router();

// Public medical glossary (helpful for rural awareness)
router.get('/glossary', (req, res) => {
  res.json({ glossary: GLOSSARY });
});

// Public emergency symptom checker (Feature 22)
router.post('/emergency-check', (req, res) => {
  const { text = '' } = req.body || {};
  res.json(checkEmergencySymptoms(text));
});

// Explainable AI Health Assistant (Feature 19)
router.post('/chat', authenticate, (req, res) => {
  const { question = '', language = req.user.preferredLanguage || 'en' } = req.body || {};
  if (!question.trim()) return res.status(400).json({ error: 'Please enter a question.' });
  const store = getStore();
  const profile = store.profiles.find((p) => p.userId === req.user.id);
  const ctx = profile
    ? { systolicBP: profile.systolicBP?.value, cholesterol: profile.cholesterol?.value }
    : null;
  const reply = answerHealthQuery(question, language, ctx);
  res.json(reply);
});

module.exports = router;
