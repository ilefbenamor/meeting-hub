import React, { useEffect, useState } from 'react';
import { JitsiMeeting } from '@jitsi/react-sdk';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Navbar from '../components/layout/Navbar';

export default function MeetingRoomPage({ meetingId, onBack }) {
  const { user } = useAuth();
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);

  // Charger les détails de la réunion depuis Django
  useEffect(() => {
    const fetchMeeting = async () => {
      try {
        const res = await api.get(`meetings/${meetingId}/`);
        setMeeting(res.data);
      } catch (err) {
        console.error("Erreur de chargement de la réunion :", err);
      } finally {
        setLoading(false);
      }
    };
    fetchMeeting();
  }, [meetingId]);

  if (loading) {
    return (
      <div style={{ color: 'white', textAlign: 'center', marginTop: '100px' }}>
        Chargement de la salle de réunion...
      </div>
    );
  }

  const roomName = `meeting-copilot-${meetingId}`;
  const userName = user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.email || 'Participant';

  return (
    <div style={{ minHeight: '100vh', background: '#0a0e17', color: 'white' }}>
      <Navbar />

      <div style={{ maxWidth: 1300, margin: '20px auto', padding: '0 20px' }}>
        {/* En-tête de la salle */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <button 
              onClick={onBack}
              style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#94a3b8', padding: '6px 14px', borderRadius: 6, cursor: 'pointer', marginBottom: 10 }}
            >
              ← Retour au tableau de bord
            </button>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 700 }}>{meeting?.title || "Salle de Réunion"}</h1>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
              Statut : <span style={{ color: '#10b981' }}>● En direct</span> — Participants invités : {meeting?.guest_emails?.join(', ') || 'Aucun'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <span style={{ padding: '8px 16px', background: 'rgba(99, 102, 241, 0.15)', border: '1px solid #6366f1', borderRadius: 8, fontSize: '0.9rem', color: '#a5b4fc' }}>
              🎙️ Copilote IA à l'écoute
            </span>
          </div>
        </div>

        {/* La Vraie Salle de Visioconférence intégrée */}
        <div style={{ height: '70vh', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
          <JitsiMeeting
            domain="meet.jit.si"
            roomName={roomName}
            configOverwrite={{
              startWithAudioMuted: false,
              disableModeratorIndicator: true,
              startScreenSharing: false,
              enableEmailInStats: false,
            }}
            interfaceConfigOverwrite={{
              DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
            }}
            userInfo={{
              displayName: userName,
              email: user?.email,
            }}
            getIFrameRef={(iframeRef) => {
              iframeRef.style.height = '100%';
              iframeRef.style.width = '100%';
            }}
          />
        </div>
      </div>
    </div>
  );
}