import mongoose from 'mongoose';

const diagnosisLogSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  symptoms: { type: String, required: true },
  age: { type: Number },
  gender: { type: String },
  medicalHistory: { type: String },
  aiResponse: { type: Object },
  riskLevel: { type: String, enum: ['low', 'medium', 'high'] },
  suggestedTests: [String],
  possibleConditions: [String],
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model('DiagnosisLog', diagnosisLogSchema);
