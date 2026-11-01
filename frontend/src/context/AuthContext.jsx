import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Charger l'utilisateur connecté au démarrage
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('access_token');
      if (token) {
        try {
          const res = await api.get('auth/me/');
          setUser(res.data);
        } catch (err) {
          console.error("Session expirée ou invalide :", err);
          logout();
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  const saveTokensAndUser = (access, refresh, userData) => {
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
    setUser(userData);
  };

  // Connexion Google
  const loginWithGoogle = async (credential) => {
    const res = await api.post('auth/google/', { credential });
    saveTokensAndUser(res.data.access, res.data.refresh, res.data.user);
    return res.data;
  };

  // Connexion Email / Mot de passe
  const login = async (email, password) => {
    const res = await api.post('auth/login/', { email, password });
    localStorage.setItem('access_token', res.data.access);
    localStorage.setItem('refresh_token', res.data.refresh);
    
    // Récupérer les infos complètes de l'utilisateur
    const meRes = await api.get('auth/me/');
    setUser(meRes.data);
    return meRes.data;
  };

  // Inscription
  const register = async (formData) => {
    await api.post('auth/register/', formData);
    // Connecte directement l'utilisateur après l'inscription
    return await login(formData.email, formData.password);
  };

  // Déconnexion
  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);