import api from './services/api';
import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import MeetingRoomPage from './pages/MeetingRoomPage';

export default function App() {
  const { user, loading } = useAuth();
  const [meetingIdFromUrl, setMeetingIdFromUrl] = useState(null);

  // Détecte si l'URL dans le navigateur est du type /meeting/<UUID>
  useEffect(() => {
    const path = window.location.pathname;
    const match = path.match(/\/meeting\/([a-zA-Z0-9-]+)/);
    if (match) {
      setMeetingIdFromUrl(match[1]);
    }
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center' }}>
        <p style={{ color: '#94a3b8' }}>Chargement de l'espace de travail...</p>
      </div>
    );
  }

  // 1. Si on a cliqué sur un lien de réunion dans l'e-mail : on affiche directement la salle !
  if (meetingIdFromUrl) {
    return (
      <MeetingRoomPage 
        meetingId={meetingIdFromUrl} 
        onBack={() => {
          window.history.pushState({}, '', '/');
          setMeetingIdFromUrl(null);
        }} 
      />
    );
  }

  // 2. Sinon, navigation normale (Dashboard si connecté, sinon Auth)
  return user ? <DashboardPage /> : <AuthPage />;
}