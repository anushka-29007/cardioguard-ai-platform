const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

let mode = 'json';
let memoryStore = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function defaultCollections() {
  return {
    users: [],
    profiles: [],
    reports: [],
    riskAssessments: [],
    whoAssessments: [],
    medicines: [],
    medicineLogs: [],
    appointments: [],
    doctorSlots: [],
    checkups: [],
    progressLogs: [],
    carePlans: [],
    teachBackChecks: [],
    messages: [],
    issues: [],
    equipment: [],
    careLinkAlerts: [],
    caregivers: [],
    emergencyCards: [],
    schemeChecks: [],
    notifications: [],
    auditLogs: [],
  };
}

function loadJsonStore() {
  ensureDir();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      memoryStore = { ...defaultCollections(), ...parsed };
      return memoryStore;
    } catch (err) {
      console.warn('[DB] Could not parse store.json, re-initializing:', err.message);
    }
  }
  memoryStore = defaultCollections();
  saveJsonStore();
  return memoryStore;
}

function saveJsonStore() {
  ensureDir();
  fs.writeFileSync(STORE_FILE, JSON.stringify(memoryStore, null, 2), 'utf-8');
}

function getStore() {
  if (!memoryStore) loadJsonStore();
  return memoryStore;
}

function persist() {
  if (mode === 'json') {
    saveJsonStore();
  }
}

function makeId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

async function initDatabase(seedFn) {
  const uri = process.env.MONGODB_URI;
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
      mode = 'mongodb';
      console.log('[DB] Connected to MongoDB:', uri);
    } catch (err) {
      console.warn('[DB] MongoDB not reachable, using persistent embedded JSON store:', err.message);
      mode = 'json';
    }
  } else {
    console.log('[DB] No MONGODB_URI set. Using persistent embedded JSON store at backend/data/store.json');
    mode = 'json';
  }

  // Always load JSON store for seamless zero-config prototype execution
  // (Mongoose schemas in models/schemas.js are ready when running full MongoDB cluster mode)
  loadJsonStore();
  if (getStore().users.length === 0 && typeof seedFn === 'function') {
    await seedFn(getStore(), makeId);
    saveJsonStore();
    console.log('[DB] Seeded initial CARDIOGUARD AI demo dataset.');
  }
  return { mode, store: getStore() };
}

function getDbMode() {
  return mode;
}

module.exports = {
  initDatabase,
  getStore,
  persist,
  makeId,
  getDbMode,
};
