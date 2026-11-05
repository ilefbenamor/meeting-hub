import React from 'react';

export default function AuthHero() {
  return (
    <aside className="brand-panel">
      <div className="brand-badge">
        <span className="dot">●</span> Architecture Multi-Agents Autonome
      </div>

      <div className="brand-hero">
        <h1 className="brand-title">
          Meeting <span className="brand-highlight">Copilot</span>
        </h1>
        <p className="brand-description">
          Transformez automatiquement vos réunions audio en actions de suivi concrètes, surveillez les questions sans réponse et interrogez votre historique via un RAG sourcé.
        </p>

        <div className="features-list">
          <div className="feature-item">
            <span className="feature-icon">🎙️</span>
            <span>Transcription automatique et horodatée (Whisper)</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">🤖</span>
            <span>Extraction intelligente des tâches, décisions et relances</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">🔍</span>
            <span>Mémoire globale multi-réunions assistée par RAG</span>
          </div>
        </div>
      </div>

      <div className="brand-footer">
        ISET Sousse — Génie Logiciel & IA Générative (Django · React · LangChain)
      </div>
    </aside>
  );
}