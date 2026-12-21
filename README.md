# CARDIOGUARD AI
**An AI-Powered, Multilingual and Doctor-Connected Heart Healthcare Management Platform**

> **Tagline:** *Understand the Risk. Connect the Care. Protect the Heart.*

A complete full-stack clinical light-themed prototype connecting **Patients**, **Cardiologists**, and **Hospital Administrators** across all **31 features** from the project specification.

---

## Included Dashboards & Complete Feature Coverage (1–31)

### 1. Patient Dashboard (`My Heart Care`)
- **Feature 1:** Personal Health Profile (demographics, vitals, conditions, family history, emergency contact, ASHA consent)
- **Feature 2:** Digital Medical Report Management (ECG, blood test, cholesterol uploads, chronological archive, consent share toggle)
- **Feature 3:** AI-Based Heart-Risk Assessment (UCI-inspired demonstration model with SHAP-style factor contribution bar chart & limitations)
- **Feature 4:** Medicine Reminder & Alarm (daily prescription schedule, audio voice alarm preview, Taken/Missed adherence log)
- **Feature 5:** Online Appointment Booking (search cardiologists, book/cancel slots, equipment-linked diagnostic types)
- **Feature 6:** Regular Check-up & Follow-up System (overdue & upcoming check-up tracking)
- **Feature 7:** Precautions, Exercise & Diet Guidance (doctor-approved Indian diet, activity & care plan)
- **Feature 8:** Recovery & Progress Tracking (Recharts longitudinal trends — explicitly **no** guaranteed recovery % or survival predictions)
- **Feature 9:** Language Diversity & Voice Assistance (**English, हिन्दी, मराठी** UI toggle, Web Speech API voice input & audio read-aloud)
- **Feature 10:** Government Healthcare Scheme Awareness (**MJPJAY + Ayushman Bharat PM-JAY**, RAN, Maharashtra CMRF with official links)
- **Feature 11:** Rural Patient Assistance (Simple/Assisted large-text mode, ASHA worker consent, plain-language glossary)
- **Feature 19:** Explainable AI Health Assistant (multilingual heart Q&A, doctor-question prep, instant 108 emergency bypass)
- **Feature 20:** AI Medical Report Reader (PDF/image/text OCR extraction with confidence scores & confirmation)
- **Feature 21:** Smart Data Quality Checker (missing, outdated >6 mo, inconsistent BP & outlier flags)
- **Feature 22:** Emergency Warning & Safety Guidance (instant **108** emergency modal & persistent strip)
- **Feature 24 [NEW]:** Health Data Trust Labels (`Patient-Entered`, `OCR-Extracted`, `Doctor-Verified` + date)
- **Feature 26 [NEW]:** Teach-Back Understanding Check (voice-enabled EN/HI/MR comprehension check)
- **Feature 27 [NEW]:** Basic-Phone & Assisted Mode (IVR/SMS preview, offline save queue with sync, Simple Mode)
- **Feature 28 [NEW]:** Emergency Heart Card (printable white card with scannable SVG QR code & opt-in/revoke controls)
- **Feature 29 [NEW]:** Family Caregiver Circle (opt-in missed-medicine & appointment alerts, instant revoke)
- **Feature 30 [NEW]:** Scheme Readiness Checker (interactive plain-language document checklist)
- **Feature 31 [NEW]:** **10-Year Heart Risk Predictor (WHO South Asia Chart)** — both Lab & Non-Lab (BMI) modes, 5-band scale (Very Low to Very High), modifiable factor comparison, age 40–74 & known-CVD eligibility checks, limitations & doctor review queue

### 2. Cardiologist Dashboard (`Clinical Management`)
- **Feature 12:** Patient Management (assigned patients, full vitals, medical records, Trust Labels)
- **Feature 13:** AI-Supported Patient Assessment (validate/modify/reject Feature 3 & Feature 31 assessments; edit & verify OCR report values → promotes Trust Label to `Doctor-Verified`)
- **Feature 14:** Appointment & Check-up Management (accept/reject/complete, publish slots)
- **Feature 15:** Patient Care & Recovery Monitoring (create patient care plans, schedule follow-ups)
- **Feature 16:** Secure Patient Communication (direct care-team messaging)
- **Feature 17:** Digital Report Generation (printable clean clinical health summary)
- **Feature 18:** Hospital Issue Reporting (auto-categorized NLP tickets + CareLink trigger)
- **Feature 23 [NEW]:** CareLink Approvals (review affected appointments & approve reschedule / alternate facility before rural patients travel)
- **Feature 25 [NEW]:** Care-Gap Radar (transparent rule-based follow-up list + flagged Teach-Back checks)

### 3. Hospital Administrator Dashboard (`Operational Support`)
- **Feature 18:** Issue Ticket Tracker & Resolution Analytics (Recharts bar chart, equipment registry, Pending → In Progress → Resolved)
- **Feature 23 [NEW]:** Privacy-Safe CareLink Operations View (sees appointment impact aliases & slots, **never** clinical diagnoses or reports)
- **RBAC & Security:** Role-based accounts view & live security audit log (DPDP-aware design)

---

## Demo Accounts (Password: `Demo@123`)
| Role | Email | Password |
|---|---|---|
| Patient (Ramesh Patil, Rural Baramati) | `patient@cardioguard.ai` | `Demo@123` |
| Cardiologist (Dr. Ananya Mehta) | `doctor@cardioguard.ai` | `Demo@123` |
| Hospital Admin (Vikram Joshi) | `admin@cardioguard.ai` | `Demo@123` |

*(You can also use the 1-click Demo buttons right on the landing page!)*

---

## Quick Start

### Option 1: One-Click Windows Launch
Double-click `run.bat` inside `cardioguard-ai/`.

### Option 2: Terminal
```bash
cd cardioguard-ai

# 1. Install backend & frontend dependencies
npm run install:all

# 2. Build React frontend (served cleanly by Express on http://localhost:5050)
npm run build

# 3. Start CARDIOGUARD AI Server
npm start
```

Open **`http://localhost:5050`** in your browser!

### Development Mode (Hot Reload)
- Terminal 1: `npm run dev:backend` (runs on `http://localhost:5050`)
- Terminal 2: `npm run dev:frontend` (runs on `http://localhost:5173` with `/api` proxy)

### Optional: Python AI / ML & PyMuPDF Service
```bash
cd ai-service
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```
*(The Node.js backend automatically uses MongoDB when `MONGODB_URI` is set and falls back cleanly to a persistent embedded JSON store at `backend/data/store.json` out of the box.)*

---

## Safety & Limitations
- AI assessments are **preliminary decision-support demonstrations only** and never replace a licensed cardiologist’s diagnosis or treatment.
- Feature 3 (UCI-inspired demo) uses a small non-India dataset.
- Feature 31 (WHO South Asia 10-year chart approximation) applies only to ages 40–74 without known heart disease or stroke and must be verified against official WHO charts before real-world use.
- **Emergency:** For chest pain, breathlessness, cold sweat, or fainting, call **108** immediately.
