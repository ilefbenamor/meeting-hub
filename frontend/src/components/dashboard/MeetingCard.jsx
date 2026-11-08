import React, { useState } from 'react';
import api from '../../services/api';

export default function MeetingCard({ meeting, onJoin, onRefresh, onViewDetails }) {
  const [processing, setProcessing] = useState(false);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'transcribed':
        return <span className="status-badge success">● Transcrit</span>;
      case 'transcribing':
        return <span className="status-badge warning pulse">⏳ Whisper en cours...</span>;
      case 'analyzed':
        return <span className="status-badge purple">⚡ Analysé</span>;
      default:
        return <span className="status-badge neutral">● Audio en attente</span>;
    }
  };

  const handleLaunchProcess = async () => {
    setProcessing(true);
    try {
      await api.post(`meetings/${meeting.id}/process/`);
      onRefresh();
    } catch (err) {
      alert("Erreur lors de la transcription : " + (err.response?.data?.error || err.message));
    } finally {
      setProcessing(false);
    }
  };

  const dateFormatted = meeting.scheduled_at 
    ? new Date(meeting.scheduled_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    : "Non planifiée";

  return (
    <div className="meeting-card">
      <div className="meeting-card-header">
        <div>
          <h4 className="meeting-title">{meeting.title}</h4>
          <span className="meeting-date">📅 {dateFormatted}</span>
        </div>
        {getStatusBadge(meeting.status)}
      </div>

      <div className="meeting-card-body">
        <div className="meeting-info-row">
          <span>Participants ({meeting.guest_emails?.length || 0}) :</span>
          <span className="meeting-guests">
            {meeting.guest_emails?.length > 0 ? meeting.guest_emails.join(', ') : "Aucun invité"}
          </span>
        </div>
        {meeting.audio_file && (
          <div className="audio-attached">
            <span>🎵 Audio enregistré</span>
          </div>
        )}
      </div>

      <div className="meeting-card-actions">
        <button className="btn-action-primary" onClick={() => onJoin(meeting.id)}>
          🎥 Visio
        </button>

        <button 
          className="btn-action-primary" 
          style={{ background: 'rgba(6, 182, 212, 0.15)', borderColor: '#06b6d4', color: '#67e8f9' }}
          onClick={() => onViewDetails(meeting.id)}
        >
          📊 Analyse IA
        </button>

        {meeting.status === 'uploaded' && (
          <button 
            className="btn-action-secondary" 
            onClick={handleLaunchProcess}
            disabled={processing}
          >
            {processing ? "..." : "⚡ Whisper"}
          </button>
        )}

        {meeting.status === 'transcribed' && (
          <span className="ready-indicator">✓ Prêt pour l'IA</span>
        )}
      </div>
    </div>
  );
}