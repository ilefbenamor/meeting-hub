import React, { useEffect, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import StatsGrid from '../components/dashboard/StatsGrid';
import MeetingCard from '../components/dashboard/MeetingCard';
import CreateMeetingModal from '../components/dashboard/CreateMeetingModal';
import api from '../services/api';
import '../styles/dashboard.css';

export default function DashboardPage({ onJoinMeeting, onViewDetails }) {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchMeetings = async () => {
    try {
      const res = await api.get('meetings/');
      setMeetings(res.data);
    } catch (err) {
      console.error("Erreur de récupération des réunions :", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, []);

  const handleMeetingCreated = (newMeeting) => {
    setMeetings([newMeeting, ...meetings]);
  };

  return (
    <div className="dashboard-layout">
      <Navbar />

      <main className="dashboard-content">
        {/* En-tête avec Bouton d'action principal */}
        <div className="dashboard-header-row">
          <div>
            <h1 className="dashboard-heading">Espace Réunions</h1>
            <p className="dashboard-subheading">Orchestrez vos réunions, suivez les transcriptions et préparez les analyses d'agents.</p>
          </div>
          <button className="btn-create" onClick={() => setIsModalOpen(true)}>
            <span style={{ fontSize: '1.2rem' }}>+</span> Nouvelle Réunion
          </button>
        </div>

        {/* 1. Grille d'indicateurs en direct */}
        <StatsGrid meetings={meetings} />

        {/* 2. Liste des réunions */}
        <div className="meetings-section">
          <div className="section-title-row">
            <h3>Toutes vos réunions ({meetings.length})</h3>
          </div>

          {loading ? (
            <div className="empty-state">Chargement de vos réunions...</div>
          ) : meetings.length === 0 ? (
            <div className="empty-state-card">
              <span className="empty-icon">📁</span>
              <h4>Aucune réunion enregistrée</h4>
              <p>Créez votre première réunion pour inviter vos collaborateurs et démarrer la transcription.</p>
              <button className="btn-create" onClick={() => setIsModalOpen(true)}>
                + Planifier une première séance
              </button>
            </div>
          ) : (
            <div className="meetings-grid">
              {meetings.map((m) => (
                <MeetingCard 
                  key={m.id} 
                  meeting={m} 
                  onJoin={onJoinMeeting} 
                  onRefresh={fetchMeetings} 
                  onViewDetails={onViewDetails} // <--- AJOUTE CETTE LIGNE
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modale popup */}
      <CreateMeetingModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onCreated={handleMeetingCreated} 
      />
    </div>
  );
}