import React, { useState, useRef, useEffect } from 'react';
import api from '../services/api';
import '../styles/chat-rag.css';

export default function ChatRAGPage({ meetings = [] }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Bonjour Ilef ! Je suis le copilote de mémoire de Meeting Copilot. Posez-moi n'importe quelle question sur vos réunions passées : je vous répondrai en citant précisément les séances et les horodatages.",
      sources: []
    }
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [selectedMeetingId, setSelectedMeetingId] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll vers le dernier message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (queryToSend) => {
    const query = (queryToSend || inputQuery).trim();
    if (!query || loading) return;

    // 1. Ajout immédiat de la question utilisateur
    const userMsg = { role: 'user', content: query };
    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setLoading(true);

    try {
      // 2. Appel à notre endpoint Django POST /api/ask/
      const payload = {
        query: query,
        meeting_id: selectedMeetingId || null
      };

      const res = await api.post('ask/', payload);

      // 3. Ajout de la réponse de l'IA avec ses sources
      const aiMsg = {
        role: 'assistant',
        content: res.data.answer,
        sources: res.data.sources || []
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: "Désolé, une erreur est survenue lors de l'interrogation de la base vectorielle.",
          sources: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <main className="rag-chat-container">
      {/* En-tête avec filtres de réunion */}
      <div className="rag-header">
        <div>
          <h2>💬 Mémoire RAG Multi-Réunions</h2>
          <p className="rag-subtitle">Interrogez l'historique complet de vos réunions avec citations exactes.</p>
        </div>

        <div className="rag-filter-group">
          <label className="filter-label">Périmètre de recherche :</label>
          <select 
            className="meeting-select"
            value={selectedMeetingId}
            onChange={(e) => setSelectedMeetingId(e.target.value)}
          >
            <option value="">Toutes les réunions (Recherche globale)</option>
            {meetings.map(m => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Zone de conversation */}
      <div className="chat-window">
        {messages.map((msg, index) => (
          <div key={index} className={`message-row ${msg.role}`}>
            <div className={`message-bubble ${msg.role}`}>
              <div className="message-header">
                <span className="author-name">
                  {msg.role === 'user' ? 'Vous' : '🤖 Copilote RAG'}
                </span>
              </div>
              <div className="message-text">{msg.content}</div>

              {/* Affichage des sources citées */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="sources-container">
                  <span className="sources-title">📌 Sources citées dans la base vectorielle :</span>
                  <div className="sources-list">
                    {msg.sources.map((src, idx) => (
                      <div key={idx} className="source-chip">
                        <div className="source-meta">
                          <span className="source-title">📁 {src.meeting_title}</span>
                          <span className="source-time">⏱️ {src.timestamp}</span>
                        </div>
                        <p className="source-excerpt">« {src.text} »</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="message-row assistant">
            <div className="message-bubble assistant loading">
              <span className="typing-dots">Recherche dans ChromaDB & raisonnement de l'IA...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions de questions rapides */}
      <div className="suggestion-chips">
        <button 
          className="chip-btn" 
          onClick={() => handleSend("Quel budget a été alloué pour le cloud ?")}
        >
          💡 Quel budget pour le cloud ?
        </button>
        <button 
          className="chip-btn" 
          onClick={() => handleSend("Quelles sont les tâches de Sarah ?")}
        >
          💡 Tâches assignées à Sarah ?
        </button>
        <button 
          className="chip-btn" 
          onClick={() => handleSend("Quelle question est restée sans réponse ?")}
        >
          💡 Questions en suspens ?
        </button>
      </div>

      {/* Zone de saisie */}
      <div className="chat-input-bar">
        <textarea
          className="chat-textarea"
          rows={1}
          placeholder="Posez une question sur vos réunions (ex: Quel budget a été validé ?)..."
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
        />
        <button 
          className="btn-send-rag" 
          onClick={() => handleSend()}
          disabled={!inputQuery.trim() || loading}
        >
          Envoyer ➔
        </button>
      </div>
    </main>
  );
}