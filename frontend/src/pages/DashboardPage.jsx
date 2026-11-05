import React from 'react';
import Navbar from '../components/layout/Navbar';
import '../styles/dashboard.css';

export default function DashboardPage() {
  return (
    <div className="dashboard-layout">
      <Navbar />
      <main className="dashboard-content">
        <div className="workspace-hero">
          <h2>Tableau de bord opérationnel 🚀</h2>
          <p>
            Authentification validée. Vos tokens JWT sécurisent l'API Django et les futurs agents d'analyse.
          </p>
        </div>
      </main>
    </div>
  );
}