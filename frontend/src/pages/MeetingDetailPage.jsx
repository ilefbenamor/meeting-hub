import React, { useEffect, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import api from '../services/api';
import '../styles/meeting-detail.css';

export default function MeetingDetailPage({ meetingId, onBack, onJoinMeeting }) {
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState('analysis'); // 'analysis' ou 'transcript'

  const fetchMeetingDetails = async () => {
    try {
      const res = await api.get(`meetings/${meetingId}/`);
      setMeeting(res.data);
    } catch (err) {
      console.error("Erreur chargement réunion :", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (meetingId) {
      fetchMeetingDetails();
    }
  }, [meetingId]);

  // Lancer ou relancer l'analyse Whisper + Agent Analyste
  const handleRunPipeline = async () => {
    setProcessing(true);
    try {
      const res = await api.post(`meetings/${meetingId}/process/`);
      setMeeting(res.data.meeting);
    } catch (err) {
      alert("Erreur : " + (err.response?.data?.error || err.message));
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="detail-layout">
        <Navbar />
        <div className="detail-loading">Chargement de l'analyse IA...</div>
      </div>
    );
  }

  const audioUrl = meeting?.audio_file 
    ? (meeting.audio_file.startsWith('http') ? meeting.audio_file : `http://127.0.0.1:8000${meeting.audio_file}`)
    : null;

  return (
    <div className="detail-layout">
      <Navbar />

      <main className="detail-container">
        {/* En-tête de navigation */}
        <div className="detail-nav-bar">
          <button className="btn-back" onClick={onBack}>
            ← Retour au tableau de bord
          </button>

          <div className="detail-nav-actions">
            <button className="btn-visio" onClick={() => onJoinMeeting(meeting.id)}>
              🎥 Rejoindre la visio
            </button>
            <button 
              className="btn-reanalyze" 
              onClick={handleRunPipeline}
              disabled={processing}
            >
              {processing ? "Traitement IA en cours..." : "⚡ Relancer l'Agent IA"}
            </button>
          </div>
        </div>

        {/* Bannière de la Réunion */}
        <div className="detail-header-card">
          <div className="detail-title-group">
            <div className="status-pill-group">
              <span className={`status-pill ${meeting.status}`}>
                ● {meeting.status_display || meeting.status}
              </span>
              <span className="agent-badge">🤖 AnalystAgent v1.0</span>
            </div>
            <h1 className="detail-title">{meeting.title}</h1>
            <p className="detail-metadata">
              📅 {meeting.scheduled_at ? new Date(meeting.scheduled_at).toLocaleString('fr-FR') : "Date non définie"}
              {" · "}Organisée par <span className="highlight-text">{meeting.organizer_email}</span>
            </p>
          </div>

          {/* Lecteur audio physique si disponible */}
          {audioUrl && (
            <div className="detail-audio-player">
              <span className="audio-label">🎵 Enregistrement audio de la séance :</span>
              <audio controls src={audioUrl} className="custom-audio" />
            </div>
          )}
        </div>

        {/* Onglets : Analyse IA vs Transcription Brute */}
        <div className="tabs-container">
          <button 
            className={`tab-item ${activeTab === 'analysis' ? 'active' : ''}`}
            onClick={() => setActiveTab('analysis')}
          >
            📊 Synthèse de l'Agent Analyste
          </button>
          <button 
            className={`tab-item ${activeTab === 'transcript' ? 'active' : ''}`}
            onClick={() => setActiveTab('transcript')}
          >
            🎙️ Transcription Horodatée (Whisper)
          </button>
        </div>

        {/* ── CONTENU ONGLET 1 : ANALYSE IA ── */}
        {activeTab === 'analysis' && (
          <div className="analysis-grid">
            {/* 1. Résumé Exécutif */}
            <div className="analysis-card full-width">
              <div className="card-header">
                <h3>📝 Résumé Exécutif Global</h3>
                <span className="model-tag">Groq LLaMA 3.3 · Analyse factuelle</span>
              </div>
              <div className="summary-body">
                {meeting.summary ? (
                  <p>{meeting.summary}</p>
                ) : (
                  <div className="empty-analysis">
                    <p>Aucun résumé n'a encore été généré pour cette réunion.</p>
                    <button className="btn-trigger" onClick={handleRunPipeline} disabled={processing}>
                      {processing ? "Analyse..." : "Déclencher l'Agent Analyste"}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Décisions Validées */}
            <div className="analysis-card">
              <div className="card-header">
                <h3>⚖️ Décisions Formelles Prises</h3>
                <span className="count-pill">{meeting.decisions?.length || 0}</span>
              </div>
              <div className="card-list">
                {meeting.decisions && meeting.decisions.length > 0 ? (
                  meeting.decisions.map((dec, idx) => (
                    <div key={idx} className="decision-item">
                      <span className="decision-check">✓</span>
                      <span>{dec}</span>
                    </div>
                  ))
                ) : (
                  <p className="empty-subtext">Aucune décision formelle détectée.</p>
                )}
              </div>
            </div>

            {/* 3. Points Clés Débattus */}
            <div className="analysis-card">
              <div className="card-header">
                <h3>📌 Points Clés Abordés</h3>
                <span className="count-pill">{meeting.key_points?.length || 0}</span>
              </div>
              <div className="card-list">
                {meeting.key_points && meeting.key_points.length > 0 ? (
                  meeting.key_points.map((pt, idx) => (
                    <div key={idx} className="keypoint-item">
                      <span className="keypoint-bullet">●</span>
                      <span>{pt}</span>
                    </div>
                  ))
                ) : (
                  <p className="empty-subtext">Aucun point clé répertorié.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── CONTENU ONGLET 2 : TRANSCRIPTION WHISPER ── */}
        {activeTab === 'transcript' && (
          <div className="transcript-card">
            <div className="card-header">
              <h3>Segments Horodatés [HH:MM:SS]</h3>
              <span className="lang-tag">Langue : {meeting.transcript?.language?.toUpperCase() || "FR"}</span>
            </div>

            <div className="segments-timeline">
              {meeting.transcript?.segments && meeting.transcript.segments.length > 0 ? (
                meeting.transcript.segments.map((seg, idx) => (
                  <div key={idx} className="timeline-row">
                    <span className="timestamp-badge">[{seg.start}]</span>
                    <p className="segment-text">{seg.text}</p>
                  </div>
                ))
              ) : (
                <div className="empty-analysis">
                  <p>Aucune transcription disponible. Veuillez uploader un audio et lancer Whisper.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}