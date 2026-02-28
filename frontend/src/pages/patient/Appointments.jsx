import { useState, useEffect } from 'react';
import api from '../../utils/api';

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'];

export default function PatientAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [myPatientId, setMyPatientId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ doctorId: '', date: '', timeSlot: '09:00', notes: '' });

  useEffect(() => {
    api.get('/patients/me').then(res => setMyPatientId(res.data._id)).catch(() => {});
    api.get('/appointments').then(res => setAppointments(res.data)).catch(() => setAppointments([]));
    api.get('/users/doctors').then(res => setDoctors(res.data)).finally(() => setLoading(false));
  }, []);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!myPatientId) {
      alert('Profile not found. Please contact reception.');
      return;
    }
    try {
      const date = new Date(form.date);
      date.setHours(parseInt(form.timeSlot.split(':')[0]), parseInt(form.timeSlot.split(':')[1]), 0, 0);
      await api.post('/appointments', {
        patientId: myPatientId,
        doctorId: form.doctorId,
        date: date.toISOString(),
        timeSlot: form.timeSlot,
        notes: form.notes
      });
      setForm({ doctorId: '', date: '', timeSlot: '09:00', notes: '' });
      setShowForm(false);
      api.get('/appointments').then(res => setAppointments(res.data));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to book');
    }
  };

  const cancelAppointment = async (id) => {
    if (!confirm('Cancel this appointment?')) return;
    try {
      await api.put(`/appointments/${id}`, { status: 'cancelled' });
      setAppointments(prev => prev.map(a => a._id === id ? { ...a, status: 'cancelled' } : a));
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  const upcoming = appointments.filter(a => ['pending', 'confirmed'].includes(a.status));
  const past = appointments.filter(a => ['completed', 'cancelled'].includes(a.status));

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>My Appointments</h1>
        {myPatientId && (
          <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : 'Book Appointment'}
          </button>
        )}
      </div>

      {showForm && myPatientId && (
        <form onSubmit={handleBook} className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>Book New Appointment</h3>
          <div className="form-grid">
            <div>
              <label>Doctor</label>
              <select value={form.doctorId} onChange={e => setForm({...form, doctorId: e.target.value})} required>
                <option value="">Select Doctor</option>
                {doctors.map(d => <option key={d._id} value={d._id}>{d.name} {d.specialization ? `(${d.specialization})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label>Date</label>
              <input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} required min={new Date().toISOString().split('T')[0]} />
            </div>
            <div>
              <label>Time</label>
              <select value={form.timeSlot} onChange={e => setForm({...form, timeSlot: e.target.value})}>
                {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div style={{ marginTop: '0.5rem' }}>
            <label>Notes (optional)</label>
            <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={2} style={{ width: '100%' }} />
          </div>
          <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }}>Book</button>
        </form>
      )}

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>Upcoming</h3>
        <div className="appointment-list">
          {upcoming.map(apt => (
            <div key={apt._id} className="appointment-item">
              <div>
                <strong>Dr. {apt.doctorId?.name}</strong> - {new Date(apt.date).toLocaleDateString()} at {apt.timeSlot}
                <br /><span className={`status-badge status-${apt.status}`}>{apt.status}</span>
              </div>
              <button className="btn-danger" style={{ fontSize: '0.8rem' }} onClick={() => cancelAppointment(apt._id)}>Cancel</button>
            </div>
          ))}
          {!upcoming.length && <p>No upcoming appointments</p>}
        </div>
      </div>

      <div className="card">
        <h3>Past Appointments</h3>
        <div className="appointment-list">
          {past.map(apt => (
            <div key={apt._id} className="appointment-item">
              <strong>Dr. {apt.doctorId?.name}</strong> - {new Date(apt.date).toLocaleDateString()} at {apt.timeSlot} - {apt.status}
            </div>
          ))}
          {!past.length && <p>No past appointments</p>}
        </div>
      </div>
    </div>
  );
}
