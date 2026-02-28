import { useState, useEffect } from 'react';
import api from '../../utils/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function DoctorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/doctor').then(res => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading...</div>;
  if (!data) return null;

  const stats = [
    { label: "Today's Appointments", value: data.dailyAppointments },
    { label: 'Monthly Appointments', value: data.monthlyAppointments },
    { label: 'Prescriptions This Month', value: data.monthlyPrescriptions },
    { label: 'Completed', value: data.completedThisMonth }
  ];

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Doctor Dashboard</h1>
      
      <div className="stats-grid">
        {stats.map(s => (
          <div key={s.label} className="card stat-card">
            <h3>{s.label}</h3>
            <p className="stat-value">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: '2rem' }}>
        <h3>Monthly Trend</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={data.monthlyTrend}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="appointments" fill="#0d9488" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
