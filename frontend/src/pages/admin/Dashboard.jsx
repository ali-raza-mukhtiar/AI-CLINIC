import { useState, useEffect } from 'react';
import api from '../../utils/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [predictive, setPredictive] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/admin').then(res => setData(res.data)).catch(() => setData({ totalPatients: 0, totalDoctors: 0, monthlyAppointments: 0, revenue: 0, monthlyTrend: [], topDiagnoses: [] })),
      api.get('/analytics/predictive').then(res => setPredictive(res.data)).catch(() => setPredictive(null))
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading...</div>;
  if (!data) return null;

  const stats = [
    { label: 'Total Patients', value: data.totalPatients },
    { label: 'Doctors', value: data.totalDoctors },
    { label: 'Monthly Appointments', value: data.monthlyAppointments },
    { label: 'Revenue (Simulated)', value: `₹${data.revenue?.toLocaleString() || 0}` }
  ];

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Admin Dashboard</h1>
      
      <div className="stats-grid">
        {stats.map(s => (
          <div key={s.label} className="card stat-card">
            <h3>{s.label}</h3>
            <p className="stat-value">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="dashboard-grid" style={{ marginTop: '2rem' }}>
        <div className="card">
          <h3>Monthly Appointments Trend</h3>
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

        <div className="card">
          <h3>Top Diagnoses</h3>
          <ul className="diagnosis-list">
            {data.topDiagnoses?.length ? data.topDiagnoses.map((d, i) => (
              <li key={i}>{d._id}: <strong>{d.count}</strong></li>
            )) : <li>No data yet</li>}
          </ul>
        </div>
      </div>

      {predictive && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h3>📊 Predictive Analytics</h3>
          <div className="stats-grid" style={{ marginTop: '1rem' }}>
            <div className="stat-card">
              <h4>Most Common Disease (This Month)</h4>
              <p className="stat-value">{predictive.mostCommonDiseaseThisMonth}</p>
            </div>
            <div className="stat-card">
              <h4>Patient Load Forecast</h4>
              <p className="stat-value">~{predictive.patientLoadForecast} appointments</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
