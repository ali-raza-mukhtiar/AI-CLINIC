import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function DoctorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    const params = filter ? { status: filter } : {};
    api.get('/appointments', { params }).then(res => setAppointments(res.data)).finally(() => setLoading(false));
  }, [filter]);

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/appointments/${id}`, { status });
      setAppointments(prev => prev.map(a => a._id === id ? { ...a, status } : a));
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>My Appointments</h1>
      <div style={{ marginBottom: '1rem' }}>
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      <div className="card">
        <div className="appointment-list">
          {appointments.map(apt => (
            <div key={apt._id} className="appointment-item">
              <div>
                <strong>{apt.patientId?.name}</strong> - {apt.patientId?.age}y, {apt.patientId?.gender}
                <br />
                <small>{new Date(apt.date).toLocaleDateString()} • {apt.timeSlot}</small>
              </div>
              <div>
                <span className={`status-badge status-${apt.status}`}>{apt.status}</span>
                {['pending', 'confirmed'].includes(apt.status) && (
                  <>
                    <button className="btn-primary" style={{ marginLeft: '0.5rem', fontSize: '0.8rem' }} onClick={() => updateStatus(apt._id, 'confirmed')}>Confirm</button>
                    <button className="btn-secondary" style={{ marginLeft: '0.25rem', fontSize: '0.8rem' }} onClick={() => updateStatus(apt._id, 'completed')}>Complete</button>
                    <button className="btn-danger" style={{ marginLeft: '0.25rem', fontSize: '0.8rem' }} onClick={() => updateStatus(apt._id, 'cancelled')}>Cancel</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        {!appointments.length && <p>No appointments</p>}
      </div>
    </div>
  );
}
