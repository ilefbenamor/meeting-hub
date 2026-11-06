import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Navbar from '../components/layout/Navbar';

export default function MeetingRoomPage({ meetingId, onBack }) {
  const { user } = useAuth();
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMeeting = async () => {
      try {
        const res = await api.get(`meetings/${meetingId}/`);
        setMeeting(res.data);
      } catch (err) {
        console.error("Erreur de chargement :", err);
      } finally {
        setLoading(false);
      }
    };
    if (meetingId) {
      fetchMeeting();
    }
  }, [meetingId]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#0a0e17', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#94a3b8' }}>
        Chargement de la réunion...
      </div>
    );
  }

  // Nom affiché pour le participant
  const displayName = user
    ? ([user.first_name, user.last_name].filter(Boolean).join(' ') || user.email)
    : `Participant-${meetingId ? meetingId.slice(0, 4) : 'Invite'}`;

  // URL officielle de la salle de visioconférence sécurisée
  const jitsiUrl = `https://meet.jit.si/meeting-copilot-${meetingId}#userInfo.displayName="${encodeURIComponent(displayName)}"`;

  return (
    <div style={{ minHeight: '100vh', background: '#0a0e17', color: 'white', display: 'flex', flexDirection: 'column' }}>
      {user ? (
        <Navbar />
      ) : (
        <header style={{ padding: '15px 30px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>⚡ Meeting Copilot</strong>
          <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Accès Invité</span>
        </header>
      )}

      <main style={{ maxWidth: 1300, margin: '20px auto', padding: '0 20px', width: '100%', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* En-tête de la salle */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
          <div>
            <button 
              onClick={onBack}
              style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#94a3b8', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', marginBottom: 8 }}
            >
              ← Quitter la réunion
            </button>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>{meeting?.title || "Salle de Réunion"}</h1>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
              Organisée par : <span style={{ color: '#c7d2fe' }}>{meeting?.organizer_email}</span>
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={{ padding: '6px 14px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10b981', borderRadius: 20, fontSize: '0.85rem', color: '#6ee7b7' }}>
              ● En Direct
            </span>
          </div>
        </div>

        {/* Visioconférence Native Jitsi (Zéro bug de hooks) */}
        <div style={{ flex: 1, minHeight: '650px', borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)', background: '#111827' }}>
          <iframe
            src={jitsiUrl}
            allow="camera; microphone; fullscreen; display-capture; autoplay"
            style={{
              width: '100%',
              height: '100%',
              minHeight: '650px',
              border: 'none',
              borderRadius: '12px',
            }}
            title="Visioconférence Jitsi Meet"
          />
        </div>
      </main>
    </div>
  );
}