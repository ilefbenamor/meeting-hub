import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import GoogleButton from './GoogleButton';

export default function AuthForm() {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      if (isLogin) {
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
        const firstKey = Object.keys(resp)[0];
        const msg = Array.isArray(resp[firstKey]) ? resp[firstKey][0] : resp[firstKey];
        setError(`${firstKey}: ${msg}`);
      } else {
        setError("Identifiants incorrects ou serveur injoignable.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-card">
      <div className="tabs-header">
        <button
          type="button"
          className={`tab-btn ${isLogin ? 'active' : ''}`}
          onClick={() => { setIsLogin(true); setError(null); }}
        >
          Se connecter
        </button>
        <button
          type="button"
          className={`tab-btn ${!isLogin ? 'active' : ''}`}
          onClick={() => { setIsLogin(false); setError(null); }}
        >
          Créer un compte
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="google-wrapper">
        <GoogleButton onError={setError} />
      </div>

      <div className="divider">
        <span>ou avec email</span>
      </div>

      <form onSubmit={handleSubmit}>
        {!isLogin && (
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
                required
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
                required
              />
            </div>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Email professionnel</label>
          <input
            type="email"
            name="email"
            className="form-input"
            value={formData.email}
            onChange={handleChange}
            placeholder="nom@exemple.com"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Mot de passe</label>
          <input
            type="password"
            name="password"
            className="form-input"
            value={formData.password}
            onChange={handleChange}
            placeholder="••••••••"
            required
          />
        </div>

        {!isLogin && (
          <div className="form-group">
            <label className="form-label">Confirmer le mot de passe</label>
            <input
              type="password"
              name="password2"
              className="form-input"
              value={formData.password2}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />
          </div>
        )}

        <button type="submit" className="submit-btn" disabled={submitting}>
          {submitting ? 'Traitement en cours...' : isLogin ? 'Accéder à mon espace' : 'Finaliser mon inscription'}
        </button>
      </form>
    </div>
  );
}