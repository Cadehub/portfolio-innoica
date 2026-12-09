import React, { useState } from 'react';
import { Monitor, Smartphone, ExternalLink, ShieldAlert, Star, Globe, Info, X, Loader2 } from 'lucide-react';
import type { Project } from '../../types';

interface SceneProjectsProps {
  projects: Project[];
  activeSlug: string;
  onSelectProject: (slug: string) => void;
  onPreviewInteract: (slug: string) => void;
}

export const SceneProjects: React.FC<SceneProjectsProps> = ({
  projects,
  activeSlug,
  onSelectProject,
  onPreviewInteract
}) => {
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const [showMobileInfo, setShowMobileInfo] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const activeProject = projects.find((p) => p.slug === activeSlug) || projects[0];

  if (!activeProject) {
    return (
      <div style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center' }}>
        <span className="eyebrow">03 / RÉALISATIONS</span>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginTop: 10 }}>
          Aucun projet publié pour le moment.
        </h2>
      </div>
    );
  }

  const handleSelect = (slug: string) => {
    if (slug !== activeProject.slug) {
      setIframeLoaded(false);
    }
    onSelectProject(slug);
  };

  const handleViewportSwitch = (mode: 'desktop' | 'mobile') => {
    setViewportMode(mode);
    onPreviewInteract(activeProject.slug);
  };

  return (
    <div className="projects-shell">
      {/* Left Sidebar: Project Selector + Details */}
      <div className="projects-sidebar">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flexShrink: 0, minWidth: 0 }}>
          <div>
            <span className="eyebrow">04 / PROJETS SÉLECTIONNÉS</span>
            <h2
              style={{
                margin: '6px 0 0',
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(1.35rem, 2.2vw, 1.9rem)',
                lineHeight: 1.1
              }}
            >
              Plateformes en production
            </h2>
          </div>

          <div className="project-tabs" role="tablist" aria-label="Projets sélectionnés" data-no-scene-swipe="true">
            {projects.map((proj) => {
              const isActive = proj.slug === activeProject.slug;
              return (
                <button
                  key={proj.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`project-tab-btn ${isActive ? 'active' : ''}`}
                  onClick={() => handleSelect(proj.slug)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: 'var(--ink)' }}>
                      {proj.title}
                    </span>
                    {proj.featured && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 10,
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--olive)',
                          background: 'rgba(63,77,54,0.1)',
                          padding: '2px 7px',
                          borderRadius: 999
                        }}
                      >
                        <Star size={10} /> Principal
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 3 }}>{proj.category}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Project Summary (Desktop) */}
        <div className="project-summary-card">
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
            {activeProject.short_description}
          </p>
          {activeProject.skills.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {activeProject.skills.map((skill) => (
                <span
                  key={skill}
                  style={{
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)',
                    padding: '3px 8px',
                    borderRadius: 6,
                    background: 'var(--bg-studio)',
                    color: 'var(--ink)'
                  }}
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Stage: Real Live Interactive Preview */}
      <div className="preview-stage" onWheel={(e) => e.stopPropagation()}>
        <div className="preview-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div className="browser-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: '#ffffff',
                border: '1px solid var(--hairline)',
                borderRadius: 999,
                padding: '4px 10px',
                minWidth: 0
              }}
            >
              <Globe size={13} color="var(--cobalt)" style={{ flexShrink: 0 }} />
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11.5,
                  color: 'var(--ink-muted)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {activeProject.url.replace(/^https?:\/\//, '')}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              className="mobile-info-toggle"
              onClick={() => setShowMobileInfo((v) => !v)}
              aria-label="Afficher les détails du projet"
              style={{
                height: 30,
                padding: '0 10px',
                borderRadius: 999,
                border: '1px solid var(--hairline-strong)',
                background: showMobileInfo ? 'var(--ink)' : '#ffffff',
                color: showMobileInfo ? '#ffffff' : 'var(--ink)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {showMobileInfo ? <X size={13} /> : <Info size={13} />}
              <span>Infos</span>
            </button>

            {activeProject.embeddable && (
              <div
                className="preview-viewport-toggle"
                style={{
                  background: 'var(--bg-studio)',
                  padding: 3,
                  borderRadius: 999,
                  border: '1px solid var(--hairline)'
                }}
              >
                <button
                  type="button"
                  onClick={() => handleViewportSwitch('desktop')}
                  aria-label="Vue ordinateur"
                  style={{
                    border: 'none',
                    borderRadius: 999,
                    padding: '4px 10px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: viewportMode === 'desktop' ? '#ffffff' : 'transparent',
                    color: viewportMode === 'desktop' ? 'var(--ink)' : 'var(--ink-subtle)'
                  }}
                >
                  <Monitor size={13} />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleViewportSwitch('mobile')}
                  aria-label="Vue mobile"
                  style={{
                    border: 'none',
                    borderRadius: 999,
                    padding: '4px 10px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: viewportMode === 'mobile' ? '#ffffff' : 'transparent',
                    color: viewportMode === 'mobile' ? 'var(--ink)' : 'var(--ink-subtle)'
                  }}
                >
                  <Smartphone size={13} />
                  <span>Mobile</span>
                </button>
              </div>
            )}

            <a
              href={activeProject.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onPreviewInteract(activeProject.slug)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                height: 32,
                padding: '0 12px',
                borderRadius: 999,
                background: 'var(--olive)',
                color: '#ffffff',
                fontSize: 12,
                fontWeight: 600,
                textDecoration: 'none'
              }}
            >
              <span>Ouvrir</span>
              <ExternalLink size={13} />
            </a>
          </div>
        </div>

        <div className="preview-viewport-body" style={{ position: 'relative' }}>
          {showMobileInfo && (
            <div
              style={{
                position: 'absolute',
                inset: 10,
                zIndex: 10,
                background: '#ffffff',
                borderRadius: 14,
                border: '1px solid var(--hairline-strong)',
                padding: 18,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                boxShadow: 'var(--shadow-soft)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>{activeProject.title}</strong>
                <button type="button" className="icon-circle-btn" onClick={() => setShowMobileInfo(false)} aria-label="Fermer">
                  <X size={14} />
                </button>
              </div>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink-muted)' }}>
                {activeProject.short_description}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {activeProject.skills.map((skill) => (
                  <span
                    key={skill}
                    style={{
                      fontSize: 11,
                      fontFamily: 'var(--font-mono)',
                      padding: '4px 9px',
                      borderRadius: 6,
                      background: 'var(--bg-studio)',
                      color: 'var(--ink)'
                    }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {activeProject.embeddable ? (
            <div className={`preview-frame-shell ${viewportMode}`} style={{ position: 'relative' }}>
              {!iframeLoaded && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    background: '#fafbfe',
                    color: 'var(--ink-subtle)',
                    fontSize: 12.5,
                    fontFamily: 'var(--font-mono)',
                    zIndex: 1,
                    pointerEvents: 'none'
                  }}
                >
                  <Loader2 size={20} className="spin-slow" color="var(--cobalt)" />
                  <span>Chargement de la plateforme en direct...</span>
                </div>
              )}
              <iframe
                key={`${activeProject.slug}-${viewportMode}`}
                src={activeProject.url}
                title={`Prévisualisation en direct de ${activeProject.title}`}
                loading="lazy"
                style={{ width: '100%', height: '100%', border: 'none', background: '#ffffff', position: 'relative', zIndex: 2 }}
                onLoad={() => {
                  setIframeLoaded(true);
                  onPreviewInteract(activeProject.slug);
                }}
              />
            </div>
          ) : (
            <div
              style={{
                width: '100%',
                maxWidth: 540,
                background: '#ffffff',
                borderRadius: 20,
                border: '1px solid var(--hairline)',
                padding: 'clamp(18px, 3vw, 32px)',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 12,
                boxShadow: 'var(--shadow-card)',
                overflowY: 'auto',
                maxHeight: '100%'
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: 'var(--periwinkle-soft)',
                  color: 'var(--cobalt)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <ShieldAlert size={22} />
              </div>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
                {activeProject.title} — Accès direct sécurisé
              </h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--ink-muted)' }}>
                {activeProject.blocked_reason ||
                  'Ce site protège son affichage contre l’intégration en iframe via ses en-têtes de sécurité.'}
              </p>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink)' }}>
                {activeProject.short_description}
              </p>
              <a
                href={activeProject.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
                onClick={() => onPreviewInteract(activeProject.slug)}
              >
                <span>Découvrir {activeProject.title} en direct</span>
                <ExternalLink size={16} />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
