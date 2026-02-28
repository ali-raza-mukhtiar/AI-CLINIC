import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import Layout from './components/Layout';

import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';

import DoctorDashboard from './pages/doctor/Dashboard';
import DoctorAppointments from './pages/doctor/Appointments';
import DoctorPatients from './pages/doctor/Patients';
import DoctorPatientDetail from './pages/doctor/PatientDetail.jsx';
import DoctorPrescriptions from './pages/doctor/Prescriptions';
import DoctorAITools from './pages/doctor/AITools';

import ReceptionistDashboard from './pages/receptionist/Dashboard';
import ReceptionistPatients from './pages/receptionist/Patients';
import ReceptionistAppointments from './pages/receptionist/Appointments';

import PatientDashboard from './pages/patient/Dashboard';
import PatientProfile from './pages/patient/Profile';
import PatientAppointments from './pages/patient/Appointments';
import PatientPrescriptions from './pages/patient/Prescriptions';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      
      <Route path="/" element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={
          <ProtectedRoute roles={['admin', 'doctor', 'receptionist', 'patient']}>
            <DashboardRouter />
          </ProtectedRoute>
        } />
        
        {/* Admin */}
        <Route path="admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>} />
        
        {/* Doctor */}
        <Route path="doctor/appointments" element={<ProtectedRoute roles={['doctor']}><DoctorAppointments /></ProtectedRoute>} />
        <Route path="doctor/patients" element={<ProtectedRoute roles={['doctor']}><DoctorPatients /></ProtectedRoute>} />
        <Route path="doctor/patients/:id" element={<ProtectedRoute roles={['doctor']}><DoctorPatientDetail /></ProtectedRoute>} />
        <Route path="doctor/prescriptions" element={<ProtectedRoute roles={['doctor']}><DoctorPrescriptions /></ProtectedRoute>} />
        <Route path="doctor/ai-tools" element={<ProtectedRoute roles={['doctor']}><DoctorAITools /></ProtectedRoute>} />
        
        {/* Receptionist */}
        <Route path="receptionist/patients" element={<ProtectedRoute roles={['admin', 'receptionist']}><ReceptionistPatients /></ProtectedRoute>} />
        <Route path="receptionist/appointments" element={<ProtectedRoute roles={['admin', 'receptionist', 'doctor']}><ReceptionistAppointments /></ProtectedRoute>} />
        
        {/* Patient */}
        <Route path="patient/profile" element={<ProtectedRoute roles={['patient']}><PatientProfile /></ProtectedRoute>} />
        <Route path="patient/appointments" element={<ProtectedRoute roles={['patient']}><PatientAppointments /></ProtectedRoute>} />
        <Route path="patient/prescriptions" element={<ProtectedRoute roles={['patient']}><PatientPrescriptions /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function DashboardRouter() {
  const { user } = useAuth();
  if (user?.role === 'admin') return <AdminDashboard />;
  if (user?.role === 'doctor') return <DoctorDashboard />;
  if (user?.role === 'receptionist') return <ReceptionistDashboard />;
  if (user?.role === 'patient') return <PatientDashboard />;
  return null;
}

export default App;
