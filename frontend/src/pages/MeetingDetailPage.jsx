import React, { useEffect, useState } from 'react';
import Navbar from '../components/layout/Navbar';
import api from '../services/api';
import '../styles/meeting-detail.css';

export default function MeetingDetailPage({ meetingId, onBack, onJoinMeeting }) {
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [validatingTaskId, setValidatingTaskId] = useState(null);
  const [activeTab, setActiveTab] = useState('tasks'); // 'tasks', 'analysis', 'transcript'
  const [copied, setCopied] = useState(false);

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

  // Validation humaine d'une tâche (PATCH /api/actions/<id>/)
  const handleValidateTask = async (taskId) => {
    setValidatingTaskId(taskId);
    try {
      await api.patch(`actions/${taskId}/`, { status: 'validated' });
      // Mise à jour locale immédiate de l'état
      setMeeting((prev) => ({
        ...prev,
        action_items: prev.action_items.map((t) =>
          t.id === taskId ? { ...t, status: 'validated' } : t
        ),
      }));
    } catch (err) {
      alert("Erreur lors de la validation : " + (err.response?.data?.error || err.message));
    } finally {
      setValidatingTaskId(null);
    }
  };

  // Re-lancer l'analyse complète (Whisper + Agents)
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
        <div className="detail-loading">Chargement des analyses et des tâches...</div>
      </div>
    );
  }

  const audioUrl = meeting?.audio_file 
    ? (meeting.audio_file.startsWith('http') ? meeting.audio_file : `http://127.0.0.1:8000${meeting.audio_file}`)
    : null;

  // Génération automatique du texte du brouillon d'e-mail de suivi
  const generateFollowUpEmailDraft = () => {
    if (!meeting) return "";
    const decisionsText = meeting.decisions?.length > 0 
      ? meeting.decisions.map(d => `  - ${d}`).join('\n') 
      : "  - Aucune décision formelle actée.";
    
    const tasksText = meeting.action_items?.length > 0
      ? meeting.action_items.map(t => `  - [${t.priority.toUpperCase()}] ${t.description} (Assigné à : ${t.assignee || 'Non assigné'})`).join('\n')
      : "  - Aucune tâche répertoriée.";

    const questionsText = meeting.questions?.filter(q => !q.is_answered).length > 0
      ? meeting.questions.filter(q => !q.is_answered).map(q => `  - ❓ ${q.text}`).join('\n')
      : "  - Toutes les questions ont trouvé réponse.";

    return `Objet : [Compte-rendu & Plan d'actions] ${meeting.title}

Bonjour à tous,

Voici la synthèse officielle de notre réunion, générée et validée via Meeting Copilot.

📌 DÉCISIONS PRISES :
${decisionsText}

✅ ACTIONS & TÂCHES DE SUIVI :
${tasksText}

⚠️ POINTS EN SUSPENS (QUESTIONS SANS RÉPONSE) :
${questionsText}

Cordialement,
L'équipe de séance`;
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(generateFollowUpEmailDraft());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="detail-layout">
      <Navbar />

      <main className="detail-container">
        {/* Navigation & Actions */}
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
              {processing ? "Traitement IA..." : "⚡ Relancer les Agents"}
            </button>
          </div>
        </div>

        {/* Bannière Réunion */}
        <div className="detail-header-card">
          <div className="detail-title-group">
            <div className="status-pill-group">
              <span className={`status-pill ${meeting.status}`}>
                ● {meeting.status_display || meeting.status}
              </span>
              <span className="agent-badge">🤖 Multi-Agents (Analyst & TaskAgent)</span>
            </div>
            <h1 className="detail-title">{meeting.title}</h1>
            <p className="detail-metadata">
              📅 {meeting.scheduled_at ? new Date(meeting.scheduled_at).toLocaleString('fr-FR') : "Date non définie"}
              {" · "}Organisée par <span className="highlight-text">{meeting.organizer_email}</span>
            </p>
          </div>

          {audioUrl && (
            <div className="detail-audio-player">
              <span className="audio-label">🎵 Enregistrement audio source :</span>
              <audio controls src={audioUrl} className="custom-audio" />
            </div>
          )}
        </div>

        {/* Barre des 3 Onglets */}
        <div className="tabs-container">
          <button 
            className={`tab-item ${activeTab === 'tasks' ? 'active' : ''}`}
            onClick={() => setActiveTab('tasks')}
          >
            ✅ Tâches & Actions ({meeting.action_items?.length || 0})
          </button>
          <button 
            className={`tab-item ${activeTab === 'analysis' ? 'active' : ''}`}
            onClick={() => setActiveTab('analysis')}
          >
            📊 Synthèse & Décisions
          </button>
          <button 
            className={`tab-item ${activeTab === 'transcript' ? 'active' : ''}`}
            onClick={() => setActiveTab('transcript')}
          >
            🎙️ Transcription Whisper
          </button>
        </div>

        {/* ── ONGLET 1 : TÂCHES & VALIDATION HUMAINE ── */}
        {activeTab === 'tasks' && (
          <div className="tasks-layout-grid">
            {/* Colonne Gauche : Les Tâches */}
            <div className="tasks-column">
              <div className="section-subtitle-row">
                <h3>Actions de suivi extraites par l'Agent Tâches</h3>
                <span className="human-loop-pill">👤 Contrôle Humain Requis</span>
              </div>

              {meeting.action_items && meeting.action_items.length > 0 ? (
                <div className="tasks-list">
                  {meeting.action_items.map((task) => (
                    <div key={task.id} className={`task-card priority-${task.priority}`}>
                      <div className="task-card-header">
                        <span className={`priority-tag ${task.priority}`}>
                          Priorité {task.priority.toUpperCase()}
                        </span>
                        <span className={`status-tag ${task.status}`}>
                          {task.status === 'draft' ? '⏳ Brouillon' : '✓ Validée'}
                        </span>
                      </div>

                      <p className="task-desc">{task.description}</p>

                      <div className="task-footer">
                        <div className="task-meta">
                          <span>👤 Responsable : <strong>{task.assignee || 'Non désigné'}</strong></span>
                          {task.due_date && <span>📅 Échéance : {task.due_date}</span>}
                        </div>

                        {task.status === 'draft' && (
                          <button 
                            className="btn-validate"
                            onClick={() => handleValidateTask(task.id)}
                            disabled={validatingTaskId === task.id}
                          >
                            {validatingTaskId === task.id ? "Validation..." : "✓ Valider la tâche"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-analysis">
                  <p>Aucune tâche extraite pour cette réunion.</p>
                </div>
              )}

              {/* Bloc des Questions sans réponse */}
              <div className="questions-section">
                <h3>❓ Questions soulevées en réunion</h3>
                <div className="questions-list">
                  {meeting.questions && meeting.questions.length > 0 ? (
                    meeting.questions.map((q) => (
                      <div key={q.id} className={`question-card ${q.is_answered ? 'answered' : 'unanswered'}`}>
                        <div className="question-header">
                          <span className={`question-status-badge ${q.is_answered ? 'answered' : 'unanswered'}`}>
                            {q.is_answered ? '✓ Résolue en séance' : '⚠️ En suspens (Sans réponse)'}
                          </span>
                        </div>
                        <p className="question-text">« {q.text} »</p>
                      </div>
                    ))
                  ) : (
                    <p className="empty-subtext">Aucune question spécifique détectée.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Colonne Droite : Brouillon d'Email de Suivi */}
            <div className="email-draft-column">
              <div className="email-draft-card">
                <div className="email-draft-header">
                  <div>
                    <h3>✉️ Brouillon d'E-mail de Suivi</h3>
                    <p className="modal-subtitle">Généré automatiquement pour les {meeting.guest_emails?.length || 0} participants.</p>
                  </div>
                  <button className="btn-copy-email" onClick={handleCopyEmail}>
                    {copied ? "✓ Copié !" : "📋 Copier"}
                  </button>
                </div>

                <textarea 
                  className="email-draft-textarea"
                  readOnly
                  value={generateFollowUpEmailDraft()}
                  rows={16}
                />
              </div>
            </div>
          </div>
        )}

        {/* ── ONGLET 2 : SYNTHÈSE DE L'AGENT ANALYSTE ── */}
        {activeTab === 'analysis' && (
          <div className="analysis-grid">
            <div className="analysis-card full-width">
              <div className="card-header">
                <h3>📝 Résumé Exécutif Global</h3>
                <span className="model-tag">AnalystAgent · LLaMA 3.3</span>
              </div>
              <div className="summary-body">
                <p>{meeting.summary || "Aucun résumé disponible."}</p>
              </div>
            </div>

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

        {/* ── ONGLET 3 : TRANSCRIPTION WHISPER ── */}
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
                  <p>Aucune transcription disponible pour cette réunion.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}