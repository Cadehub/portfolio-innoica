import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Eye,
  EyeOff,
  FolderKanban,
  Image as ImageIcon,
  Lock,
  LogOut,
  Plus,
  Save,
  Settings as SettingsIcon,
  Star,
  Trash2,
  Upload,
  ArrowLeft
} from 'lucide-react';
import type { AchievementItem, AnalyticsSummary, MediaItem, Project, SiteSettings } from '../types';

type AdminTab = 'dashboard' | 'projects' | 'achievements' | 'media' | 'settings';

const SECTORS = [
  'Développement web',
  'Automatisation',
  'Publicité Facebook',
  'Création de contenu'
];

export const AdminPanel: React.FC = () => {
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  // Project form state
  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
  const [projForm, setProjForm] = useState({
    title: '',
    category: '',
    short_description: '',
    skillsText: '',
    url: '',
    embeddable: true,
    blocked_reason: '',
    featured: false,
    published: true,
    display_order: 1
  });

  // Achievement form state
  const [editingAchId, setEditingAchId] = useState<number | null>(null);
  const [achForm, setAchForm] = useState({
    title: '',
    description: '',
    sector: SECTORS[0],
    category: '',
    verified_results: '',
    date_label: '',
    status: 'published' as 'published' | 'draft',
    media_ids: [] as number[],
    externalLinksText: ''
  });

  // Media upload state
  const [mediaCategory, setMediaCategory] = useState('general');
  const [mediaFilter, setMediaFilter] = useState('all');
  const [uploading, setUploading] = useState(false);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(''), 3200);
  };

  const loadAllAdminData = useCallback(async () => {
    const [anRes, prRes, acRes, meRes, seRes] = await Promise.all([
      fetch('/api/admin/analytics'),
      fetch('/api/admin/projects'),
      fetch('/api/admin/achievements'),
      fetch('/api/admin/media'),
      fetch('/api/admin/settings')
    ]);
    if (anRes.ok) setAnalytics(await anRes.json());
    if (prRes.ok) setProjects(await prRes.json());
    if (acRes.ok) setAchievements(await acRes.json());
    if (meRes.ok) setMedia(await meRes.json());
    if (seRes.ok) setSettings(await seRes.json());
  }, []);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        setAuthenticated(Boolean(d.authenticated));
        if (d.authenticated) loadAllAdminData();
      })
      .finally(() => setAuthLoading(false));
  }, [loadAllAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setAuthError(err.error || 'Connexion refusée.');
      return;
    }
    setAuthenticated(true);
    setPassword('');
    loadAllAdminData();
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthenticated(false);
  };

  // Projects CRUD
  const resetProjectForm = () => {
    setEditingProjectId(null);
    setProjForm({
      title: '',
      category: '',
      short_description: '',
      skillsText: '',
      url: '',
      embeddable: true,
      blocked_reason: '',
      featured: false,
      published: true,
      display_order: projects.length + 1
    });
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: projForm.title,
      category: projForm.category,
      short_description: projForm.short_description,
      skills: projForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      url: projForm.url,
      embeddable: projForm.embeddable,
      blocked_reason: projForm.blocked_reason,
      featured: projForm.featured,
      published: projForm.published,
      display_order: Number(projForm.display_order) || 0
    };

    const url = editingProjectId ? `/api/admin/projects/${editingProjectId}` : '/api/admin/projects';
    const method = editingProjectId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      notify(editingProjectId ? 'Projet mis à jour.' : 'Projet ajouté.');
      resetProjectForm();
      loadAllAdminData();
    }
  };

  const handleToggleProjectFlag = async (p: Project, field: 'published' | 'featured' | 'embeddable') => {
    await fetch(`/api/admin/projects/${p.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: !p[field] })
    });
    loadAllAdminData();
  };

  const handleDeleteProject = async (id: number) => {
    await fetch(`/api/admin/projects/${id}`, { method: 'DELETE' });
    notify('Projet supprimé.');
    loadAllAdminData();
  };

  // Achievements CRUD
  const resetAchForm = () => {
    setEditingAchId(null);
    setAchForm({
      title: '',
      description: '',
      sector: SECTORS[0],
      category: '',
      verified_results: '',
      date_label: '',
      status: 'published',
      media_ids: [],
      externalLinksText: ''
    });
  };

  const handleSaveAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    const external_links = achForm.externalLinksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, url] = line.includes('|') ? line.split('|') : [line, line];
        return { label: label.trim(), url: (url || label).trim() };
      });

    const payload = {
      title: achForm.title,
      description: achForm.description,
      sector: achForm.sector,
      category: achForm.category,
      verified_results: achForm.verified_results,
      date_label: achForm.date_label,
      status: achForm.status,
      media_ids: achForm.media_ids,
      external_links
    };

    const url = editingAchId ? `/api/admin/achievements/${editingAchId}` : '/api/admin/achievements';
    const method = editingAchId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      notify(editingAchId ? 'Réalisation mise à jour.' : 'Réalisation ajoutée.');
      resetAchForm();
      loadAllAdminData();
    }
  };

  const handleDeleteAchievement = async (id: number) => {
    await fetch(`/api/admin/achievements/${id}`, { method: 'DELETE' });
    notify('Réalisation supprimée.');
    loadAllAdminData();
  };

  // Media Upload
  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('category', mediaCategory);
        await fetch('/api/admin/media', { method: 'POST', body: fd });
      }
      notify('Média(s) importé(s) et optimisé(s).');
      loadAllAdminData();
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteMedia = async (id: number) => {
    await fetch(`/api/admin/media/${id}`, { method: 'DELETE' });
    notify('Média supprimé.');
    loadAllAdminData();
  };

  // Settings Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    if (res.ok) {
      notify('Contenu du site mis à jour.');
      loadAllAdminData();
    }
  };

  if (authLoading) {
    return (
      <div className="admin-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span>Chargement du back-office...</span>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="admin-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <form onSubmit={handleLogin} className="admin-card" style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--olive)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Lock size={18} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>Back-Office Privé</h1>
              <div style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>BITECK DE BONG ETHAN CADE</div>
            </div>
          </div>

          <input
            type="password"
            className="admin-input"
            placeholder="Mot de passe administrateur"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {authError && <div style={{ color: '#c62828', fontSize: 13 }}>{authError}</div>}

          <button type="submit" className="btn-primary" style={{ width: '100%' }}>
            Se connecter
          </button>

          <a href="/" style={{ fontSize: 13, color: 'var(--ink-muted)', textAlign: 'center', textDecoration: 'none' }}>
            ← Retour au portfolio public
          </a>
        </form>
      </div>
    );
  }

  const maxDaily = Math.max(1, ...(analytics?.dailyTraffic.map((d) => d.visits) || [1]));

  return (
    <div className="admin-shell" style={{ paddingBottom: 60 }}>
      {/* Top Bar */}
      <header style={{ background: '#fff', borderBottom: '1px solid var(--hairline)', padding: '14px clamp(16px, 4vw, 48px)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <a href="/" className="hud-pill" style={{ height: 34 }}>
            <ArrowLeft size={14} />
            <span>Voir le site</span>
          </a>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
            Studio Admin — Ethan Cade
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {statusMsg && (
            <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--olive)', background: 'rgba(63,77,54,0.1)', padding: '6px 12px', borderRadius: 999 }}>
              {statusMsg}
            </span>
          )}
          <button type="button" onClick={handleLogout} className="hud-pill" style={{ height: 34 }}>
            <LogOut size={14} />
            <span>Déconnexion</span>
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="admin-nav-tabs">
        {[
          { id: 'dashboard' as AdminTab, label: 'Dashboard Analytics', icon: <BarChart3 size={15} /> },
          { id: 'projects' as AdminTab, label: 'Projets', icon: <FolderKanban size={15} /> },
          { id: 'achievements' as AdminTab, label: 'Réalisations', icon: <Briefcase size={15} /> },
          { id: 'media' as AdminTab, label: 'Médiathèque', icon: <ImageIcon size={15} /> },
          { id: 'settings' as AdminTab, label: 'Contenu du site', icon: <SettingsIcon size={15} /> }
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 16px',
              borderRadius: 999,
              border: tab === item.id ? '1px solid var(--olive)' : '1px solid var(--hairline-strong)',
              background: tab === item.id ? 'var(--olive)' : '#ffffff',
              color: tab === item.id ? '#ffffff' : 'var(--ink)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main style={{ padding: '24px clamp(16px, 4vw, 48px)', maxWidth: 1360, margin: '0 auto' }}>
        {/* 1. DASHBOARD ANALYTICS */}
        {tab === 'dashboard' && analytics && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
              {[
                { label: 'Visites totales (sessions)', value: analytics.totalVisits },
                { label: 'Visiteurs uniques estimés', value: analytics.uniqueVisitors },
                { label: 'Visites (7 derniers jours)', value: analytics.visits7d },
                { label: 'Visites (30 derniers jours)', value: analytics.visits30d },
                { label: 'Clics CTA WhatsApp', value: analytics.whatsappClicks }
              ].map((kpi) => (
                <div key={kpi.label} className="admin-card">
                  <div style={{ fontSize: 12, color: 'var(--ink-subtle)', fontWeight: 600 }}>{kpi.label}</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800, marginTop: 6 }}>
                    {kpi.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="admin-card">
              <h2 style={{ margin: '0 0 14px', fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
                Évolution du trafic (14 derniers jours)
              </h2>
              {analytics.dailyTraffic.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-subtle)' }}>
                  Aucune donnée de visite enregistrée pour le moment. Les visites publiques apparaîtront ici en temps réel.
                </p>
              ) : (
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 150, paddingTop: 10 }}>
                  {analytics.dailyTraffic.map((d) => (
                    <div key={d.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                      <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>{d.visits}</span>
                      <div
                        style={{
                          width: '100%',
                          maxWidth: 38,
                          height: `${Math.max(8, Math.round((d.visits / maxDaily) * 100))}%`,
                          background: 'var(--cobalt)',
                          borderRadius: '6px 6px 2px 2px'
                        }}
                      />
                      <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--ink-subtle)' }}>
                        {d.day.slice(5)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              <div className="admin-card">
                <h3 style={{ margin: '0 0 12px', fontSize: '1rem', fontFamily: 'var(--font-display)' }}>Sources principales</h3>
                {analytics.topSources.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-subtle)' }}>Aucune source enregistrée.</p>
                ) : (
                  analytics.topSources.map((s) => (
                    <div key={s.source} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--hairline)', fontSize: 13.5 }}>
                      <span>{s.source}</span>
                      <strong>{s.visits}</strong>
                    </div>
                  ))
                )}
              </div>

              <div className="admin-card">
                <h3 style={{ margin: '0 0 12px', fontSize: '1rem', fontFamily: 'var(--font-display)' }}>Projets les plus consultés</h3>
                {analytics.topProjects.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-subtle)' }}>Aucune consultation enregistrée.</p>
                ) : (
                  analytics.topProjects.map((p) => (
                    <div key={p.project} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--hairline)', fontSize: 13.5 }}>
                      <span>{p.project}</span>
                      <strong>{p.views}</strong>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. PROJECTS MANAGER */}
        {tab === 'projects' && (
          <div className="admin-split">
            <form onSubmit={handleSaveProject} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
                {editingProjectId ? 'Modifier le projet' : 'Ajouter un projet'}
              </h2>
              <input className="admin-input" placeholder="Titre (ex: INNOICA)" value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} required />
              <input className="admin-input" placeholder="Catégorie" value={projForm.category} onChange={(e) => setProjForm({ ...projForm, category: e.target.value })} required />
              <input className="admin-input" placeholder="URL (https://...)" value={projForm.url} onChange={(e) => setProjForm({ ...projForm, url: e.target.value })} required />
              <textarea className="admin-textarea" rows={3} placeholder="Description courte" value={projForm.short_description} onChange={(e) => setProjForm({ ...projForm, short_description: e.target.value })} required />
              <input className="admin-input" placeholder="Compétences (séparées par des virgules)" value={projForm.skillsText} onChange={(e) => setProjForm({ ...projForm, skillsText: e.target.value })} />
              <input className="admin-input" type="number" placeholder="Ordre d'affichage" value={projForm.display_order} onChange={(e) => setProjForm({ ...projForm, display_order: Number(e.target.value) })} />

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5 }}>
                <input type="checkbox" checked={projForm.embeddable} onChange={(e) => setProjForm({ ...projForm, embeddable: e.target.checked })} />
                <span>Activer la prévisualisation interactive (iframe)</span>
              </label>

              {!projForm.embeddable && (
                <input className="admin-input" placeholder="Raison si iframe désactivée" value={projForm.blocked_reason} onChange={(e) => setProjForm({ ...projForm, blocked_reason: e.target.value })} />
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5 }}>
                <input type="checkbox" checked={projForm.featured} onChange={(e) => setProjForm({ ...projForm, featured: e.target.checked })} />
                <span>Définir comme projet principal</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5 }}>
                <input type="checkbox" checked={projForm.published} onChange={(e) => setProjForm({ ...projForm, published: e.target.checked })} />
                <span>Publié sur le portfolio</span>
              </label>

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                  <Plus size={16} />
                  <span>{editingProjectId ? 'Enregistrer' : 'Ajouter'}</span>
                </button>
                {editingProjectId && (
                  <button type="button" className="btn-secondary" onClick={resetProjectForm}>
                    Annuler
                  </button>
                )}
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {projects.map((p) => (
                <div key={p.id} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <strong style={{ fontSize: 15 }}>{p.title}</strong>
                      <div style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>{p.category} • Ordre {p.display_order}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="icon-circle-btn" title="Projet principal" onClick={() => handleToggleProjectFlag(p, 'featured')}>
                        <Star size={14} color={p.featured ? 'var(--olive)' : 'var(--ink-subtle)'} fill={p.featured ? 'var(--olive)' : 'none'} />
                      </button>
                      <button type="button" className="icon-circle-btn" title={p.published ? 'Dépublier' : 'Publier'} onClick={() => handleToggleProjectFlag(p, 'published')}>
                        {p.published ? <Eye size={14} color="var(--cobalt)" /> : <EyeOff size={14} />}
                      </button>
                      <button
                        type="button"
                        className="icon-circle-btn"
                        title="Modifier"
                        onClick={() => {
                          setEditingProjectId(p.id);
                          setProjForm({
                            title: p.title,
                            category: p.category,
                            short_description: p.short_description,
                            skillsText: p.skills.join(', '),
                            url: p.url,
                            embeddable: p.embeddable,
                            blocked_reason: p.blocked_reason,
                            featured: p.featured,
                            published: p.published,
                            display_order: p.display_order
                          });
                        }}
                      >
                        <SettingsIcon size={14} />
                      </button>
                      <button type="button" className="icon-circle-btn" title="Supprimer" onClick={() => handleDeleteProject(p.id)}>
                        <Trash2 size={14} color="#c62828" />
                      </button>
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>{p.short_description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. ACHIEVEMENTS MANAGER */}
        {tab === 'achievements' && (
          <div className="admin-split">
            <form onSubmit={handleSaveAchievement} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
                {editingAchId ? 'Modifier la réalisation' : 'Ajouter une réalisation'}
              </h2>
              <input className="admin-input" placeholder="Titre" value={achForm.title} onChange={(e) => setAchForm({ ...achForm, title: e.target.value })} required />
              <select className="admin-select" value={achForm.sector} onChange={(e) => setAchForm({ ...achForm, sector: e.target.value })}>
                {SECTORS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input className="admin-input" placeholder="Catégorie / sous-type (optionnel)" value={achForm.category} onChange={(e) => setAchForm({ ...achForm, category: e.target.value })} />
              <textarea className="admin-textarea" rows={3} placeholder="Description" value={achForm.description} onChange={(e) => setAchForm({ ...achForm, description: e.target.value })} required />
              <input className="admin-input" placeholder="Résultats vérifiés (optionnel)" value={achForm.verified_results} onChange={(e) => setAchForm({ ...achForm, verified_results: e.target.value })} />
              <input className="admin-input" placeholder="Date (optionnelle, ex: Octobre 2026)" value={achForm.date_label} onChange={(e) => setAchForm({ ...achForm, date_label: e.target.value })} />
              <textarea className="admin-textarea" rows={2} placeholder="Liens externes (1 par ligne : Label | https://...)" value={achForm.externalLinksText} onChange={(e) => setAchForm({ ...achForm, externalLinksText: e.target.value })} />

              <select className="admin-select" value={achForm.status} onChange={(e) => setAchForm({ ...achForm, status: e.target.value as 'published' | 'draft' })}>
                <option value="published">Publié</option>
                <option value="draft">Brouillon</option>
              </select>

              {media.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Associer des médias :</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 120, overflowY: 'auto' }}>
                    {media.map((m) => {
                      const selected = achForm.media_ids.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            setAchForm({
                              ...achForm,
                              media_ids: selected ? achForm.media_ids.filter((id) => id !== m.id) : [...achForm.media_ids, m.id]
                            })
                          }
                          style={{
                            padding: '4px 10px',
                            borderRadius: 8,
                            border: selected ? '1px solid var(--cobalt)' : '1px solid var(--hairline-strong)',
                            background: selected ? 'var(--periwinkle-soft)' : '#fff',
                            fontSize: 11.5,
                            cursor: 'pointer'
                          }}
                        >
                          {m.original_name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                  <Plus size={16} />
                  <span>{editingAchId ? 'Enregistrer' : 'Publier'}</span>
                </button>
                {editingAchId && (
                  <button type="button" className="btn-secondary" onClick={resetAchForm}>
                    Annuler
                  </button>
                )}
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {achievements.length === 0 ? (
                <div className="admin-card" style={{ color: 'var(--ink-subtle)', fontSize: 13.5 }}>
                  Aucune réalisation enregistrée. Utilisez le formulaire pour ajouter vos études de cas, campagnes ou vidéos.
                </div>
              ) : (
                achievements.map((a) => (
                  <div key={a.id} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong>{a.title}</strong>
                        <div style={{ fontSize: 12, color: 'var(--cobalt)' }}>{a.sector} • {a.status}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="icon-circle-btn"
                          onClick={() => {
                            setEditingAchId(a.id);
                            setAchForm({
                              title: a.title,
                              description: a.description,
                              sector: a.sector,
                              category: a.category,
                              verified_results: a.verified_results,
                              date_label: a.date_label,
                              status: a.status,
                              media_ids: a.media_ids,
                              externalLinksText: a.external_links.map((l) => `${l.label} | ${l.url}`).join('\n')
                            });
                          }}
                        >
                          <SettingsIcon size={14} />
                        </button>
                        <button type="button" className="icon-circle-btn" onClick={() => handleDeleteAchievement(a.id)}>
                          <Trash2 size={14} color="#c62828" />
                        </button>
                      </div>
                    </div>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>{a.description}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 4. MEDIA LIBRARY */}
        {tab === 'media' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="admin-card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <select className="admin-select" style={{ width: 180 }} value={mediaCategory} onChange={(e) => setMediaCategory(e.target.value)}>
                  <option value="general">Catégorie : Général</option>
                  <option value="Développement web">Développement web</option>
                  <option value="Automatisation">Automatisation</option>
                  <option value="Publicité Facebook">Publicité Facebook</option>
                  <option value="Création de contenu">Création de contenu</option>
                </select>

                <label className="btn-primary" style={{ height: 40, padding: '0 18px', cursor: 'pointer' }}>
                  <Upload size={15} />
                  <span>{uploading ? 'Envoi...' : 'Importer images / vidéos'}</span>
                  <input type="file" multiple accept="image/*,video/*" onChange={handleMediaUpload} style={{ display: 'none' }} />
                </label>
              </div>

              <select className="admin-select" style={{ width: 180 }} value={mediaFilter} onChange={(e) => setMediaFilter(e.target.value)}>
                <option value="all">Tous les médias</option>
                <option value="image">Images uniquement</option>
                <option value="video">Vidéos uniquement</option>
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
              {media
                .filter((m) => mediaFilter === 'all' || m.kind === mediaFilter)
                .map((m) => (
                  <div key={m.id} className="admin-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ height: 140, borderRadius: 10, overflow: 'hidden', background: '#12151c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {m.kind === 'video' ? (
                        <video src={m.url} controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <img src={m.url} alt={m.original_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      )}
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {m.original_name}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: 'var(--ink-subtle)' }}>
                      <span>{m.category}</span>
                      <button type="button" onClick={() => handleDeleteMedia(m.id)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#c62828' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 5. SITE SETTINGS */}
        {tab === 'settings' && settings && (
          <form onSubmit={handleSaveSettings} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 820 }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
              Textes, Identité & Coordonnées
            </h2>

            <div className="admin-grid-2">
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Nom complet</label>
                <input
                  className="admin-input"
                  value={settings.profile.fullName}
                  onChange={(e) => setSettings({ ...settings, profile: { ...settings.profile, fullName: e.target.value } })}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Eyebrow / Marque</label>
                <input
                  className="admin-input"
                  value={settings.profile.eyebrow}
                  onChange={(e) => setSettings({ ...settings, profile: { ...settings.profile, eyebrow: e.target.value } })}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Phrase de positionnement (Scène 01)</label>
              <textarea
                className="admin-textarea"
                rows={2}
                value={settings.profile.tagline}
                onChange={(e) => setSettings({ ...settings, profile: { ...settings.profile, tagline: e.target.value } })}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Message de conclusion (Scène 05)</label>
              <textarea
                className="admin-textarea"
                rows={2}
                value={settings.profile.closingHeadline}
                onChange={(e) => setSettings({ ...settings, profile: { ...settings.profile, closingHeadline: e.target.value } })}
              />
            </div>

            <div className="admin-grid-2">
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Numéro WhatsApp</label>
                <input
                  className="admin-input"
                  value={settings.profile.whatsappNumber}
                  onChange={(e) => setSettings({ ...settings, profile: { ...settings.profile, whatsappNumber: e.target.value } })}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Lien WhatsApp prérempli</label>
                <input
                  className="admin-input"
                  value={settings.profile.whatsappUrl}
                  onChange={(e) => setSettings({ ...settings, profile: { ...settings.profile, whatsappUrl: e.target.value } })}
                />
              </div>
            </div>

            <button type="submit" className="btn-primary" style={{ alignSelf: 'flex-start' }}>
              <Save size={16} />
              <span>Enregistrer les modifications</span>
            </button>
          </form>
        )}
      </main>
    </div>
  );
};
