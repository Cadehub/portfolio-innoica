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
  ArrowLeft,
  Layers
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { AnalyticsSummary, SiteSettings, StackCategory, StackTechnology } from '../types';

type AdminTab = 'dashboard' | 'projects' | 'stack' | 'achievements' | 'media' | 'settings';

interface SbProject {
  id: string;
  slug: string;
  title: string;
  category: string;
  short_description: string;
  skills: string[];
  live_url: string;
  embeddable: boolean;
  blocked_reason: string;
  featured: boolean;
  display_order: number;
  status: 'draft' | 'published' | 'archived';
}

interface SbAchievement {
  id: string;
  title: string;
  description: string;
  sector: string;
  category: string;
  verified_results: string;
  date_label: string;
  media_urls: string[];
  external_links: { label: string; url: string }[];
  status: 'draft' | 'published' | 'archived';
  display_order: number;
}

interface SbStorageFile {
  bucket: string;
  name: string;
  url: string;
  kind: 'image' | 'video';
}

const SECTORS = [
  'Développement web',
  'Automatisation',
  'Publicité Facebook',
  'Création de contenu'
];

const BUCKETS = [
  'project-media',
  'stack-media',
  'achievements-media',
  'journal-media',
  'experiments-media'
];

const STACK_CATEGORIES: StackCategory[] = [
  'DEVELOPMENT',
  'AUTOMATION & AI',
  'MARKETING & ADVERTISING',
  'CREATIVE & CONTENT'
];

export const AdminPanel: React.FC = () => {
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [email, setEmail] = useState('biteckdebongethancade@gmail.com');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [projects, setProjects] = useState<SbProject[]>([]);
  const [stackItems, setStackItems] = useState<StackTechnology[]>([]);
  const [achievements, setAchievements] = useState<SbAchievement[]>([]);
  const [media, setMedia] = useState<SbStorageFile[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  // Project form
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projForm, setProjForm] = useState({
    title: '',
    category: '',
    short_description: '',
    skillsText: '',
    live_url: '',
    embeddable: true,
    blocked_reason: '',
    featured: false,
    status: 'published' as 'draft' | 'published' | 'archived',
    display_order: 1
  });

  // Achievement form
  const [editingAchId, setEditingAchId] = useState<string | null>(null);
  const [achForm, setAchForm] = useState({
    title: '',
    description: '',
    sector: SECTORS[0],
    category: '',
    verified_results: '',
    date_label: '',
    status: 'published' as 'draft' | 'published' | 'archived',
    media_urls: [] as string[],
    externalLinksText: ''
  });

  // Media upload
  const [selectedBucket, setSelectedBucket] = useState('project-media');
  const [uploading, setUploading] = useState(false);

  // Stack form
  const [editingStackId, setEditingStackId] = useState<string | null>(null);
  const [stackUploadingLogo, setStackUploadingLogo] = useState(false);
  const [stackForm, setStackForm] = useState({
    name: '',
    category: 'DEVELOPMENT' as StackCategory,
    description: '',
    logo_url: '',
    project_slugs: [] as string[],
    display_order: 1,
    status: 'published' as 'draft' | 'published' | 'archived'
  });

  const notify = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(''), 3200);
  };

  const loadAllAdminData = useCallback(async () => {
    const [projRes, stackRes, achRes, setRes, sessRes, evRes] = await Promise.all([
      supabase.from('projects').select('*').order('display_order', { ascending: true }),
      supabase.from('stack_technologies').select('*').order('category', { ascending: true }).order('display_order', { ascending: true }),
      supabase.from('achievements').select('*').eq('kind', 'work').order('display_order', { ascending: true }),
      supabase.from('site_settings').select('key, value'),
      supabase.from('visitor_sessions').select('session_id, visitor_id, source, started_at').order('started_at', { ascending: false }).limit(2000),
      supabase.from('analytics_events').select('event_type, target, created_at').order('created_at', { ascending: false }).limit(5000)
    ]);

    if (projRes.data) setProjects(projRes.data as SbProject[]);
    if (stackRes.data) setStackItems(stackRes.data as StackTechnology[]);
    if (achRes.data) setAchievements(achRes.data as SbAchievement[]);

    if (setRes.data) {
      const map: Record<string, unknown> = {};
      for (const r of setRes.data) map[r.key] = r.value;
      setSettings({
        profile: map.profile as SiteSettings['profile'],
        socials: (map.socials as SiteSettings['socials']) || [],
        scenes: map.scenes as SiteSettings['scenes'],
        domains: []
      });
    }

    // Aggregate real analytics from Supabase
    const sessions = sessRes.data || [];
    const events = evRes.data || [];
    const now = Date.now();
    const ms7d = 7 * 86400000;
    const ms30d = 30 * 86400000;

    const uniqueSet = new Set(sessions.map((s) => s.visitor_id));
    const visits7d = sessions.filter((s) => now - new Date(s.started_at).getTime() <= ms7d).length;
    const visits30d = sessions.filter((s) => now - new Date(s.started_at).getTime() <= ms30d).length;
    const whatsappClicks = events.filter((e) => e.event_type === 'whatsapp_click').length;

    const dailyMap = new Map<string, { visits: number; visitors: Set<string> }>();
    for (const s of sessions) {
      const day = s.started_at.slice(0, 10);
      if (!dailyMap.has(day)) dailyMap.set(day, { visits: 0, visitors: new Set() });
      const entry = dailyMap.get(day)!;
      entry.visits += 1;
      entry.visitors.add(s.visitor_id);
    }
    const dailyTraffic = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([day, val]) => ({ day, visits: val.visits, unique_visitors: val.visitors.size }));

    const sourceMap = new Map<string, number>();
    for (const s of sessions) sourceMap.set(s.source, (sourceMap.get(s.source) || 0) + 1);
    const topSources = Array.from(sourceMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([source, visits]) => ({ source, visits }));

    const projMap = new Map<string, number>();
    for (const e of events) {
      if (e.event_type === 'project_view' && e.target) {
        projMap.set(e.target, (projMap.get(e.target) || 0) + 1);
      }
    }
    const topProjects = Array.from(projMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([project, views]) => ({ project, views }));

    setAnalytics({
      totalVisits: sessions.length,
      uniqueVisitors: uniqueSet.size,
      visits7d,
      visits30d,
      whatsappClicks,
      dailyTraffic,
      topSources,
      topProjects,
      sceneViews: []
    });

    // Load storage files across all 4 buckets
    const allFiles: SbStorageFile[] = [];
    for (const bucket of BUCKETS) {
      const { data: list } = await supabase.storage.from(bucket).list('', { limit: 100 });
      for (const f of list || []) {
        if (!f.name || f.name === '.emptyFolderPlaceholder') continue;
        const { data: pub } = supabase.storage.from(bucket).getPublicUrl(f.name);
        allFiles.push({
          bucket,
          name: f.name,
          url: pub.publicUrl,
          kind: f.name.match(/\.(mp4|webm|mov)$/i) ? 'video' : 'image'
        });
      }
    }
    setMedia(allFiles);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        const { data: adminRow } = await supabase
          .from('admin_profiles')
          .select('id, is_active')
          .eq('id', data.session.user.id)
          .single();
        if (adminRow?.is_active) {
          setAuthenticated(true);
          loadAllAdminData();
        }
      }
      setAuthLoading(false);
    });
  }, [loadAllAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      setAuthError('Identifiants administrateur invalides.');
      return;
    }
    const { data: adminRow } = await supabase
      .from('admin_profiles')
      .select('id, is_active')
      .eq('id', data.user.id)
      .single();
    if (!adminRow?.is_active) {
      await supabase.auth.signOut();
      setAuthError('Accès refusé : compte non autorisé.');
      return;
    }
    setAuthenticated(true);
    setPassword('');
    loadAllAdminData();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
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
      live_url: '',
      embeddable: true,
      blocked_reason: '',
      featured: false,
      status: 'published',
      display_order: projects.length + 1
    });
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const skills = projForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean);
    const baseSlug = projForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';

    if (projForm.featured) {
      await supabase.from('projects').update({ featured: false }).neq('id', editingProjectId || '00000000-0000-0000-0000-000000000000');
    }

    const payload = {
      title: projForm.title.trim(),
      category: projForm.category.trim(),
      short_description: projForm.short_description.trim(),
      skills,
      live_url: projForm.live_url.trim(),
      embeddable: projForm.embeddable,
      blocked_reason: projForm.blocked_reason.trim(),
      featured: projForm.featured,
      status: projForm.status,
      display_order: Number(projForm.display_order) || 0
    };

    if (editingProjectId) {
      await supabase.from('projects').update(payload).eq('id', editingProjectId);
      notify('Projet mis à jour dans Supabase.');
    } else {
      await supabase.from('projects').insert({ ...payload, slug: `${baseSlug}-${Date.now().toString(36)}` });
      notify('Projet ajouté dans Supabase.');
    }
    resetProjectForm();
    loadAllAdminData();
  };

  const handleToggleProjectFlag = async (p: SbProject, field: 'featured' | 'status') => {
    if (field === 'featured') {
      await supabase.from('projects').update({ featured: false }).neq('id', p.id);
      await supabase.from('projects').update({ featured: !p.featured }).eq('id', p.id);
    } else {
      const nextStatus = p.status === 'published' ? 'draft' : 'published';
      await supabase.from('projects').update({ status: nextStatus }).eq('id', p.id);
    }
    loadAllAdminData();
  };

  const handleDeleteProject = async (id: string) => {
    await supabase.from('projects').delete().eq('id', id);
    notify('Projet supprimé.');
    loadAllAdminData();
  };

  // Stack CRUD
  const resetStackForm = () => {
    setEditingStackId(null);
    setStackForm({
      name: '',
      category: 'DEVELOPMENT',
      description: '',
      logo_url: '',
      project_slugs: [],
      display_order: stackItems.length + 1,
      status: 'published'
    });
  };

  const handleStackLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStackUploadingLogo(true);
    try {
      const cleanName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error } = await supabase.storage.from('stack-media').upload(cleanName, file, { upsert: false });
      if (!error) {
        const { data } = supabase.storage.from('stack-media').getPublicUrl(cleanName);
        setStackForm((prev) => ({ ...prev, logo_url: data.publicUrl }));
        notify('Logo importé dans stack-media.');
      }
    } finally {
      setStackUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleSaveStack = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: stackForm.name.trim(),
      category: stackForm.category,
      description: stackForm.description.trim(),
      logo_url: stackForm.logo_url.trim(),
      project_slugs: stackForm.project_slugs,
      display_order: Number(stackForm.display_order) || 0,
      status: stackForm.status
    };

    if (editingStackId) {
      await supabase.from('stack_technologies').update(payload).eq('id', editingStackId);
      notify('Technologie mise à jour.');
    } else {
      await supabase.from('stack_technologies').insert(payload);
      notify('Technologie ajoutée.');
    }
    resetStackForm();
    loadAllAdminData();
  };

  const handleToggleStackStatus = async (item: StackTechnology) => {
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    await supabase.from('stack_technologies').update({ status: nextStatus }).eq('id', item.id);
    loadAllAdminData();
  };

  const handleDeleteStack = async (id: string) => {
    await supabase.from('stack_technologies').delete().eq('id', id);
    notify('Technologie supprimée.');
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
      media_urls: [],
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
      kind: 'work',
      title: achForm.title.trim(),
      description: achForm.description.trim(),
      sector: achForm.sector,
      category: achForm.category.trim(),
      verified_results: achForm.verified_results.trim(),
      date_label: achForm.date_label.trim(),
      status: achForm.status,
      media_urls: achForm.media_urls,
      external_links
    };

    if (editingAchId) {
      await supabase.from('achievements').update(payload).eq('id', editingAchId);
      notify('Réalisation mise à jour.');
    } else {
      await supabase.from('achievements').insert(payload);
      notify('Réalisation publiée.');
    }
    resetAchForm();
    loadAllAdminData();
  };

  const handleDeleteAchievement = async (id: string) => {
    await supabase.from('achievements').delete().eq('id', id);
    notify('Réalisation supprimée.');
    loadAllAdminData();
  };

  // Media Upload to Supabase Storage
  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const cleanName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        await supabase.storage.from(selectedBucket).upload(cleanName, file, { upsert: false });
      }
      notify('Média(s) importé(s) dans Supabase Storage.');
      loadAllAdminData();
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteMedia = async (item: SbStorageFile) => {
    await supabase.storage.from(item.bucket).remove([item.name]);
    notify('Fichier supprimé.');
    loadAllAdminData();
  };

  // Settings Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await supabase.from('site_settings').upsert([
      { key: 'profile', value: settings.profile },
      { key: 'socials', value: settings.socials },
      { key: 'scenes', value: settings.scenes }
    ]);
    notify('Paramètres enregistrés dans Supabase.');
    loadAllAdminData();
  };

  if (authLoading) {
    return (
      <div className="admin-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span>Connexion à Supabase...</span>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="admin-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <form onSubmit={handleLogin} className="admin-card" style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--olive)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Lock size={18} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>Back-Office Privé</h1>
              <div style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>Supabase Auth • BITECK DE BONG ETHAN CADE</div>
            </div>
          </div>

          <input
            type="email"
            className="admin-input"
            placeholder="Email administrateur"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            className="admin-input"
            placeholder="Mot de passe"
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
      <header style={{ background: '#fff', borderBottom: '1px solid var(--hairline)', padding: '14px clamp(16px, 4vw, 48px)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <a href="/" className="hud-pill" style={{ height: 34 }}>
            <ArrowLeft size={14} />
            <span>Voir le site</span>
          </a>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
            Studio Admin — Supabase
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

      <nav className="admin-nav-tabs">
        {[
          { id: 'dashboard' as AdminTab, label: 'Dashboard Analytics', icon: <BarChart3 size={15} /> },
          { id: 'projects' as AdminTab, label: 'Projets', icon: <FolderKanban size={15} /> },
          { id: 'stack' as AdminTab, label: 'My Stack', icon: <Layers size={15} /> },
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
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <main style={{ padding: '24px clamp(16px, 4vw, 48px)', maxWidth: 1360, margin: '0 auto' }}>
        {tab === 'dashboard' && analytics && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(190px, 100%), 1fr))', gap: 14 }}>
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
                  Aucune donnée enregistrée pour l’instant.
                </p>
              ) : (
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 150, paddingTop: 10, overflowX: 'auto' }}>
                  {analytics.dailyTraffic.map((d) => (
                    <div key={d.day} style={{ flex: 1, minWidth: 34, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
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

            <div className="admin-grid-2">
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

        {tab === 'projects' && (
          <div className="admin-split">
            <form onSubmit={handleSaveProject} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
                {editingProjectId ? 'Modifier le projet' : 'Ajouter un projet'}
              </h2>
              <input className="admin-input" placeholder="Titre" value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} required />
              <input className="admin-input" placeholder="Catégorie" value={projForm.category} onChange={(e) => setProjForm({ ...projForm, category: e.target.value })} required />
              <input className="admin-input" placeholder="URL (https://...)" value={projForm.live_url} onChange={(e) => setProjForm({ ...projForm, live_url: e.target.value })} required />
              <textarea className="admin-textarea" rows={3} placeholder="Description courte" value={projForm.short_description} onChange={(e) => setProjForm({ ...projForm, short_description: e.target.value })} required />
              <input className="admin-input" placeholder="Compétences (séparées par des virgules)" value={projForm.skillsText} onChange={(e) => setProjForm({ ...projForm, skillsText: e.target.value })} />
              <input className="admin-input" type="number" placeholder="Ordre" value={projForm.display_order} onChange={(e) => setProjForm({ ...projForm, display_order: Number(e.target.value) })} />

              <select className="admin-select" value={projForm.status} onChange={(e) => setProjForm({ ...projForm, status: e.target.value as 'draft' | 'published' | 'archived' })}>
                <option value="published">Publié</option>
                <option value="draft">Brouillon</option>
                <option value="archived">Archivé</option>
              </select>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5 }}>
                <input type="checkbox" checked={projForm.embeddable} onChange={(e) => setProjForm({ ...projForm, embeddable: e.target.checked })} />
                <span>Activer la prévisualisation interactive (iframe)</span>
              </label>

              {!projForm.embeddable && (
                <input className="admin-input" placeholder="Raison si iframe désactivée" value={projForm.blocked_reason} onChange={(e) => setProjForm({ ...projForm, blocked_reason: e.target.value })} />
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5 }}>
                <input type="checkbox" checked={projForm.featured} onChange={(e) => setProjForm({ ...projForm, featured: e.target.checked })} />
                <span>Projet principal</span>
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
                      <div style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>{p.category} • {p.status}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="icon-circle-btn" onClick={() => handleToggleProjectFlag(p, 'featured')}>
                        <Star size={14} color={p.featured ? 'var(--olive)' : 'var(--ink-subtle)'} fill={p.featured ? 'var(--olive)' : 'none'} />
                      </button>
                      <button type="button" className="icon-circle-btn" onClick={() => handleToggleProjectFlag(p, 'status')}>
                        {p.status === 'published' ? <Eye size={14} color="var(--cobalt)" /> : <EyeOff size={14} />}
                      </button>
                      <button
                        type="button"
                        className="icon-circle-btn"
                        onClick={() => {
                          setEditingProjectId(p.id);
                          setProjForm({
                            title: p.title,
                            category: p.category,
                            short_description: p.short_description,
                            skillsText: (p.skills || []).join(', '),
                            live_url: p.live_url,
                            embeddable: p.embeddable,
                            blocked_reason: p.blocked_reason,
                            featured: p.featured,
                            status: p.status,
                            display_order: p.display_order
                          });
                        }}
                      >
                        <SettingsIcon size={14} />
                      </button>
                      <button type="button" className="icon-circle-btn" onClick={() => handleDeleteProject(p.id)}>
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

        {tab === 'stack' && (
          <div className="admin-split">
            <form onSubmit={handleSaveStack} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
                {editingStackId ? 'Modifier la technologie' : 'Ajouter une technologie'}
              </h2>
              <input className="admin-input" placeholder="Nom (ex: React, n8n, Meta Ads)" value={stackForm.name} onChange={(e) => setStackForm({ ...stackForm, name: e.target.value })} required />
              <select className="admin-select" value={stackForm.category} onChange={(e) => setStackForm({ ...stackForm, category: e.target.value as StackCategory })}>
                {STACK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <textarea className="admin-textarea" rows={3} placeholder="Description courte de votre usage" value={stackForm.description} onChange={(e) => setStackForm({ ...stackForm, description: e.target.value })} />

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                <label className="btn-secondary" style={{ minHeight: 38, padding: '0 14px', fontSize: 12.5, cursor: 'pointer' }}>
                  <Upload size={14} />
                  <span>{stackUploadingLogo ? 'Envoi...' : 'Importer un logo'}</span>
                  <input type="file" accept="image/*" onChange={handleStackLogoUpload} style={{ display: 'none' }} />
                </label>
                {stackForm.logo_url && (
                  <img src={stackForm.logo_url} alt="Logo" style={{ height: 32, width: 32, objectFit: 'contain', borderRadius: 6, border: '1px solid var(--hairline)' }} />
                )}
              </div>

              <input className="admin-input" placeholder="Ou URL du logo (optionnel)" value={stackForm.logo_url} onChange={(e) => setStackForm({ ...stackForm, logo_url: e.target.value })} />
              <input className="admin-input" type="number" placeholder="Ordre d'affichage" value={stackForm.display_order} onChange={(e) => setStackForm({ ...stackForm, display_order: Number(e.target.value) })} />

              <select className="admin-select" value={stackForm.status} onChange={(e) => setStackForm({ ...stackForm, status: e.target.value as 'draft' | 'published' | 'archived' })}>
                <option value="published">Publié</option>
                <option value="draft">Masqué (brouillon)</option>
                <option value="archived">Archivé</option>
              </select>

              {projects.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Projets associés :</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {projects.map((proj) => {
                      const selected = stackForm.project_slugs.includes(proj.slug);
                      return (
                        <button
                          key={proj.slug}
                          type="button"
                          onClick={() =>
                            setStackForm({
                              ...stackForm,
                              project_slugs: selected
                                ? stackForm.project_slugs.filter((s) => s !== proj.slug)
                                : [...stackForm.project_slugs, proj.slug]
                            })
                          }
                          style={{
                            padding: '5px 10px',
                            borderRadius: 999,
                            border: selected ? '1px solid var(--cobalt)' : '1px solid var(--hairline-strong)',
                            background: selected ? 'var(--periwinkle-soft)' : '#fff',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          {proj.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                  <Plus size={16} />
                  <span>{editingStackId ? 'Enregistrer' : 'Ajouter'}</span>
                </button>
                {editingStackId && (
                  <button type="button" className="btn-secondary" onClick={resetStackForm}>
                    Annuler
                  </button>
                )}
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {stackItems.map((item) => (
                <div key={item.id} className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {item.logo_url && (
                        <img src={item.logo_url} alt={item.name} style={{ width: 28, height: 28, objectFit: 'contain', borderRadius: 6 }} />
                      )}
                      <div>
                        <strong style={{ fontSize: 15 }}>{item.name}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--cobalt)' }}>{item.category} • {item.status} • Ordre {item.display_order}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="icon-circle-btn" onClick={() => handleToggleStackStatus(item)}>
                        {item.status === 'published' ? <Eye size={14} color="var(--cobalt)" /> : <EyeOff size={14} />}
                      </button>
                      <button
                        type="button"
                        className="icon-circle-btn"
                        onClick={() => {
                          setEditingStackId(item.id);
                          setStackForm({
                            name: item.name,
                            category: item.category,
                            description: item.description,
                            logo_url: item.logo_url,
                            project_slugs: item.project_slugs || [],
                            display_order: item.display_order,
                            status: item.status
                          });
                        }}
                      >
                        <SettingsIcon size={14} />
                      </button>
                      <button type="button" className="icon-circle-btn" onClick={() => handleDeleteStack(item.id)}>
                        <Trash2 size={14} color="#c62828" />
                      </button>
                    </div>
                  </div>
                  {item.description && <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>{item.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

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
              <input className="admin-input" placeholder="Catégorie (optionnelle)" value={achForm.category} onChange={(e) => setAchForm({ ...achForm, category: e.target.value })} />
              <textarea className="admin-textarea" rows={3} placeholder="Description" value={achForm.description} onChange={(e) => setAchForm({ ...achForm, description: e.target.value })} required />
              <input className="admin-input" placeholder="Résultats vérifiés (optionnel)" value={achForm.verified_results} onChange={(e) => setAchForm({ ...achForm, verified_results: e.target.value })} />
              <input className="admin-input" placeholder="Date (optionnelle)" value={achForm.date_label} onChange={(e) => setAchForm({ ...achForm, date_label: e.target.value })} />
              <textarea className="admin-textarea" rows={2} placeholder="Liens externes (Label | https://...)" value={achForm.externalLinksText} onChange={(e) => setAchForm({ ...achForm, externalLinksText: e.target.value })} />

              <select className="admin-select" value={achForm.status} onChange={(e) => setAchForm({ ...achForm, status: e.target.value as 'draft' | 'published' | 'archived' })}>
                <option value="published">Publié</option>
                <option value="draft">Brouillon</option>
                <option value="archived">Archivé</option>
              </select>

              {media.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Associer des médias Storage :</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 120, overflowY: 'auto' }}>
                    {media.map((m) => {
                      const selected = achForm.media_urls.includes(m.url);
                      return (
                        <button
                          key={m.url}
                          type="button"
                          onClick={() =>
                            setAchForm({
                              ...achForm,
                              media_urls: selected ? achForm.media_urls.filter((u) => u !== m.url) : [...achForm.media_urls, m.url]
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
                          {m.name}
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
                  Aucune réalisation enregistrée dans Supabase.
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
                              media_urls: a.media_urls || [],
                              externalLinksText: (a.external_links || []).map((l) => `${l.label} | ${l.url}`).join('\n')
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

        {tab === 'media' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="admin-card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
              <select className="admin-select" style={{ width: 210 }} value={selectedBucket} onChange={(e) => setSelectedBucket(e.target.value)}>
                {BUCKETS.map((b) => (
                  <option key={b} value={b}>Bucket : {b}</option>
                ))}
              </select>

              <label className="btn-primary" style={{ height: 40, padding: '0 18px', cursor: 'pointer' }}>
                <Upload size={15} />
                <span>{uploading ? 'Envoi...' : 'Importer vers Supabase Storage'}</span>
                <input type="file" multiple accept="image/*,video/*" onChange={handleMediaUpload} style={{ display: 'none' }} />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))', gap: 14 }}>
              {media.map((m) => (
                <div key={m.url} className="admin-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ height: 140, borderRadius: 10, overflow: 'hidden', background: '#12151c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {m.kind === 'video' ? (
                      <video src={m.url} controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <img src={m.url} alt={m.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.name}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: 'var(--ink-subtle)' }}>
                    <span>{m.bucket}</span>
                    <button type="button" onClick={() => handleDeleteMedia(m)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#c62828' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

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
                <label style={{ fontSize: 12, fontWeight: 600 }}>Marque</label>
                <input
                  className="admin-input"
                  value={settings.profile.brandName}
                  onChange={(e) => setSettings({ ...settings, profile: { ...settings.profile, brandName: e.target.value } })}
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
              <span>Enregistrer dans Supabase</span>
            </button>
          </form>
        )}
      </main>
    </div>
  );
};
