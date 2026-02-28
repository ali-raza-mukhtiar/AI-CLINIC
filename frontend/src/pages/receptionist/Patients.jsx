import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function ReceptionistPatients() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [limitCheck, setLimitCheck] = useState(null);
  const [form, setForm] = useState({ name: '', age: '', gender: 'male', contact: '', email: '', address: '', bloodGroup: '', allergies: '' });
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    const params = search ? { search } : {};
    api.get('/patients', { params }).then(res => setPatients(res.data)).finally(() => setLoading(false));
  }, [search]);

  useEffect(() => {
    api.get('/subscriptions/check-limit').then(res => setLimitCheck(res.data));
  }, [patients.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (limitCheck && !limitCheck.canAdd && !editingId) {
      alert('Patient limit reached. Upgrade to Pro plan.');
      return;
    }
    try {
      if (editingId) {
        await api.put(`/patients/${editingId}`, form);
        setEditingId(null);
      } else {
        await api.post('/patients', form);
      }
      setForm({ name: '', age: '', gender: 'male', contact: '', email: '', address: '', bloodGroup: '', allergies: '' });
      setShowForm(false);
      const params = search ? { search } : {};
      api.get('/patients', { params }).then(res => setPatients(res.data));
      api.get('/subscriptions/check-limit').then(res => setLimitCheck(res.data));
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  const startEdit = (p) => {
    setEditingId(p._id);
    setForm({ name: p.name, age: p.age, gender: p.gender, contact: p.contact, email: p.email || '', address: p.address || '', bloodGroup: p.bloodGroup || '', allergies: p.allergies || '' });
    setShowForm(true);
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>Patients</h1>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)} disabled={limitCheck && !limitCheck.canAdd}>
          {showForm ? 'Cancel' : 'Add Patient'}
        </button>
      </div>
      {limitCheck && !limitCheck.canAdd && (
        <div className="card" style={{ marginBottom: '1rem', background: '#fef3c7' }}>
          Patient limit reached ({limitCheck.patientCount}/{limitCheck.limit}). Upgrade to Pro for unlimited.
        </div>
      )}
      <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} style={{ marginBottom: '1rem', width: '100%', maxWidth: 400 }} />

      {showForm && (
        <form onSubmit={handleSubmit} className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>{editingId ? 'Edit Patient' : 'Register Patient'}</h3>
          <div className="form-grid">
            <input placeholder="Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
            <input type="number" placeholder="Age" value={form.age} onChange={e => setForm({...form, age: e.target.value})} required />
            <select value={form.gender} onChange={e => setForm({...form, gender: e.target.value})}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
            <input placeholder="Contact" value={form.contact} onChange={e => setForm({...form, contact: e.target.value})} required />
            <input type="email" placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
            <input placeholder="Address" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
            <input placeholder="Blood Group" value={form.bloodGroup} onChange={e => setForm({...form, bloodGroup: e.target.value})} />
            <input placeholder="Allergies" value={form.allergies} onChange={e => setForm({...form, allergies: e.target.value})} />
          </div>
          <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }}>{editingId ? 'Update' : 'Register'}</button>
        </form>
      )}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Age</th>
              <th>Gender</th>
              <th>Contact</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {patients.map(p => (
              <tr key={p._id}>
                <td>{p.name}</td>
                <td>{p.age}</td>
                <td>{p.gender}</td>
                <td>{p.contact}</td>
                <td>
                  <button className="btn-secondary" style={{ fontSize: '0.8rem' }} onClick={() => startEdit(p)}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
