import React from 'react';

export default function StatsGrid({ meetings }) {
  const totalMeetings = meetings.length;
  const transcribedCount = meetings.filter(m => m.status === 'transcribed' || m.status === 'analyzed').length;
  const pendingCount = meetings.filter(m => m.status === 'uploaded').length;
  
  // Total des participants invités uniques
  const totalGuests = meetings.reduce((acc, m) => acc + (m.guest_emails?.length || 0), 0);

  const stats = [
    { label: "Total Réunions", value: totalMeetings, icon: "📅", color: "#6366f1" },
    { label: "Transcriptions Réussies", value: transcribedCount, icon: "🎙️", color: "#10b981" },
    { label: "En Attente de Traitement", value: pendingCount, icon: "⏳", color: "#f59e0b" },
    { label: "Collaborateurs Invités", value: totalGuests, icon: "👥", color: "#06b6d4" },
  ];

  return (
    <div className="stats-grid">
      {stats.map((stat, idx) => (
        <div key={idx} className="stat-card">
          <div className="stat-header">
            <span className="stat-label">{stat.label}</span>
            <div className="stat-icon-wrapper" style={{ background: `${stat.color}15`, color: stat.color }}>
              {stat.icon}
            </div>
          </div>
          <div className="stat-value">{stat.value}</div>
        </div>
      ))}
    </div>
  );
}