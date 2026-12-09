import React, { useEffect, useState } from 'react';
import type { PortfolioBootstrap } from './types';
import { PortfolioExperience } from './pages/PortfolioExperience';
import { AdminPanel } from './pages/AdminPanel';

export const App: React.FC = () => {
  const isAdminRoute = window.location.pathname.startsWith('/admin');
  const [bootstrap, setBootstrap] = useState<PortfolioBootstrap | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAdminRoute) return;
    fetch('/api/public/bootstrap')
      .then((res) => {
        if (!res.ok) throw new Error('Impossible de charger le portfolio.');
        return res.json();
      })
      .then((data: PortfolioBootstrap) => setBootstrap(data))
      .catch((err) => setError(err.message));
  }, [isAdminRoute]);

  if (isAdminRoute) {
    return <AdminPanel />;
  }

  if (error) {
    return (
      <div className="cinema-viewport" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="admin-card" style={{ maxWidth: 440, textAlign: 'center' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 8px' }}>Connexion au studio interrompue</h2>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 14 }}>{error}</p>
        </div>
      </div>
    );
  }

  if (!bootstrap) {
    return (
      <div className="cinema-viewport" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <img src="/assets/images/innoica-logo.png" alt="INNOICA" style={{ height: 34, width: 'auto' }} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--ink-subtle)', letterSpacing: '0.1em' }}>
            CHARGEMENT DU STUDIO...
          </span>
        </div>
      </div>
    );
  }

  return <PortfolioExperience data={bootstrap} />;
};

export default App;
