import React, { useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { useAuth } from './context/AuthContext';
import './App.css';
import api from './api';

export default function App() {
  const { user, loading, login, register, loginWithGoogle, logout } = useAuth();
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Champs de formulaires
  const [formData, setFormData] = useState({
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    password2: '',
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(null);
  };

 // Remplace handleGoogleSuccess par ceci :
const loginWithGoogleCode = useGoogleLogin({
    flow: 'auth-code',
    scope: 'https://www.googleapis.com/auth/gmail.send email profile',
    onSuccess: async (codeResponse) => {
      try {
        setSubmitting(true);
        const res = await api.post('auth/google/', { code: codeResponse.code });
        localStorage.setItem('access_token', res.data.access);
        localStorage.setItem('refresh_token', res.data.refresh);
        window.location.reload();
      } catch (err) {
        console.error("ERREUR COMPLETE :", err.response?.data || err);
        // Affiche la VRAIE cause dans le cadre rouge
        const detail = err.response?.data?.details?.error_description 
                    || err.response?.data?.details?.error 
                    || err.response?.data?.error 
                    || err.message;
        setError(`Détail : ${detail}`);
      } finally {
        setSubmitting(false);
      }
    },
    onError: () => setError("Connexion Google annulée ou fermée."),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      if (isLoginMode) {
        await login(formData.email, formData.password);
      } else {
        if (formData.password !== formData.password2) {
          setError("Les mots de passe ne correspondent pas.");
          setSubmitting(false);
          return;
        }
        await register(formData);
      }
    } catch (err) {
      const resp = err.response?.data;
      if (resp) {
        // Extraction du premier message d'erreur retourné par Django
        const firstKey = Object.keys(resp)[0];
        const msg = Array.isArray(resp[firstKey]) ? resp[firstKey][0] : resp[firstKey];
        setError(`${firstKey}: ${msg}`);
      } else {
        setError("Identifiants incorrects ou problème de connexion serveur.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center' }}>
        <p style={{ color: '#94a3b8' }}>Chargement de l'espace de travail...</p>
      </div>
    );
  }

  // Si l'utilisateur est connecté, on affiche l'en-tête et le tableau de bord
  if (user) {
    return (
      <div className="dashboard-layout">
        <header className="top-navbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '1.4rem' }}>⚡</span>
            <strong style={{ fontSize: '1.2rem', letterSpacing: '-0.5px' }}>Meeting Copilot</strong>
          </div>
          <div className="nav-user-info">
            <div className="user-badge">
              <div className="avatar-circle">
                {(user.first_name?.[0] || user.email[0]).toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>{user.first_name ? `${user.first_name} ${user.last_name || ''}` : user.email}</div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{user.email}</div>
              </div>
            </div>
            <button className="logout-btn" onClick={logout}>Déconnexion</button>
          </div>
        </header>

        <main className="dashboard-content">
          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px dashed var(--border-color)', borderRadius: 16, padding: '60px 20px', textAlign: 'center' }}>
            <h2>Espace de travail prêt 🚀</h2>
            <p style={{ color: '#94a3b8', marginTop: 10, maxWidth: 500, margin: '10px auto' }}>
              Authentification validée. Vos tokens JWT sont opérationnels pour sécuriser l'upload audio et les requêtes des agents IA.
            </p>
          </div>
        </main>
      </div>
    );
  }

  // Écran d'authentification scindé (Login / Signup)
 // Écran d'authentification
  return (
    <div className="auth-container">
      {/* 1. Vidéo tout au fond */}
      <video
        className="bg-video"
        autoPlay
        loop
        muted
        playsInline
      >
        <source src="/v1.mp4" type="video/mp4" />
      </video>

      {/* 2. Filtre sombre derrière le texte */}
      <div className="video-overlay"></div>

      {/* 3. Contenu principal STRICTEMENT AU PREMIER PLAN */}
      <div className="auth-content">
        {/* Panneau gauche */}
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
                <span>Extraction des tâches, relances et décisions</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">🔍</span>
                <span>Mémoire multi-réunions assistée par RAG</span>
              </div>
            </div>
          </div>

          <div className="brand-footer">
            ISET Sousse — Génie Logiciel & IA Générative (Django · React · LangChain)
          </div>
        </aside>

        {/* Panneau droite : Formulaire */}
        <main className="form-panel">
          <div className="auth-card">
            {/* Commutateur */}
            <div className="tabs-header">
              <button
                className={`tab-btn ${isLoginMode ? 'active' : ''}`}
                onClick={() => { setIsLoginMode(true); setError(null); }}
                type="button"
              >
                Se connecter
              </button>
              <button
                className={`tab-btn ${!isLoginMode ? 'active' : ''}`}
                onClick={() => { setIsLoginMode(false); setError(null); }}
                type="button"
              >
                Créer un compte
              </button>
            </div>

            {error && <div className="error-banner">{error}</div>}

            {/* Google Login */}
            <div className="google-wrapper">
  <button 
    type="button" 
    onClick={() => loginWithGoogleCode()}
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '10px',
      width: '100%',
      padding: '12px',
      borderRadius: '30px',
      background: '#131314',
      color: '#ffffff',
      border: '1px solid rgba(255,255,255,0.2)',
      cursor: 'pointer',
      fontWeight: '600',
      fontSize: '0.95rem'
    }}
  >
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
    </svg>
    Continuer avec Google
  </button>
</div>

            <div className="divider">
              <span>ou avec email</span>
            </div>

            <form onSubmit={handleSubmit}>
              {!isLoginMode && (
                <div className="form-row">
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Prénom</label>
                    <input
                      type="text"
                      name="first_name"
                      className="form-input"
                      value={formData.first_name}
                      onChange={handleChange}
                      placeholder="Sarah"
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Nom</label>
                    <input
                      type="text"
                      name="last_name"
                      className="form-input"
                      value={formData.last_name}
                      onChange={handleChange}
                      placeholder="Ben Amor"
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Email professionnel</label>
                <input
                  type="email"
                  name="email"
                  required
                  className="form-input"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="nom@exemple.com"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Mot de passe</label>
                <input
                  type="password"
                  name="password"
                  required
                  className="form-input"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                />
              </div>

              {!isLoginMode && (
                <div className="form-group">
                  <label className="form-label">Confirmer le mot de passe</label>
                  <input
                    type="password"
                    name="password2"
                    required
                    className="form-input"
                    value={formData.password2}
                    onChange={handleChange}
                    placeholder="••••••••"
                  />
                </div>
              )}

              <button type="submit" className="submit-btn" disabled={submitting}>
                {submitting ? 'Traitement en cours...' : isLoginMode ? 'Accéder à mon espace' : 'Finaliser mon inscription'}
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );}