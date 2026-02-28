import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function PatientPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/prescriptions').then(res => setPrescriptions(res.data)).finally(() => setLoading(false));
  }, []);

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
      <h1 style={{ marginBottom: '1.5rem' }}>My Prescriptions</h1>
      <div className="card">
        {prescriptions.map(p => (
          <div key={p._id} className="prescription-card" style={{ marginBottom: '1rem', padding: '1rem', border: '1px solid #e5e7eb', borderRadius: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
              <div>
                <strong>Dr. {p.doctorId?.name}</strong> - {new Date(p.createdAt).toLocaleDateString()}
                {p.diagnosis && <p style={{ marginTop: '0.5rem' }}>Diagnosis: {p.diagnosis}</p>}
                <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem' }}>
                  {p.medicines?.map((m, i) => (
                    <li key={i}>{m.name} - {m.dosage} {m.frequency && `(${m.frequency})`}</li>
                  ))}
                </ul>
                {p.aiExplanation && (
                  <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#f0fdfa', borderRadius: 8, fontSize: '0.9rem' }}>
                    <strong>AI Explanation:</strong><br />
                    {p.aiExplanation}
                  </div>
                )}
              </div>
              <button className="btn-primary" onClick={() => downloadPdf(p._id)}>Download PDF</button>
            </div>
          </div>
        ))}
        {!prescriptions.length && <p>No prescriptions yet</p>}
      </div>
    </div>
  );
}
