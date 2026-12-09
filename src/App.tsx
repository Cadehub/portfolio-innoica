import React, { useEffect, useState } from 'react';
import type { PortfolioBootstrap, Project, AchievementItem, SiteSettings, StackTechnology } from './types';
import { PortfolioExperience } from './pages/PortfolioExperience';
import { AdminPanel } from './pages/AdminPanel';
import { supabase } from './lib/supabase';

export const App: React.FC = () => {
  const isAdminRoute = window.location.pathname.startsWith('/admin');
  const [bootstrap, setBootstrap] = useState<PortfolioBootstrap | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAdminRoute) return;

    async function loadFromSupabase() {
      const [settingsRes, servicesRes, stackRes, projectsRes, achievementsRes] = await Promise.all([
        supabase.from('site_settings').select('key, value'),
        supabase
          .from('services')
          .select('*')
          .eq('status', 'published')
          .order('display_order', { ascending: true }),
        supabase
          .from('stack_technologies')
          .select('*')
          .eq('status', 'published')
          .order('display_order', { ascending: true }),
        supabase
          .from('projects')
          .select('*')
          .eq('status', 'published')
          .order('featured', { ascending: false })
          .order('display_order', { ascending: true }),
        supabase
          .from('achievements')
          .select('*')
          .eq('status', 'published')
          .eq('kind', 'work')
          .order('display_order', { ascending: true })
      ]);

      if (settingsRes.error) throw settingsRes.error;
      if (projectsRes.error) throw projectsRes.error;

      const settingsMap: Record<string, unknown> = {};
      for (const row of settingsRes.data || []) {
        settingsMap[row.key] = row.value;
      }

      const settings: SiteSettings = {
        profile: settingsMap.profile as SiteSettings['profile'],
        socials: (settingsMap.socials as SiteSettings['socials']) || [],
        scenes: settingsMap.scenes as SiteSettings['scenes'],
        domains: (servicesRes.data || []).map((s) => ({
          id: s.slug,
          number: s.number_label,
          title: s.title,
          summary: s.summary,
          highlights: Array.isArray(s.highlights) ? s.highlights : []
        }))
      };

      const stack: StackTechnology[] = (stackRes.data || []).map((t) => ({
        id: t.id,
        name: t.name,
        category: t.category,
        description: t.description || '',
        logo_url: t.logo_url || '',
        project_slugs: Array.isArray(t.project_slugs) ? t.project_slugs : [],
        display_order: t.display_order || 0,
        status: t.status
      }));

      const projects: Project[] = (projectsRes.data || []).map((p, idx) => ({
        id: idx + 1,
        slug: p.slug,
        title: p.title,
        category: p.category,
        short_description: p.short_description,
        skills: Array.isArray(p.skills) ? p.skills : [],
        url: p.live_url,
        embeddable: Boolean(p.embeddable),
        blocked_reason: p.blocked_reason || '',
        featured: Boolean(p.featured),
        published: p.status === 'published',
        display_order: p.display_order,
        media_ids: [],
        media: []
      }));

      const achievements: AchievementItem[] = (achievementsRes.data || []).map((a, idx) => ({
        id: idx + 1,
        title: a.title,
        description: a.description,
        sector: a.sector,
        category: a.category || '',
        media_ids: [],
        media: Array.isArray(a.media_urls)
          ? a.media_urls.map((url: string, mIdx: number) => ({
              id: mIdx + 1,
              filename: url,
              original_name: url.split('/').pop() || 'media',
              mime_type: url.match(/\.(mp4|webm)$/i) ? 'video/mp4' : 'image/webp',
              kind: url.match(/\.(mp4|webm)$/i) ? 'video' : 'image',
              size: 0,
              category: a.sector,
              url
            }))
          : [],
        external_links: Array.isArray(a.external_links) ? a.external_links : [],
        verified_results: a.verified_results || '',
        date_label: a.date_label || '',
        status: a.status,
        display_order: a.display_order
      }));

      setBootstrap({ settings, projects, achievements, stack });
    }

    loadFromSupabase().catch((err) => setError(err.message || 'Impossible de charger le portfolio.'));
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
