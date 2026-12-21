const mongoose = require('mongoose');

const TrustFieldSchema = new mongoose.Schema(
  {
    value: mongoose.Schema.Types.Mixed,
    source: {
      type: String,
      enum: ['patient-entered', 'ocr-extracted', 'doctor-verified'],
      default: 'patient-entered',
    },
    date: { type: String },
    verifiedBy: { type: String },
    confidence: { type: Number },
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['patient', 'cardiologist', 'admin'], required: true },
    preferredLanguage: { type: String, enum: ['en', 'hi', 'mr'], default: 'en' },
    phone: String,
    village: String,
    specialization: String,
    hospital: String,
    assistedMode: { type: Boolean, default: false },
    consentGiven: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const ProfileSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true },
    age: Number,
    sex: { type: String, enum: ['male', 'female', 'other'] },
    heightCm: Number,
    weightKg: Number,
    bmi: TrustFieldSchema,
    bloodGroup: String,
    systolicBP: TrustFieldSchema,
    diastolicBP: TrustFieldSchema,
    heartRate: TrustFieldSchema,
    cholesterol: TrustFieldSchema,
    hdl: TrustFieldSchema,
    ldl: TrustFieldSchema,
    fastingGlucose: TrustFieldSchema,
    smoking: { type: String, enum: ['never', 'former', 'current'], default: 'never' },
    diabetes: { type: Boolean, default: false },
    hypertension: { type: Boolean, default: false },
    knownCVD: { type: Boolean, default: false },
    physicalActivity: String,
    dietType: String,
    allergies: [String],
    conditions: [String],
    familyHistory: [String],
    currentSymptoms: [String],
    emergencyContact: { name: String, phone: String, relation: String },
    ashaWorker: { name: String, phone: String, consent: Boolean },
  },
  { timestamps: true }
);

const ReportSchema = new mongoose.Schema(
  {
    patientId: String,
    title: String,
    category: { type: String, enum: ['ECG', 'Blood Test', 'Cholesterol', 'Echo', 'Prescription', 'Other'] },
    reportDate: String,
    fileName: String,
    fileUrl: String,
    mimeType: String,
    extractedValues: [mongoose.Schema.Types.Mixed],
    ocrStatus: { type: String, enum: ['pending', 'extracted', 'patient-confirmed', 'doctor-verified'], default: 'extracted' },
    sharedWithDoctor: { type: Boolean, default: true },
    verifiedByDoctor: String,
    notes: String,
  },
  { timestamps: true }
);

const RiskAssessmentSchema = new mongoose.Schema(
  {
    patientId: String,
    type: { type: String, enum: ['preliminary-uci', 'who-south-asia-10yr'] },
    variant: { type: String, enum: ['lab', 'non-lab', 'uci-demo'] },
    inputs: mongoose.Schema.Types.Mixed,
    category: String,
    score: Number,
    factors: [mongoose.Schema.Types.Mixed],
    missingFields: [String],
    unverifiedFields: [String],
    outdatedFields: [String],
    warnings: [String],
    reviewStatus: { type: String, enum: ['pending', 'approved', 'modified', 'rejected'], default: 'pending' },
    doctorNotes: String,
    reviewedBy: String,
    reviewedAt: String,
  },
  { timestamps: true }
);

const MedicineSchema = new mongoose.Schema(
  {
    patientId: String,
    name: String,
    dosage: String,
    frequency: String,
    times: [String],
    foodTiming: String,
    prescribedBy: String,
    active: { type: Boolean, default: true },
    notes: String,
  },
  { timestamps: true }
);

const AppointmentSchema = new mongoose.Schema(
  {
    patientId: String,
    doctorId: String,
    date: String,
    time: String,
    type: { type: String, enum: ['Consultation', 'ECG Check', 'Echo Test', 'Follow-up', 'Online Consult'] },
    requiredEquipment: String,
    status: { type: String, enum: ['pending', 'confirmed', 'reschedule-suggested', 'completed', 'cancelled', 'missed'], default: 'pending' },
    reason: String,
    notes: String,
  },
  { timestamps: true }
);

const CarePlanSchema = new mongoose.Schema(
  {
    patientId: String,
    doctorId: String,
    title: String,
    observations: String,
    dietGuidance: [String],
    exerciseGuidance: [String],
    precautions: [String],
    followUpDate: String,
    status: { type: String, enum: ['active', 'updated', 'completed'], default: 'active' },
  },
  { timestamps: true }
);

const HospitalIssueSchema = new mongoose.Schema(
  {
    ticketCode: String,
    reportedBy: String,
    equipmentId: String,
    equipmentName: String,
    category: String,
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    aiSuggestedPriority: String,
    aiCategory: String,
    description: String,
    status: { type: String, enum: ['pending', 'in-progress', 'resolved'], default: 'pending' },
    assignedTo: String,
    resolutionNotes: String,
    repeatCount: { type: Number, default: 1 },
  },
  { timestamps: true }
);

const CareLinkAlertSchema = new mongoose.Schema(
  {
    issueId: String,
    equipmentId: String,
    equipmentName: String,
    appointmentId: String,
    patientAlias: String,
    appointmentDate: String,
    appointmentTime: String,
    appointmentType: String,
    suggestedSlot: String,
    alternateFacility: String,
    staffApproved: { type: Boolean, default: false },
    patientNotified: { type: Boolean, default: false },
    status: { type: String, enum: ['awaiting-approval', 'approved-notified', 'resolved'], default: 'awaiting-approval' },
  },
  { timestamps: true }
);

module.exports = {
  User: mongoose.models.User || mongoose.model('User', UserSchema),
  Profile: mongoose.models.Profile || mongoose.model('Profile', ProfileSchema),
  Report: mongoose.models.Report || mongoose.model('Report', ReportSchema),
  RiskAssessment: mongoose.models.RiskAssessment || mongoose.model('RiskAssessment', RiskAssessmentSchema),
  Medicine: mongoose.models.Medicine || mongoose.model('Medicine', MedicineSchema),
  Appointment: mongoose.models.Appointment || mongoose.model('Appointment', AppointmentSchema),
  CarePlan: mongoose.models.CarePlan || mongoose.model('CarePlan', CarePlanSchema),
  HospitalIssue: mongoose.models.HospitalIssue || mongoose.model('HospitalIssue', HospitalIssueSchema),
  CareLinkAlert: mongoose.models.CareLinkAlert || mongoose.model('CareLinkAlert', CareLinkAlertSchema),
};
