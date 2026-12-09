import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Cpu, Layers, Megaphone, Palette } from 'lucide-react';
import type { Project, StackCategory, StackTechnology } from '../../types';

interface SceneStackProps {
  stack: StackTechnology[];
  projects: Project[];
  onOpenProject: (slug: string) => void;
}

const CATEGORIES: { id: StackCategory; label: string; shortLabel: string; icon: React.ReactNode }[] = [
  { id: 'DEVELOPMENT', label: 'DEVELOPMENT', shortLabel: 'Dev', icon: <Layers size={14} /> },
  { id: 'AUTOMATION & AI', label: 'AUTOMATION & AI', shortLabel: 'Auto & AI', icon: <Cpu size={14} /> },
  { id: 'MARKETING & ADVERTISING', label: 'MARKETING & ADVERTISING', shortLabel: 'Ads', icon: <Megaphone size={14} /> },
  { id: 'CREATIVE & CONTENT', label: 'CREATIVE & CONTENT', shortLabel: 'Créa', icon: <Palette size={14} /> }
];

function getNodePosition(index: number, total: number): { x: number; y: number } {
  if (total === 1) return { x: 50, y: 24 };
  if (total === 2) {
    return index === 0 ? { x: 24, y: 34 } : { x: 76, y: 66 };
  }
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / total;
  const rx = 34;
  const ry = 32;
  return {
    x: 50 + rx * Math.cos(angle),
    y: 50 + ry * Math.sin(angle)
  };
}

export const SceneStack: React.FC<SceneStackProps> = ({ stack, projects, onOpenProject }) => {
  const [activeCategory, setActiveCategory] = useState<StackCategory>('DEVELOPMENT');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const items = useMemo(
    () => stack.filter((t) => t.category === activeCategory),
    [stack, activeCategory]
  );

  const activeTech = useMemo(
    () => items.find((t) => t.id === selectedId) || items[0] || null,
    [items, selectedId]
  );

  const handleCategoryChange = (cat: StackCategory) => {
    setActiveCategory(cat);
    setSelectedId(null);
  };

  const relatedProjects = useMemo(() => {
    if (!activeTech || !Array.isArray(activeTech.project_slugs)) return [];
    return projects.filter((p) => activeTech.project_slugs.includes(p.slug));
  }, [activeTech, projects]);

  return (
    <div className="stack-shell">
      {/* Header + Category Selector */}
      <div className="stack-header">
        <div>
          <span className="eyebrow">03 / MY STACK</span>
          <h2
            style={{
              margin: '6px 0 0',
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.35rem, 2.5vw, 2.15rem)',
              lineHeight: 1.08
            }}
          >
            Écosystème technologique & outils
          </h2>
        </div>

        <div className="stack-cat-tabs" role="tablist" aria-label="Catégories de stack" data-no-scene-swipe="true">
          {CATEGORIES.map((cat) => {
            const isActive = cat.id === activeCategory;
            const count = stack.filter((t) => t.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`stack-cat-btn ${isActive ? 'active' : ''}`}
                onClick={() => handleCategoryChange(cat.id)}
              >
                {cat.icon}
                <span>{cat.label}</span>
                <span className="stack-cat-count">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Constellation + Detail Stage */}
      {items.length === 0 ? (
        <div
          style={{
            background: '#ffffff',
            border: '1px solid var(--hairline)',
            borderRadius: 20,
            padding: 'clamp(24px, 4vw, 44px)',
            maxWidth: 640,
            boxShadow: 'var(--shadow-card)'
          }}
        >
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--cobalt)', marginBottom: 8 }}>
            {activeCategory}
          </div>
          <h3 style={{ margin: '0 0 8px', fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>
            Aucun outil publié dans cette catégorie
          </h3>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--ink-muted)' }}>
            Cet espace n’affiche que des outils confirmés et ajoutés depuis votre panneau administrateur.
          </p>
        </div>
      ) : (
        <div className="stack-stage-grid">
          {/* Spatial Constellation (Desktop/Tablet) + Tactile Nodes (Mobile) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="stack-constellation"
            >
              {/* Desktop/Tablet Orbital SVG Connectors */}
              <svg className="stack-constellation-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <circle cx="50" cy="50" r="33" fill="none" stroke="rgba(142, 159, 248, 0.25)" strokeWidth="0.35" strokeDasharray="1.5 1.5" />
                {items.map((tech, idx) => {
                  const pos = getNodePosition(idx, items.length);
                  const isSel = activeTech?.id === tech.id;
                  return (
                    <line
                      key={tech.id}
                      x1="50"
                      y1="50"
                      x2={pos.x}
                      y2={pos.y}
                      stroke={isSel ? 'rgba(53, 80, 230, 0.7)' : 'rgba(18, 21, 28, 0.12)'}
                      strokeWidth={isSel ? '0.65' : '0.35'}
                    />
                  );
                })}
              </svg>

              {/* Central Hub */}
              <div className="stack-hub-node">
                <span>{CATEGORIES.find((c) => c.id === activeCategory)?.shortLabel}</span>
              </div>

              {/* Orbiting Nodes */}
              <div className="stack-nodes-layer">
                {items.map((tech, idx) => {
                  const pos = getNodePosition(idx, items.length);
                  const isSelected = activeTech?.id === tech.id;
                  return (
                    <button
                      key={tech.id}
                      type="button"
                      className={`stack-node-btn ${isSelected ? 'active' : ''}`}
                      style={{
                        left: `${pos.x}%`,
                        top: `${pos.y}%`
                      }}
                      onClick={() => setSelectedId(tech.id)}
                    >
                      {tech.logo_url ? (
                        <img src={tech.logo_url} alt={tech.name} className="stack-node-logo" />
                      ) : (
                        <span className="stack-node-monogram">{tech.name.slice(0, 2).toUpperCase()}</span>
                      )}
                      <span className="stack-node-name">{tech.name}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Compact Technology Inspection Card */}
          {activeTech && (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTech.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="stack-detail-card"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  {activeTech.logo_url ? (
                    <img
                      src={activeTech.logo_url}
                      alt={activeTech.name}
                      style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 10, background: 'var(--bg-studio)', padding: 6 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: 'var(--olive)',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        fontSize: 15,
                        flexShrink: 0
                      }}
                    >
                      {activeTech.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--cobalt)', fontWeight: 600 }}>
                      {activeTech.category}
                    </div>
                    <h3 style={{ margin: '2px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>
                      {activeTech.name}
                    </h3>
                  </div>
                </div>

                {activeTech.description && (
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--ink-muted)' }}>
                    {activeTech.description}
                  </p>
                )}

                {relatedProjects.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 4 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-subtle)', fontWeight: 600 }}>
                      PROJETS ASSOCIÉS
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {relatedProjects.map((proj) => (
                        <button
                          key={proj.slug}
                          type="button"
                          onClick={() => onOpenProject(proj.slug)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '6px 12px',
                            borderRadius: 999,
                            border: '1px solid var(--hairline-strong)',
                            background: 'var(--bg-studio)',
                            color: 'var(--ink)',
                            fontSize: 12.5,
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          <span>{proj.title}</span>
                          <ArrowUpRight size={13} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      )}
    </div>
  );
};
