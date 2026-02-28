import express from 'express';
import { body, validationResult } from 'express-validator';
import PDFDocument from 'pdfkit';
import Prescription from '../models/Prescription.js';
import Appointment from '../models/Appointment.js';
import Patient from '../models/Patient.js';
import User from '../models/User.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

// Get prescriptions
router.get('/', authorize('admin', 'doctor', 'receptionist', 'patient'), async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === 'doctor') filter.doctorId = req.user._id;
    if (req.user.role === 'patient') {
      const patients = await Patient.find({ userId: req.user._id });
      filter.patientId = { $in: patients.map(p => p._id) };
    }

    const prescriptions = await Prescription.find(filter)
      .populate('patientId', 'name age gender')
      .populate('doctorId', 'name specialization')
      .sort({ createdAt: -1 });
    res.json(prescriptions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single prescription
router.get('/:id', authorize('admin', 'doctor', 'receptionist', 'patient'), async (req, res) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate('patientId')
      .populate('doctorId', 'name specialization');
    if (!prescription) return res.status(404).json({ message: 'Prescription not found' });

    if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ userId: req.user._id });
      if (prescription.patientId._id.toString() !== patient?._id.toString()) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    res.json(prescription);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create prescription
router.post('/', authorize('admin', 'doctor'), [
  body('patientId').notEmpty(),
  body('medicines').isArray(),
  body('medicines.*.name').trim().notEmpty(),
  body('medicines.*.dosage').trim().notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { patientId, appointmentId, medicines, instructions, diagnosis, aiExplanation } = req.body;

    const prescription = await Prescription.create({
      patientId,
      doctorId: req.user._id,
      appointmentId: appointmentId || undefined,
      medicines,
      instructions,
      diagnosis,
      aiExplanation
    });

    if (appointmentId) {
      await Appointment.findByIdAndUpdate(appointmentId, { status: 'completed' });
    }

    const populated = await Prescription.findById(prescription._id)
      .populate('patientId', 'name age gender')
      .populate('doctorId', 'name specialization');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update prescription
router.put('/:id', authorize('admin', 'doctor'), async (req, res) => {
  try {
    const prescription = await Prescription.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    ).populate('patientId').populate('doctorId', 'name specialization');
    if (!prescription) return res.status(404).json({ message: 'Prescription not found' });
    res.json(prescription);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Generate PDF
router.get('/:id/pdf', authorize('admin', 'doctor', 'receptionist', 'patient'), async (req, res) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate('patientId')
      .populate('doctorId', 'name specialization');
    if (!prescription) return res.status(404).json({ message: 'Prescription not found' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=prescription-${prescription._id}.pdf`);

    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    doc.fontSize(20).text('PRESCRIPTION', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Date: ${new Date(prescription.createdAt).toLocaleDateString()}`, { align: 'right' });
    doc.moveDown(2);

    doc.fontSize(12).text(`Patient: ${prescription.patientId.name}`, { continued: false });
    doc.text(`Age: ${prescription.patientId.age} | Gender: ${prescription.patientId.gender}`);
    doc.moveDown();

    doc.text(`Doctor: Dr. ${prescription.doctorId.name}`);
    if (prescription.doctorId.specialization) doc.text(`Specialization: ${prescription.doctorId.specialization}`);
    doc.moveDown(2);

    doc.fontSize(14).text('Medicines:', { underline: true });
    doc.moveDown(0.5);
    prescription.medicines.forEach((med, i) => {
      doc.fontSize(10).text(`${i + 1}. ${med.name} - ${med.dosage}${med.frequency ? `, ${med.frequency}` : ''}${med.duration ? ` for ${med.duration}` : ''}`);
    });
    doc.moveDown();

    if (prescription.instructions) {
      doc.fontSize(12).text('Instructions:', { underline: true });
      doc.fontSize(10).text(prescription.instructions);
      doc.moveDown();
    }

    if (prescription.diagnosis) {
      doc.fontSize(12).text('Diagnosis:', { underline: true });
      doc.fontSize(10).text(prescription.diagnosis);
      doc.moveDown();
    }

    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
