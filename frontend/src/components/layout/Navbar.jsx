import React from 'react';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="top-navbar">
      <div className="nav-brand">
        <span className="brand-icon">⚡</span>
        <span>Meeting Copilot</span>
      </div>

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