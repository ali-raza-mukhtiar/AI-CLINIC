import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function PatientProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/patients/me').then(res => setProfile(res.data)).catch(() => setProfile(null)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading...</div>;
  if (!profile) return <div className="card"><p>Profile not found. Please contact reception to register.</p></div>;

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>My Profile</h1>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>{profile.name}</h3>
        <p>Age: {profile.age} | Gender: {profile.gender}</p>
        <p>Contact: {profile.contact}</p>
        {profile.email && <p>Email: {profile.email}</p>}
        {profile.bloodGroup && <p>Blood Group: {profile.bloodGroup}</p>}
        {profile.allergies && <p><strong>Allergies:</strong> {profile.allergies}</p>}
      </div>
      <div className="card">
        <h3>Medical History Timeline</h3>
        <div className="timeline">
          {profile.timeline?.slice(0, 10).map((item, i) => (
            <div key={i} className="timeline-item">
              <div className="timeline-date">{new Date(item.date).toLocaleDateString()}</div>
              <div className="timeline-content">
                {item.type === 'appointment' && (
                  <p><strong>Appointment</strong> with Dr. {item.data.doctorId?.name} - {item.data.status}</p>
                )}
                {item.type === 'prescription' && (
                  <p><strong>Prescription</strong> - {item.data.medicines?.length} medicine(s)</p>
                )}
              </div>
            </div>
          ))}
        </div>
        {(!profile.timeline || !profile.timeline.length) && <p>No history yet</p>}
      </div>
    </div>
  );
}
