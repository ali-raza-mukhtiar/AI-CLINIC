import express from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import DiagnosisLog from '../models/DiagnosisLog.js';
import Prescription from '../models/Prescription.js';
import { authenticate, authorize, requireProPlan } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate);

let genAI = null;
if (process.env.GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

const callGemini = async (prompt, fallbackMessage = 'AI service unavailable') => {
  if (!genAI) return { success: false, message: fallbackMessage };
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent(prompt);
    const response = result.response.text();
    return { success: true, data: response };
  } catch (error) {
    console.error('Gemini AI Error:', error.message);
    return { success: false, message: fallbackMessage };
  }
};

// AI Feature 1: Smart Symptom Checker (Pro plan or Doctor role)
router.post('/symptom-checker', authorize('doctor', 'admin'), async (req, res) => {
  try {
    const { symptoms, age, gender, medicalHistory, patientId } = req.body;

    if (!symptoms || !symptoms.trim()) {
      return res.status(400).json({ message: 'Symptoms are required' });
    }

    const hasPro = req.user.subscriptionPlan === 'pro' || req.user.role === 'admin';
    if (!hasPro) {
      return res.status(403).json({
        message: 'Pro subscription required for AI features',
        suggestion: 'Upgrade to Pro plan to access AI-assisted diagnosis'
      });
    }

    const prompt = `You are a medical assistant. Based on the following information, provide:
1. Possible conditions (list 3-5 most likely)
2. Risk level: low, medium, or high
3. Suggested tests to confirm
4. General advice (keep it brief)

Patient Info:
- Symptoms: ${symptoms}
- Age: ${age || 'Not specified'}
- Gender: ${gender || 'Not specified'}
- Medical History: ${medicalHistory || 'None provided'}

Respond in JSON format:
{
  "possibleConditions": ["condition1", "condition2", ...],
  "riskLevel": "low|medium|high",
  "suggestedTests": ["test1", "test2", ...],
  "advice": "brief advice string"
}`;

    const result = await callGemini(prompt, 'AI diagnosis unavailable. Please try again later.');

    if (!result.success) {
      return res.json({
        success: false,
        message: result.message,
        fallback: true
      });
    }

    let parsed;
    try {
      const jsonMatch = result.data.match(/\{[\s\S]*\}/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch {
      parsed = {
        possibleConditions: ['Unable to parse - please consult directly'],
        riskLevel: 'medium',
        suggestedTests: ['General checkup recommended'],
        advice: result.data
      };
    }

    await DiagnosisLog.create({
      patientId: patientId || null,
      doctorId: req.user._id,
      symptoms,
      age,
      gender,
      medicalHistory,
      aiResponse: parsed,
      riskLevel: parsed.riskLevel || 'medium',
      suggestedTests: parsed.suggestedTests || [],
      possibleConditions: parsed.possibleConditions || []
    });

    res.json({
      success: true,
      data: parsed
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// AI Feature 2: Prescription Explanation
router.post('/prescription-explanation', authorize('doctor', 'admin'), async (req, res) => {
  try {
    const { prescriptionId, medicines, instructions } = req.body;

    const hasPro = req.user.subscriptionPlan === 'pro' || req.user.role === 'admin';
    if (!hasPro) {
      return res.status(403).json({
        message: 'Pro subscription required for AI features'
      });
    }

    const medsText = medicines
      ? medicines.map(m => `${m.name} (${m.dosage})`).join(', ')
      : 'No medicines specified';

    const prompt = `Generate a simple, patient-friendly explanation for this prescription. Include:
1. What each medicine does (in simple terms)
2. Lifestyle recommendations (diet, rest, etc.)
3. Preventive advice for the future
4. When to seek immediate medical help

Medicines: ${medsText}
Instructions: ${instructions || 'As prescribed'}

Keep it concise (under 200 words) and use simple language.`;

    const result = await callGemini(prompt, 'AI explanation unavailable.');

    if (!result.success) {
      return res.json({
        success: false,
        message: result.message,
        fallback: true
      });
    }

    if (prescriptionId) {
      await Prescription.findByIdAndUpdate(prescriptionId, {
        aiExplanation: result.data
      });
    }

    res.json({
      success: true,
      explanation: result.data
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// AI Feature 3: Risk Flagging (detect patterns)
router.get('/risk-flags/:patientId', authorize('doctor', 'admin'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const logs = await DiagnosisLog.find({ patientId })
      .sort({ createdAt: -1 })
      .limit(20);

    const highRiskCount = logs.filter(l => l.riskLevel === 'high').length;
    const conditions = logs.flatMap(l => l.possibleConditions || []);

    const flags = [];
    if (highRiskCount >= 2) flags.push({ type: 'repeated_high_risk', message: 'Multiple high-risk assessments in history' });
    if (conditions.length >= 5) flags.push({ type: 'chronic_pattern', message: 'Frequent consultations - consider chronic care review' });

    res.json({ flags, logsCount: logs.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
