import express from 'express';
import { body, validationResult } from 'express-validator';
import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';
import Prescription from '../models/Prescription.js';
import DiagnosisLog from '../models/DiagnosisLog.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

// Get logged-in patient's own profile (for patient role)
router.get('/me', authorize('patient'), async (req, res) => {
  try {
    const patient = await Patient.findOne({ userId: req.user._id });
    if (!patient) return res.status(404).json({ message: 'Patient profile not found. Please complete registration.' });
    const appointments = await Appointment.find({ patientId: patient._id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1 });
    const prescriptions = await Prescription.find({ patientId: patient._id })
      .populate('doctorId', 'name')
      .sort({ createdAt: -1 });
    res.json({
      ...patient.toObject(),
      appointments,
      prescriptions,
      timeline: [
        ...appointments.map(a => ({ type: 'appointment', date: a.date, data: a })),
        ...prescriptions.map(p => ({ type: 'prescription', date: p.createdAt, data: p }))
      ].sort((a, b) => new Date(b.date) - new Date(a.date))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all patients
router.get('/', authorize('admin', 'doctor', 'receptionist'), async (req, res) => {
  try {
    const { search } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { contact: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (req.user.role === 'receptionist') {
      filter.createdBy = req.user._id;
    }

    const patients = await Patient.find(filter)
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });
    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get patient by ID with full history
router.get('/:id', authorize('admin', 'doctor', 'receptionist', 'patient'), async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id).populate('createdBy', 'name');
    if (!patient) return res.status(404).json({ message: 'Patient not found' });

    // Patient can only view own profile
    if (req.user.role === 'patient' && patient.userId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const appointments = await Appointment.find({ patientId: patient._id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1 });
    const prescriptions = await Prescription.find({ patientId: patient._id })
      .populate('doctorId', 'name')
      .sort({ createdAt: -1 });

    res.json({
      ...patient.toObject(),
      appointments,
      prescriptions,
      timeline: [
        ...appointments.map(a => ({
          type: 'appointment',
          date: a.date,
          data: a
        })),
        ...prescriptions.map(p => ({
          type: 'prescription',
          date: p.createdAt,
          data: p
        }))
      ].sort((a, b) => new Date(b.date) - new Date(a.date))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create patient
router.post('/', authorize('admin', 'receptionist'), [
  body('name').trim().notEmpty(),
  body('age').isInt({ min: 1 }),
  body('gender').isIn(['male', 'female', 'other']),
  body('contact').trim().notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const patient = await Patient.create({
      ...req.body,
      createdBy: req.user._id
    });
    res.status(201).json(patient);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update patient
router.put('/:id', authorize('admin', 'receptionist'), async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    ).populate('createdBy', 'name');
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    res.json(patient);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
