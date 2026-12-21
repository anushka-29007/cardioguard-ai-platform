require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const { initDatabase, getDbMode } = require('./config/db');
const { seedDemoData } = require('./data/seed');

const authRoutes = require('./routes/auth');
const patientRoutes = require('./routes/patient');
const cardiologistRoutes = require('./routes/cardiologist');
const adminRoutes = require('./routes/admin');
const assistantRoutes = require('./routes/assistant');
const schemesRoutes = require('./routes/schemes');

const app = express();
const PORT = process.env.PORT || 5050;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploads (uploaded medical PDFs/images)
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
app.use('/uploads', express.static(uploadDir));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    service: 'CARDIOGUARD AI Backend',
    status: 'ok',
    databaseMode: getDbMode(),
    timestamp: new Date().toISOString(),
    disclaimer: 'AI features are decision-support demonstrations only and do not replace clinical diagnosis.',
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/cardiologist', cardiologistRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/schemes', schemesRoutes);

// Serve built React frontend in production
const distDir = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'API endpoint not found' });
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Error handler
app.use((err, req, res, next) => {
  console.error('[API Error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

initDatabase(seedDemoData)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ CARDIOGUARD AI Server running at http://localhost:${PORT}`);
      console.log(`   Database mode: ${getDbMode()}`);
      console.log(`   Demo accounts (Password: Demo@123):`);
      console.log(`     Patient      -> patient@cardioguard.ai`);
      console.log(`     Cardiologist -> doctor@cardioguard.ai`);
      console.log(`     Admin        -> admin@cardioguard.ai`);
    });
  })
  .catch((err) => {
    console.error('Failed to start CARDIOGUARD AI server:', err);
    process.exit(1);
  });
