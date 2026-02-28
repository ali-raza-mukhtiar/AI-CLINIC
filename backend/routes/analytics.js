import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';
import Prescription from '../models/Prescription.js';
import DiagnosisLog from '../models/DiagnosisLog.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate);

// Admin Analytics
router.get('/admin', authorize('admin'), async (req, res) => {
  try {
    const totalPatients = await Patient.countDocuments();
    const totalDoctors = await User.countDocuments({ role: 'doctor' });
    const totalReceptionists = await User.countDocuments({ role: 'receptionist' });

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyAppointments = await Appointment.countDocuments({
      createdAt: { $gte: startOfMonth }
    });

    const completedAppointments = await Appointment.countDocuments({
      status: 'completed',
      createdAt: { $gte: startOfMonth }
    });

    const prescriptionCount = await Prescription.countDocuments({
      createdAt: { $gte: startOfMonth }
    });

    // Simulated revenue (500 per completed appointment)
    const revenue = completedAppointments * 500;

    // Most common diagnosis (from prescriptions)
    const diagnosisAgg = await Prescription.aggregate([
      { $match: { diagnosis: { $exists: true, $ne: '' } } },
      { $group: { _id: '$diagnosis', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      d.setDate(1);
      d.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setMonth(end.getMonth() + 1);
      const count = await Appointment.countDocuments({
        date: { $gte: d, $lt: end }
      });
      last6Months.push({
        month: d.toLocaleString('default', { month: 'short' }),
        year: d.getFullYear(),
        appointments: count
      });
    }

    res.json({
      totalPatients,
      totalDoctors,
      totalReceptionists,
      monthlyAppointments,
      completedAppointments,
      prescriptionCount,
      revenue,
      topDiagnoses: diagnosisAgg,
      monthlyTrend: last6Months
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Doctor Analytics
router.get('/doctor', authorize('doctor'), async (req, res) => {
  try {
    const doctorId = req.user._id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dailyAppointments = await Appointment.countDocuments({
      doctorId,
      date: { $gte: today, $lt: tomorrow },
      status: { $in: ['pending', 'confirmed'] }
    });

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyAppointments = await Appointment.countDocuments({
      doctorId,
      createdAt: { $gte: startOfMonth }
    });

    const monthlyPrescriptions = await Prescription.countDocuments({
      doctorId,
      createdAt: { $gte: startOfMonth }
    });

    const completedThisMonth = await Appointment.countDocuments({
      doctorId,
      status: 'completed',
      createdAt: { $gte: startOfMonth }
    });

    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      d.setDate(1);
      d.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setMonth(end.getMonth() + 1);
      const count = await Appointment.countDocuments({
        doctorId,
        date: { $gte: d, $lt: end }
      });
      last6Months.push({
        month: d.toLocaleString('default', { month: 'short' }),
        appointments: count
      });
    }

    res.json({
      dailyAppointments,
      monthlyAppointments,
      monthlyPrescriptions,
      completedThisMonth,
      monthlyTrend: last6Months
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Predictive Analytics (Final Hackathon - Pro only)
router.get('/predictive', authorize('admin'), async (req, res) => {
  try {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const diagnosisAgg = await Prescription.aggregate([
      { $match: { createdAt: { $gte: startOfMonth }, diagnosis: { $exists: true, $ne: '' } } },
      { $group: { _id: '$diagnosis', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 }
    ]);

    const mostCommonDisease = diagnosisAgg[0]?._id || 'N/A';

    const last3Months = [];
    for (let i = 2; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      d.setDate(1);
      d.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setMonth(end.getMonth() + 1);
      const count = await Appointment.countDocuments({
        date: { $gte: d, $lt: end }
      });
      last3Months.push(count);
    }

    const avgLoad = last3Months.reduce((a, b) => a + b, 0) / 3;
    const forecast = Math.round(avgLoad * 1.05);

    res.json({
      mostCommonDiseaseThisMonth: mostCommonDisease,
      patientLoadForecast: forecast,
      last3MonthsData: last3Months
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
