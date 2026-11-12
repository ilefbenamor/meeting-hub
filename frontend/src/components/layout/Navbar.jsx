import React from 'react';
import { useAuth } from '../../context/AuthContext';

export default function Navbar({ activeTab, onTabChange }) {
  const { user, logout } = useAuth();

  return (
    <header className="top-navbar">
      {/* 1. Logo à gauche */}
      <div className="nav-brand" onClick={() => onTabChange('overview')} style={{ cursor: 'pointer' }}>
        <span className="brand-icon">⚡</span>
        <span>Meeting Copilot</span>
      </div>

      {/* 2. Menu de navigation central */}
      <nav className="nav-menu">
        <button
          className={`nav-link ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => onTabChange('overview')}
        >
          📊 Vue d'ensemble
        </button>
        <button
          className={`nav-link ${activeTab === 'meetings' ? 'active' : ''}`}
          onClick={() => onTabChange('meetings')}
        >
          📁 Mes Réunions
        </button>
        <button
          className={`nav-link ${activeTab === 'rag' ? 'active' : ''}`}
          onClick={() => onTabChange('rag')}
        >
          💬 Chatbot RAG
        </button>
      </nav>

      {/* 3. Profil et déconnexion à droite */}
      <div className="nav-user-info">
        <div className="user-badge">
          <div className="avatar-circle">
            {(user?.first_name?.[0] || user?.email?.[0] || 'U').toUpperCase()}
          </div>
          <div>
            <div className="user-name">
              {user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.email}
            </div>
            <div className="user-email">{user?.email}</div>
          </div>
        </div>

        <button className="logout-btn" onClick={logout}>
          Déconnexion
        </button>
      </div>
    </header>
  );
}