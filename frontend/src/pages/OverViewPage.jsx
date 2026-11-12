import React from 'react';
import StatsGrid from '../components/dashboard/StatsGrid';

export default function OverviewPage({ meetings, onGoToMeetings, onOpenMeeting }) {
  const lastAnalyzed = meetings.find(m => m.status === 'analyzed');

  return (
    <main className="dashboard-content">
      <div className="overview-hero">
        <div>
          <h1 className="dashboard-heading">Bonjour, {meetings[0]?.organizer_email?.split('@')[0] || "Collaborateur"} 👋</h1>
          <p className="dashboard-subheading">Voici l'état global de vos séances de travail et du suivi de vos agents IA.</p>
        </div>
        <button className="btn-create" onClick={onGoToMeetings}>
          📁 Voir toutes mes réunions →
        </button>
      </div>

      {/* Uniquement la grille de statistiques */}
      <StatsGrid meetings={meetings} />

      {/* Dernière réunion analysée mise en avant si elle existe */}
      {lastAnalyzed && (
        <div className="recent-activity-card">
          <div className="recent-header">
            <div>
              <span className="recent-badge">⚡ Dernière réunion analysée</span>
              <h3>{lastAnalyzed.title}</h3>
              <p className="recent-desc">
                {lastAnalyzed.summary ? `${lastAnalyzed.summary.slice(0, 200)}...` : "Analyse disponible."}
              </p>
            </div>
            <button className="btn-open-recent" onClick={() => onOpenMeeting(lastAnalyzed.id)}>
              Consulter le compte-rendu →
            </button>
          </div>
        </div>
      )}
    </main>
  );
}