import React, { useState } from 'react';
import api from '../../services/api';

export default function CreateMeetingModal({ isOpen, onClose, onCreated }) {
  const [title, setTitle] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [guestsInput, setGuestsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    // Découpage propre des e-mails séparés par des virgules
    const guest_emails = guestsInput
      .split(',')
      .map(e => e.trim())
      .filter(e => e.length > 0);

    try {
      const payload = {
        title: title.trim(),
        guest_emails: guest_emails,
      };

      // N'ajoute la date que si elle a été remplie et convertit au format ISO
      if (scheduledAt) {
        payload.scheduled_at = new Date(scheduledAt).toISOString();
      }

      const res = await api.post('meetings/', payload);
      onCreated(res.data);
      onClose();
    } catch (err) {
      console.error("Détail de l'erreur 400 :", err.response?.data);
      const serverMsg = err.response?.data 
        ? JSON.stringify(err.response.data) 
        : err.message;
      setError(`Erreur serveur : ${serverMsg}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h3>Nouvelle Réunion</h3>
            <p className="modal-subtitle">Une invitation avec le lien du Meet sera envoyée par e-mail.</p>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {error && <div className="error-banner" style={{ wordBreak: 'break-all' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Titre de la séance</label>
            <input
              type="text"
              required
              className="form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex: Sprint Planning - Module IA"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Date et heure (Optionnel)</label>
            <input
              type="datetime-local"
              className="form-input"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Invités (emails séparés par des virgules)</label>
            <input
              type="text"
              className="form-input"
              value={guestsInput}
              onChange={(e) => setGuestsInput(e.target.value)}
              placeholder="sarah@gmail.com, jean@domaine.com"
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={submitting}>
              Annuler
            </button>
            <button type="submit" className="submit-btn" style={{ marginTop: 0 }} disabled={submitting}>
              {submitting ? "Création & Envoi du mail..." : "Créer & Envoyer les invitations"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}