import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema({
  name: { type: String, required: true },
  age: { type: Number, required: true },
  gender: { type: String, enum: ['male', 'female', 'other'], required: true },
  contact: { type: String, required: true },
  email: { type: String },
  address: { type: String },
  bloodGroup: { type: String },
  allergies: { type: String },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // If patient has login
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model('Patient', patientSchema);
