import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function DoctorPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [form, setForm] = useState({
    patientId: '',
    appointmentId: '',
    medicines: [{ name: '', dosage: '', frequency: '', duration: '' }],
    instructions: '',
    diagnosis: ''
  });

  useEffect(() => {
    api.get('/prescriptions').then(res => setPrescriptions(res.data)).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (showForm) {
      api.get('/patients').then(res => setPatients(res.data));
      api.get('/users/doctors').then(res => setDoctors(res.data));
      api.get('/appointments', { params: { status: 'confirmed' } }).then(res => setAppointments(res.data));
    }
  }, [showForm]);

  const addMedicine = () => setForm(f => ({ ...f, medicines: [...f.medicines, { name: '', dosage: '', frequency: '', duration: '' }] }));
  const updateMedicine = (i, field, val) => {
    const m = [...form.medicines];
    m[i] = { ...m[i], [field]: val };
    setForm({ ...form, medicines: m });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        patientId: form.patientId,
        appointmentId: form.appointmentId || undefined,
        medicines: form.medicines.filter(m => m.name && m.dosage),
        instructions: form.instructions,
        diagnosis: form.diagnosis
      };
      await api.post('/prescriptions', payload);
      setShowForm(false);
      setForm({ patientId: '', appointmentId: '', medicines: [{ name: '', dosage: '', frequency: '', duration: '' }], instructions: '', diagnosis: '' });
      api.get('/prescriptions').then(res => setPrescriptions(res.data));
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  const generateAIExplanation = async (p) => {
    try {
      const res = await api.post('/ai/prescription-explanation', {
        prescriptionId: p._id,
        medicines: p.medicines,
        instructions: p.instructions
      });
      if (res.data.explanation) {
        setPrescriptions(prev => prev.map(pr => pr._id === p._id ? { ...pr, aiExplanation: res.data.explanation } : pr));
      } else {
        alert(res.data.message || 'AI unavailable');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to generate');
    }
  };

  const downloadPdf = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/prescriptions/${id}/pdf`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prescription-${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Download failed');
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <h1>Prescriptions</h1>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'New Prescription'}</button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>New Prescription</h3>
          <div className="form-grid">
            <div>
              <label>Patient</label>
              <select value={form.patientId} onChange={e => setForm({...form, patientId: e.target.value})} required>
                <option value="">Select</option>
                {patients.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label>Appointment (optional)</label>
              <select value={form.appointmentId} onChange={e => setForm({...form, appointmentId: e.target.value})}>
                <option value="">None</option>
                {appointments.filter(a => a.patientId?._id === form.patientId).map(a => (
                  <option key={a._id} value={a._id}>{new Date(a.date).toLocaleDateString()} - {a.timeSlot}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ marginTop: '1rem' }}>
            <label>Medicines</label>
            {form.medicines.map((m, i) => (
              <div key={i} className="medicine-row">
                <input placeholder="Medicine" value={m.name} onChange={e => updateMedicine(i, 'name', e.target.value)} />
                <input placeholder="Dosage" value={m.dosage} onChange={e => updateMedicine(i, 'dosage', e.target.value)} />
                <input placeholder="Frequency" value={m.frequency} onChange={e => updateMedicine(i, 'frequency', e.target.value)} />
                <input placeholder="Duration" value={m.duration} onChange={e => updateMedicine(i, 'duration', e.target.value)} />
              </div>
            ))}
            <button type="button" className="btn-secondary" onClick={addMedicine} style={{ marginTop: '0.5rem' }}>+ Add Medicine</button>
          </div>
          <div style={{ marginTop: '1rem' }}>
            <label>Instructions</label>
            <textarea value={form.instructions} onChange={e => setForm({...form, instructions: e.target.value})} rows={2} style={{ width: '100%' }} />
          </div>
          <div style={{ marginTop: '1rem' }}>
            <label>Diagnosis</label>
            <input value={form.diagnosis} onChange={e => setForm({...form, diagnosis: e.target.value})} style={{ width: '100%' }} />
          </div>
          <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }}>Save Prescription</button>
        </form>
      )}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Date</th>
              <th>Medicines</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {prescriptions.map(p => (
              <tr key={p._id}>
                <td>{p.patientId?.name}</td>
                <td>{new Date(p.createdAt).toLocaleDateString()}</td>
                <td>{p.medicines?.length} medicine(s)</td>
                <td>
                  {!p.aiExplanation && <button className="btn-secondary" style={{ fontSize: '0.8rem', marginRight: '0.25rem' }} onClick={() => generateAIExplanation(p)}>AI Explain</button>}
                  <button className="btn-primary" style={{ fontSize: '0.8rem' }} onClick={() => downloadPdf(p._id)}>PDF</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
