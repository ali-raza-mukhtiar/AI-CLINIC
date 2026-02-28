import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = {
  admin: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/admin/users', label: 'Users' },
    { to: '/receptionist/patients', label: 'Patients' },
    { to: '/receptionist/appointments', label: 'Appointments' }
  ],
  doctor: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/doctor/appointments', label: 'Appointments' },
    { to: '/doctor/patients', label: 'Patients' },
    { to: '/doctor/prescriptions', label: 'Prescriptions' },
    { to: '/doctor/ai-tools', label: 'AI Tools' }
  ],
  receptionist: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/receptionist/patients', label: 'Patients' },
    { to: '/receptionist/appointments', label: 'Appointments' }
  ],
  patient: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/patient/profile', label: 'Profile' },
    { to: '/patient/appointments', label: 'Appointments' },
    { to: '/patient/prescriptions', label: 'Prescriptions' }
  ]
};

export default function Layout() {
  const { user, logout } = useAuth();
  const items = navItems[user?.role] || [];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>🏥 AI Clinic</h1>
        </div>
        <nav className="sidebar-nav">
          {items.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-info">
            <strong>{user?.name}</strong>
            <span className="role-badge">{user?.role}</span>
          </div>
          <button onClick={logout} className="btn-secondary" style={{ marginTop: '0.5rem', width: '100%' }}>
            Logout
          </button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
