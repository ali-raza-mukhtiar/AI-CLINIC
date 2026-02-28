import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';

export default function DoctorPatients() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const params = search ? { search } : {};
    api.get('/patients', { params }).then(res => setPatients(res.data)).finally(() => setLoading(false));
  }, [search]);

  const navigate = useNavigate();

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Patients</h1>
      <input placeholder="Search by name, contact, email..." value={search} onChange={e => setSearch(e.target.value)} style={{ marginBottom: '1rem', width: '100%', maxWidth: 400 }} />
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
                  <button className="btn-primary" style={{ fontSize: '0.8rem' }} onClick={() => navigate(`/doctor/patients/${p._id}`)}>View History</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
