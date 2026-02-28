import express from 'express';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

const FREE_PLAN_PATIENT_LIMIT = 50;

// Get plan limits
router.get('/limits', authenticate, async (req, res) => {
  try {
    const user = req.user;
    const patientCount = await Patient.countDocuments();

    const limits = {
      plan: user.subscriptionPlan,
      patientLimit: user.subscriptionPlan === 'pro' ? Infinity : FREE_PLAN_PATIENT_LIMIT,
      patientCount,
      aiEnabled: user.subscriptionPlan === 'pro' || user.role === 'admin'
    };

    res.json(limits);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Upgrade/Downgrade (Admin only - simulation)
router.put('/:userId', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { subscriptionPlan } = req.body;
    if (!['free', 'pro'].includes(subscriptionPlan)) {
      return res.status(400).json({ message: 'Invalid plan' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { subscriptionPlan },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({ message: 'Subscription updated', user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Check if patient limit reached (for Free plan)
router.get('/check-limit', authenticate, authorize('admin', 'receptionist'), async (req, res) => {
  try {
    const patientCount = await Patient.countDocuments();
    const limit = req.user.subscriptionPlan === 'pro' ? Infinity : FREE_PLAN_PATIENT_LIMIT;
    const canAdd = patientCount < limit;

    res.json({ canAdd, patientCount, limit });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
