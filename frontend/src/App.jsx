import api from './services/api';
import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import MeetingRoomPage from './pages/MeetingRoomPage';
import MeetingDetailPage from './pages/MeetingDetailPage';

export default function App() {
  const { user, loading } = useAuth();
  const [activeMeetingId, setActiveMeetingId] = useState(null);
  const [viewingDetailId, setViewingDetailId] = useState(null);
  // Détecte si l'URL contient /meeting/<UUID> dès le chargement (depuis un e-mail)
  useEffect(() => {
    const path = window.location.pathname;
    const match = path.match(/\/meeting\/([a-zA-Z0-9-]+)/);
    if (match) {
      setActiveMeetingId(match[1]);
    }
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', color: '#94a3b8' }}>
        Chargement de l'espace de travail...
      </div>
    );
  }

  // 1. Si une réunion est ouverte (soit par clic sur le Dashboard, soit par lien d'e-mail)
  if (activeMeetingId) {
    return (
      <MeetingRoomPage
        meetingId={activeMeetingId}
        onBack={() => {
          window.history.pushState({}, '', '/');
          setActiveMeetingId(null);
        }}
      />
    );
  }

  // 2. Si l'utilisateur est connecté -> Dashboard complet avec stats et réunions
  if (user) {
    return(
       <DashboardPage 
        onJoinMeeting={(id) => setActiveMeetingId(id)}
        onViewDetails={(id) => setViewingDetailId(id)}
     />);
  }

  // 3. Sinon -> Page d'authentification
  return <AuthPage />;
}