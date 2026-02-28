import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'doctor', specialization: '' });
  const [showForm, setShowForm] = useState(false);

  const load = () => {
    setLoading(true);
    api.get('/users')
      .then(res => setUsers(res.data || []))
      .catch(err => {
        console.error(err);
        alert(err.response?.data?.message || 'Failed to load users');
        setUsers([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => load(), []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users', form);
      setForm({ name: '', email: '', password: '', role: 'doctor', specialization: '' });
      setShowForm(false);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  const updatePlan = async (userId, plan) => {
    try {
      await api.put(`/subscriptions/${userId}`, { subscriptionPlan: plan });
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  const deleteUser = async (id) => {
    if (!confirm('Delete this user?')) return;
    try {
      await api.delete(`/users/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>Manage Users</h1>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Add User'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>Add Doctor / Receptionist</h3>
          <div className="form-grid">
            <input placeholder="Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
            <input type="email" placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
            <input type="password" placeholder="Password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required minLength={6} />
            <select value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
              <option value="doctor">Doctor</option>
              <option value="receptionist">Receptionist</option>
            </select>
            {form.role === 'doctor' && (
              <input placeholder="Specialization" value={form.specialization} onChange={e => setForm({...form, specialization: e.target.value})} />
            )}
          </div>
          <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }}>Create</button>
        </form>
      )}

      <div className="card">
        {loading && <div className="loading">Loading users...</div>}
        {!loading && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Plan</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u._id || u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>
                  <select 
                    value={u.subscriptionPlan || 'free'} 
                    onChange={e => updatePlan(u._id || u.id, e.target.value)}
                    style={{ padding: '0.25rem' }}
                  >
                    <option value="free">Free</option>
                    <option value="pro">Pro</option>
                  </select>
                </td>
                <td>
                  <button className="btn-danger" style={{ fontSize: '0.8rem', padding: '0.25rem 0.5rem' }} onClick={() => deleteUser(u._id || u.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </div>
    </div>
  );
}
