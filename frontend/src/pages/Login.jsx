import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  { value: 'admin', label: 'Admin' },
  { value: 'patient', label: 'Patient' }
];

const DEMO_CREDENTIALS = {
  admin: { email: 'admin@clinic.com', password: 'admin123' },
  patient: { email: 'patient@clinic.com', password: 'patient123' }
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('patient');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleRoleChange = (e) => {
    const newRole = e.target.value;
    setRole(newRole);
    const creds = DEMO_CREDENTIALS[newRole];
    if (creds) {
      setEmail(creds.email);
      setPassword(creds.password);
    }
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password, role);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-split">
      {/* Left Panel - Branding */}
      <div className="login-left">
        <div className="login-brand">
          <h1>AI Clinic SaaS</h1>
          <p className="tagline">Smart diagnosis + appointments + prescriptions</p>
          <h2>Run your clinic like a modern startup.</h2>
          <p className="desc">
            Digitize patient records, manage appointments, add AI-assisted diagnosis — all in one place.
          </p>
        </div>
        <div className="login-features">
          <div className="feature-card">
            <strong>AI Support</strong>
            <span>Graceful fallback</span>
          </div>
          <div className="feature-card">
            <strong>Security</strong>
            <span>RBAC + JWT</span>
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="login-right">
        <div className="login-card">
          <h2>Login</h2>
          <p className="login-welcome">Welcome back. Please sign in.</p>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="doctor@clinic.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select value={role} onChange={handleRoleChange} required>
                {ROLES.map(r => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>

            {error && <p className="error-msg">{error}</p>}

            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <div className="login-links">
            <Link to="/register">Create account</Link>
          </div>

          <p className="login-footer">© 2026 AI Clinic - Designed for Hackathon</p>
        </div>
      </div>
    </div>
  );
}
