import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import api from './services/api';
import Navbar from './components/layout/Navbar';
import AuthPage from './pages/AuthPage';
import OverviewPage from './pages/OverViewPage';
import MeetingsPage from './pages/MeetingsPage';
import MeetingDetailPage from './pages/MeetingDetailPage';
import MeetingRoomPage from './pages/MeetingRoomPage';
import './styles/dashboard.css';

export default function App() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'meetings', 'rag'
  const [meetings, setMeetings] = useState([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState(null);
  const [roomMeetingId, setRoomMeetingId] = useState(null);

  const fetchMeetings = async () => {
    try {
      const res = await api.get('meetings/');
      setMeetings(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchMeetings();
    }
  }, [user]);

  // Détection du lien reçu par email
  useEffect(() => {
    const match = window.location.pathname.match(/\/meeting\/([a-zA-Z0-9-]+)/);
    if (match) setRoomMeetingId(match[1]);
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', color: '#94a3b8' }}>
        Chargement...
      </div>
    );
  }

  if (!user) return <AuthPage />;

  // 1. Visioconférence plein écran
  if (roomMeetingId) {
    return (
      <MeetingRoomPage
        meetingId={roomMeetingId}
        onBack={() => {
          window.history.pushState({}, '', '/');
          setRoomMeetingId(null);
        }}
      />
    );
  }

  // 2. Détail d'une réunion spécifique
  if (selectedMeetingId) {
    return (
      <MeetingDetailPage
        meetingId={selectedMeetingId}
        onBack={() => {
          setSelectedMeetingId(null);
          fetchMeetings();
        }}
        onJoinMeeting={(id) => setRoomMeetingId(id)}
      />
    );
  }

  // 3. Navigation par onglets dans le Dashboard
  return (
    <div className="dashboard-layout">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />

      {activeTab === 'overview' && (
        <OverviewPage 
          meetings={meetings} 
          onGoToMeetings={() => setActiveTab('meetings')} 
          onOpenMeeting={(id) => setSelectedMeetingId(id)}
        />
      )}

      {activeTab === 'meetings' && (
        <MeetingsPage 
          meetings={meetings} 
          onOpenMeeting={(id) => setSelectedMeetingId(id)} 
          onRefresh={fetchMeetings} 
        />
      )}

      {activeTab === 'rag' && (
        <main className="dashboard-content">
          <div className="workspace-hero">
            <h2>💬 Chatbot RAG Multi-Réunions</h2>
            <p style={{ color: '#94a3b8', marginTop: 10 }}>
              C'est ici que vivra l'agent de recherche pour poser des questions sur toutes vos réunions.
            </p>
          </div>
        </main>
      )}
    </div>
  );
}