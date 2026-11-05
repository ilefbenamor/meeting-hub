import React from 'react';
import AuthHero from '../components/auth/AuthHero';
import AuthForm from '../components/auth/AuthForm';
import '../styles/auth.css';

export default function AuthPage() {
  return (
    <div className="auth-container">
      <video className="bg-video" autoPlay loop muted playsInline>
        <source src="/v1.mp4" type="video/mp4" />
      </video>

      <div className="video-overlay"></div>

      <div className="auth-content">
        <AuthHero />
        <main className="form-panel">
          <AuthForm />
        </main>
      </div>
    </div>
  );
}