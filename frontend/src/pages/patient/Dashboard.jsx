import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function PatientDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [prescriptionCount, setPrescriptionCount] = useState(0);

  useEffect(() => {
    Promise.all([
      api.get('/appointments').then(res => setAppointments(res.data)).catch(() => setAppointments([])),
      api.get('/prescriptions').then(res => setPrescriptionCount(res.data?.length || 0)).catch(() => setPrescriptionCount(0))
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading...</div>;

  const upcoming = appointments.filter(a => ['pending', 'confirmed'].includes(a.status));

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>My Dashboard</h1>
      <div className="stats-grid">
        <div className="card stat-card">
          <h3>Upcoming Appointments</h3>
          <p className="stat-value">{upcoming.length}</p>
        </div>
        <div className="card stat-card">
          <h3>Total Prescriptions</h3>
          <p className="stat-value">{prescriptionCount}</p>
        </div>
      </div>
      <div className="card" style={{ marginTop: '2rem' }}>
        <h3>Upcoming Appointments</h3>
        <div className="appointment-list">
          {upcoming.slice(0, 5).map(apt => (
            <div key={apt._id} className="appointment-item">
              <strong>Dr. {apt.doctorId?.name}</strong> - {new Date(apt.date).toLocaleDateString()} at {apt.timeSlot} - {apt.status}
            </div>
          ))}
          {!upcoming.length && <p>No upcoming appointments</p>}
        </div>
      </div>
    </div>
  );
}
