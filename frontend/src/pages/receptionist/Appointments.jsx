import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function ReceptionistAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);
  const [form, setForm] = useState({ patientId: '', doctorId: '', date: '', timeSlot: '09:00', notes: '' });

  const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'];

  useEffect(() => {
    const params = dateFilter ? { date: dateFilter } : {};
    api.get('/appointments', { params }).then(res => setAppointments(res.data)).finally(() => setLoading(false));
  }, [dateFilter]);

  useEffect(() => {
    api.get('/patients').then(res => setPatients(res.data));
    api.get('/users/doctors').then(res => setDoctors(res.data));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const date = new Date(form.date);
      date.setHours(parseInt(form.timeSlot.split(':')[0]), parseInt(form.timeSlot.split(':')[1]), 0, 0);
      await api.post('/appointments', {
        patientId: form.patientId,
        doctorId: form.doctorId,
        date: date.toISOString(),
        timeSlot: form.timeSlot,
        notes: form.notes
      });
      setForm({ patientId: '', doctorId: '', date: '', timeSlot: '09:00', notes: '' });
      setShowForm(false);
      api.get('/appointments', { params: { date: dateFilter } }).then(res => setAppointments(res.data));
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>Appointments</h1>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'Book Appointment'}</button>
      </div>
      <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} style={{ marginBottom: '1rem' }} />

      {showForm && (
        <form onSubmit={handleCreate} className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>Book Appointment</h3>
          <div className="form-grid">
            <div>
              <label>Patient</label>
              <select value={form.patientId} onChange={e => setForm({...form, patientId: e.target.value})} required>
                <option value="">Select</option>
                {patients.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label>Doctor</label>
              <select value={form.doctorId} onChange={e => setForm({...form, doctorId: e.target.value})} required>
                <option value="">Select</option>
                {doctors.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label>Date</label>
              <input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} required />
            </div>
            <div>
              <label>Time</label>
              <select value={form.timeSlot} onChange={e => setForm({...form, timeSlot: e.target.value})}>
                {timeSlots.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div style={{ marginTop: '0.5rem' }}>
            <label>Notes</label>
            <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={2} style={{ width: '100%' }} />
          </div>
          <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }}>Book</button>
        </form>
      )}

      <div className="card">
        <div className="appointment-list">
          {appointments.map(apt => (
            <div key={apt._id} className="appointment-item">
              <div>
                <strong>{apt.patientId?.name}</strong> - Dr. {apt.doctorId?.name} - {apt.timeSlot}
                <br />
                <small>{apt.status}</small>
              </div>
              <div>
                {['pending', 'confirmed'].includes(apt.status) && (
                  <>
                    <button className="btn-primary" style={{ fontSize: '0.8rem' }} onClick={() => updateStatus(apt._id, 'confirmed')}>Confirm</button>
                    <button className="btn-danger" style={{ marginLeft: '0.25rem', fontSize: '0.8rem' }} onClick={() => updateStatus(apt._id, 'cancelled')}>Cancel</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        {!appointments.length && <p>No appointments for this date</p>}
      </div>
    </div>
  );
}
