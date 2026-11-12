import React, { useState } from 'react';
import CreateMeetingModal from '../components/dashboard/CreateMeetingModal';

export default function MeetingsPage({ meetings, onOpenMeeting, onRefresh }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filter, setFilter] = useState('all');

  const filteredMeetings = meetings.filter(m => {
    if (filter === 'analyzed') return m.status === 'analyzed';
    if (filter === 'pending') return m.status !== 'analyzed';
    return true;
  });

  return (
    <main className="dashboard-content">
      <div className="dashboard-header-row">
        <div>
          <h1 className="dashboard-heading">Mes Réunions</h1>
          <p className="dashboard-subheading">Consultez l'historique et démarrez de nouvelles séances.</p>
        </div>
        <button className="btn-create" onClick={() => setIsModalOpen(true)}>
          + Planifier une Réunion
        </button>
      </div>

      {/* Filtres simples */}
      <div className="meetings-filter-tabs">
        <button className={`filter-btn ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
          Toutes ({meetings.length})
        </button>
        <button className={`filter-btn ${filter === 'analyzed' ? 'active' : ''}`} onClick={() => setFilter('analyzed')}>
          Analysées par l'IA ({meetings.filter(m => m.status === 'analyzed').length})
        </button>
        <button className={`filter-btn ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>
          En attente ({meetings.filter(m => m.status !== 'analyzed').length})
        </button>
      </div>

      {/* Liste des cartes épurées */}
      <div className="meetings-grid">
        {filteredMeetings.map((m) => (
          <div key={m.id} className="clean-meeting-card" onClick={() => onOpenMeeting(m.id)}>
            <div className="card-top">
              <span className={`status-pill ${m.status}`}>
                ● {m.status_display || m.status}
              </span>
              <span className="card-date">
                📅 {m.scheduled_at ? new Date(m.scheduled_at).toLocaleDateString('fr-FR') : "Date à venir"}
              </span>
            </div>

            <h3 className="clean-card-title">{m.title}</h3>
            
            <p className="clean-card-guests">
              👥 {m.guest_emails?.length || 0} invité(s) : {m.guest_emails?.join(', ') || 'Aucun'}
            </p>

            <div className="card-bottom">
              <span className="btn-open-link">
                Ouvrir la réunion & l'analyse →
              </span>
            </div>
          </div>
        ))}
      </div>

      <CreateMeetingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => {
          setIsModalOpen(false);
          onRefresh();
        }}
      />
    </main>
  );
}