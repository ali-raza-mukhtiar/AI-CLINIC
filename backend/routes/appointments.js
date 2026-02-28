import express from 'express';
import { body, validationResult } from 'express-validator';
import Appointment from '../models/Appointment.js';
import Patient from '../models/Patient.js';
import User from '../models/User.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

// Get appointments (filtered by role)
router.get('/', authorize('admin', 'doctor', 'receptionist', 'patient'), async (req, res) => {
  try {
    const { status, date, doctorId } = req.query;
    const filter = {};

    if (req.user.role === 'doctor') filter.doctorId = req.user._id;
    if (req.user.role === 'patient') {
      const patients = await Patient.find({ userId: req.user._id });
      filter.patientId = { $in: patients.map(p => p._id) };
    }
    if (status) filter.status = status;
    if (date) filter.date = { $gte: new Date(date), $lt: new Date(new Date(date).setDate(new Date(date).getDate() + 1)) };
    if (doctorId) filter.doctorId = doctorId;

    const appointments = await Appointment.find(filter)
      .populate('patientId', 'name age gender contact')
      .populate('doctorId', 'name specialization')
      .populate('bookedBy', 'name')
      .sort({ date: 1 });
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single appointment
router.get('/:id', authorize('admin', 'doctor', 'receptionist', 'patient'), async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patientId')
      .populate('doctorId', 'name specialization')
      .populate('bookedBy', 'name');
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    res.json(appointment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create appointment
router.post('/', authorize('admin', 'receptionist', 'patient'), [
  body('patientId').notEmpty(),
  body('doctorId').notEmpty(),
  body('date').isISO8601(),
  body('timeSlot').trim().notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { patientId, doctorId, date, timeSlot, notes } = req.body;

    if (req.user.role === 'patient') {
      const myPatient = await Patient.findOne({ userId: req.user._id });
      if (!myPatient || myPatient._id.toString() !== patientId) {
        return res.status(403).json({ message: 'You can only book for your own profile' });
      }
    }

    const conflict = await Appointment.findOne({
      doctorId,
      date: new Date(date),
      timeSlot,
      status: { $in: ['pending', 'confirmed'] }
    });
    if (conflict) {
      return res.status(400).json({ message: 'Time slot already booked' });
    }

    const appointment = await Appointment.create({
      patientId,
      doctorId,
      date,
      timeSlot,
      notes,
      bookedBy: req.user._id
    });

    const populated = await Appointment.findById(appointment._id)
      .populate('patientId', 'name age contact')
      .populate('doctorId', 'name specialization');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update appointment (status) - patient can cancel own
router.put('/:id', authorize('admin', 'doctor', 'receptionist', 'patient'), async (req, res) => {
  try {
    const { status } = req.body;
    const appointment = await Appointment.findById(req.params.id).populate('patientId');
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    if (req.user.role === 'patient') {
      const myPatient = await Patient.findOne({ userId: req.user._id });
      if (!myPatient || appointment.patientId._id.toString() !== myPatient._id.toString()) {
        return res.status(403).json({ message: 'You can only update your own appointments' });
      }
      if (status !== 'cancelled') {
        return res.status(403).json({ message: 'Patients can only cancel appointments' });
      }
    }
    const updated = await Appointment.findByIdAndUpdate(req.params.id, { status }, { new: true })
      .populate('patientId').populate('doctorId', 'name specialization');
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get doctor schedule
router.get('/schedule/:doctorId', authorize('admin', 'receptionist', 'doctor', 'patient'), async (req, res) => {
  try {
    const { date } = req.query;
    const start = date ? new Date(date) : new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const appointments = await Appointment.find({
      doctorId: req.params.doctorId,
      date: { $gte: start, $lt: end },
      status: { $in: ['pending', 'confirmed'] }
    }).populate('patientId', 'name contact');
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
