import React from 'react';
import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import api from './services/api';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center' }}>
        <p style={{ color: '#94a3b8' }}>Chargement de l'espace de travail...</p>
      </div>
    );
  }

  // Si l'utilisateur est connecté -> Dashboard, sinon -> Page Auth
  return user ? <DashboardPage /> : <AuthPage />;
}