import React from 'react';
import { useApp } from './context/AppContext';
import Navbar from './components/common/Navbar';
import EmergencyBanner from './components/common/EmergencyBanner';
import AuthLanding from './components/auth/AuthLanding';
import PatientDashboard from './components/patient/PatientDashboard';
import CardiologistDashboard from './components/cardiologist/CardiologistDashboard';
import AdminDashboard from './components/admin/AdminDashboard';

export default function App() {
  const { user, loadingAuth } = useApp();

  if (loadingAuth) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f2f7fb', color: '#0a6b94', fontWeight: 700 }}>
        Loading CARDIOGUARD AI...
      </div>
    );
  }

  return (
    <div className="app-shell">
      <EmergencyBanner />
      {!user ? (
        <AuthLanding />
      ) : (
        <>
          <Navbar />
          {user.role === 'patient' && <PatientDashboard />}
          {user.role === 'cardiologist' && <CardiologistDashboard />}
          {user.role === 'admin' && <AdminDashboard />}
        </>
      )}
    </div>
  );
}
