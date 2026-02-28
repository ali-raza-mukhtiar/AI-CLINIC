import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';

export default function PatientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [riskFlags, setRiskFlags] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/patients/${id}`).then(res => setPatient(res.data)).catch(() => setPatient(null)),
      api.get(`/ai/risk-flags/${id}`).then(res => setRiskFlags(res.data)).catch(() => setRiskFlags(null))
    ]).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="loading">Loading...</div>;
  if (!patient) return <div className="card"><p>Patient not found.</p></div>;

  const downloadPdf = async (prescriptionId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/prescriptions/${prescriptionId}/pdf`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prescription-${prescriptionId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Download failed');
    }
  };

  return (
    <div>
      <button className="btn-secondary" onClick={() => navigate('/doctor/patients')} style={{ marginBottom: '1rem' }}>← Back</button>
      {riskFlags?.flags?.length > 0 && (
        <div className="card" style={{ marginBottom: '1.5rem', background: '#fef3c7', border: '1px solid #d97706' }}>
          <h3>⚠️ Risk Flags</h3>
          {riskFlags.flags.map((f, i) => (
            <p key={i}><strong>{f.type}:</strong> {f.message}</p>
          ))}
        </div>
      )}

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2>{patient.name}</h2>
        <p>Age: {patient.age} | Gender: {patient.gender} | Contact: {patient.contact}</p>
        {patient.allergies && <p><strong>Allergies:</strong> {patient.allergies}</p>}
      </div>
      <div className="card">
        <h3>Medical History Timeline</h3>
        <div className="timeline">
          {patient.timeline?.map((item, i) => (
            <div key={i} className="timeline-item">
              <div className="timeline-date">{new Date(item.date).toLocaleDateString()}</div>
              <div className="timeline-content">
                {item.type === 'appointment' && (
                  <p><strong>Appointment</strong> with Dr. {item.data.doctorId?.name} - {item.data.status}</p>
                )}
                {item.type === 'prescription' && (
                  <p>
                    <strong>Prescription</strong> - {item.data.medicines?.length} medicine(s)
                    <button className="btn-primary" style={{ marginLeft: '1rem', fontSize: '0.8rem' }} onClick={() => downloadPdf(item.data._id)}>Download PDF</button>
                  </p>
                )}
                {item.data.diagnosis && <small>Diagnosis: {item.data.diagnosis}</small>}
              </div>
            </div>
          ))}
        </div>
        {(!patient.timeline || !patient.timeline.length) && <p>No history yet</p>}
      </div>
    </div>
  );
}
