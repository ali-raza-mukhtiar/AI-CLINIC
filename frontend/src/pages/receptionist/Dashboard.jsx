import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function ReceptionistDashboard() {
  const [stats, setStats] = useState({ patients: 0, todayAppointments: 0 });
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    Promise.all([
      api.get('/patients').then(res => setStats(s => ({ ...s, patients: res.data.length }))),
      api.get('/appointments', { params: { date: today } }).then(res => {
        setAppointments(res.data);
        setStats(s => ({ ...s, todayAppointments: res.data.length }));
      })
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Receptionist Dashboard</h1>
      <div className="stats-grid">
        <div className="card stat-card">
          <h3>Total Patients</h3>
          <p className="stat-value">{stats.patients}</p>
        </div>
        <div className="card stat-card">
          <h3>Today's Appointments</h3>
          <p className="stat-value">{stats.todayAppointments}</p>
        </div>
      </div>
      <div className="card" style={{ marginTop: '2rem' }}>
        <h3>Today's Schedule</h3>
        <div className="appointment-list">
          {appointments.map(apt => (
            <div key={apt._id} className="appointment-item">
              <strong>{apt.patientId?.name}</strong> - Dr. {apt.doctorId?.name} at {apt.timeSlot} - {apt.status}
            </div>
          ))}
          {!appointments.length && <p>No appointments today</p>}
        </div>
      </div>
    </div>
  );
}
