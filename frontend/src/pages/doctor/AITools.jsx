import { useState } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

export default function DoctorAITools() {
  const { user } = useAuth();
  const hasPro = user?.subscriptionPlan === 'pro' || user?.role === 'admin';

  const [symptomData, setSymptomData] = useState({ symptoms: '', age: '', gender: '', medicalHistory: '' });
  const [symptomResult, setSymptomResult] = useState(null);
  const [symptomLoading, setSymptomLoading] = useState(false);

  const [prescriptionId, setPrescriptionId] = useState('');
  const [prescriptionMeds, setPrescriptionMeds] = useState('');
  const [prescriptionInst, setPrescriptionInst] = useState('');
  const [explanation, setExplanation] = useState('');
  const [explainLoading, setExplainLoading] = useState(false);

  const runSymptomCheck = async (e) => {
    e.preventDefault();
    if (!hasPro) {
      alert('Pro subscription required for AI features');
      return;
    }
    setSymptomLoading(true);
    setSymptomResult(null);
    try {
      const res = await api.post('/ai/symptom-checker', symptomData);
      setSymptomResult(res.data);
    } catch (err) {
      setSymptomResult({ success: false, message: err.response?.data?.message || 'Error' });
    } finally {
      setSymptomLoading(false);
    }
  };

  const runExplanation = async (e) => {
    e.preventDefault();
    if (!hasPro) {
      alert('Pro subscription required for AI features');
      return;
    }
    setExplainLoading(true);
    setExplanation('');
    try {
      const medicines = prescriptionMeds.split('\n').map(line => {
        const [name, dosage] = line.split('-').map(s => s.trim());
        return { name: name || 'Unknown', dosage: dosage || '' };
      });
      const res = await api.post('/ai/prescription-explanation', {
        prescriptionId: prescriptionId || undefined,
        medicines,
        instructions: prescriptionInst
      });
      setExplanation(res.data.explanation || res.data.message);
    } catch (err) {
      setExplanation(err.response?.data?.message || 'Error');
    } finally {
      setExplainLoading(false);
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>AI Tools</h1>
      {!hasPro && (
        <div className="card" style={{ marginBottom: '1.5rem', background: '#fef3c7', border: '1px solid #d97706' }}>
          <strong>Pro subscription required</strong> for AI features. Contact admin to upgrade.
        </div>
      )}

      <div className="dashboard-grid">
        <div className="card">
          <h3>🤖 Smart Symptom Checker</h3>
          <form onSubmit={runSymptomCheck}>
            <label>Symptoms</label>
            <textarea value={symptomData.symptoms} onChange={e => setSymptomData({...symptomData, symptoms: e.target.value})} required rows={3} style={{ width: '100%' }} />
            <div className="form-grid" style={{ marginTop: '0.5rem' }}>
              <div>
                <label>Age</label>
                <input type="number" value={symptomData.age} onChange={e => setSymptomData({...symptomData, age: e.target.value})} />
              </div>
              <div>
                <label>Gender</label>
                <select value={symptomData.gender} onChange={e => setSymptomData({...symptomData, gender: e.target.value})}>
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <label>Medical History (optional)</label>
            <textarea value={symptomData.medicalHistory} onChange={e => setSymptomData({...symptomData, medicalHistory: e.target.value})} rows={2} style={{ width: '100%' }} />
            <button type="submit" className="btn-primary" disabled={symptomLoading} style={{ marginTop: '1rem' }}>
              {symptomLoading ? 'Analyzing...' : 'Analyze'}
            </button>
          </form>
          {symptomResult && (
            <div className="ai-result" style={{ marginTop: '1rem', padding: '1rem', background: '#f0fdfa', borderRadius: 8 }}>
              {symptomResult.success ? (
                <>
                  <p><strong>Risk:</strong> <span className={`status-badge status-${symptomResult.data?.riskLevel}`}>{symptomResult.data?.riskLevel}</span></p>
                  <p><strong>Possible conditions:</strong> {symptomResult.data?.possibleConditions?.join(', ') || 'N/A'}</p>
                  <p><strong>Suggested tests:</strong> {symptomResult.data?.suggestedTests?.join(', ') || 'N/A'}</p>
                  <p><strong>Advice:</strong> {symptomResult.data?.advice}</p>
                </>
              ) : (
                <p>{symptomResult.message}</p>
              )}
            </div>
          )}
        </div>

        <div className="card">
          <h3>📋 Prescription Explanation</h3>
          <p style={{ fontSize: '0.875rem', color: '#5f6b6a' }}>Generate patient-friendly explanation. Enter one medicine per line: "Name - Dosage"</p>
          <form onSubmit={runExplanation}>
            <label>Medicines</label>
            <textarea value={prescriptionMeds} onChange={e => setPrescriptionMeds(e.target.value)} rows={4} placeholder="Paracetamol - 500mg&#10;Amoxicillin - 250mg" style={{ width: '100%' }} />
            <label>Instructions</label>
            <textarea value={prescriptionInst} onChange={e => setPrescriptionInst(e.target.value)} rows={2} style={{ width: '100%' }} />
            <button type="submit" className="btn-primary" disabled={explainLoading} style={{ marginTop: '1rem' }}>
              {explainLoading ? 'Generating...' : 'Generate Explanation'}
            </button>
          </form>
          {explanation && (
            <div className="ai-result" style={{ marginTop: '1rem', padding: '1rem', background: '#f0fdfa', borderRadius: 8, whiteSpace: 'pre-wrap' }}>
              {explanation}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
