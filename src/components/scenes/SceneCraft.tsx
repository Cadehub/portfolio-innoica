import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Code2, Cpu, Megaphone, Video, CheckCircle2 } from 'lucide-react';
import type { DomainItem } from '../../types';

interface SceneCraftProps {
  domains: DomainItem[];
  activeDomainId: string;
  onSelectDomain: (id: string) => void;
  onGoToProjects: () => void;
  onWhatsAppClick: (source: string) => void;
  whatsappUrl: string;
}

const DOMAIN_ICONS: Record<string, React.ReactNode> = {
  'web-dev': <Code2 size={20} />,
  automation: <Cpu size={20} />,
  'facebook-ads': <Megaphone size={20} />,
  'content-creation': <Video size={20} />
};

export const SceneCraft: React.FC<SceneCraftProps> = ({
  domains,
  activeDomainId,
  onSelectDomain,
  onGoToProjects,
  onWhatsAppClick,
  whatsappUrl
}) => {
  const activeDomain = domains.find((d) => d.id === activeDomainId) || domains[0];

  if (!activeDomain) return null;

  return (
    <div className="craft-grid">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <span className="eyebrow">02 / SAVOIR-FAIRE</span>
          <h2
            style={{
              margin: '8px 0 0',
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.75rem, 3.2vw, 2.75rem)',
              lineHeight: 1.05,
              letterSpacing: '-0.02em'
            }}
          >
            Quatre leviers pour bâtir et accélérer votre activité.
          </h2>
        </div>

        <div className="craft-index-list" role="tablist" aria-label="Domaines d'activité" data-no-scene-swipe="true">
          {domains.map((domain) => {
            const isActive = domain.id === activeDomain.id;
            return (
              <button
                key={domain.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`craft-index-btn ${isActive ? 'active' : ''}`}
                onClick={() => onSelectDomain(domain.id)}
              >
                <span className="craft-num">{domain.number}</span>
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 15,
                    color: isActive ? 'var(--ink)' : 'var(--ink-muted)',
                    flex: 1
                  }}
                >
                  {domain.title}
                </span>
                <span style={{ color: isActive ? 'var(--olive)' : 'var(--ink-subtle)' }}>
                  {DOMAIN_ICONS[domain.id] || <Code2 size={18} />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeDomain.id}
          initial={{ opacity: 0, x: 18, scale: 0.985 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -14, scale: 0.985 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="craft-detail-panel"
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                fontWeight: 600,
                padding: '5px 12px',
                borderRadius: 999,
                background: 'var(--periwinkle-soft)',
                color: 'var(--cobalt)'
              }}
            >
              DOMAINE {activeDomain.number}
            </span>
            <span style={{ color: 'var(--olive)' }}>
              {DOMAIN_ICONS[activeDomain.id] || <Code2 size={22} />}
            </span>
          </div>

          <h3
            style={{
              margin: 0,
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.45rem, 2.3vw, 2rem)',
              lineHeight: 1.15
            }}
          >
            {activeDomain.title}
          </h3>

          <p
            style={{
              margin: 0,
              fontSize: 15.5,
              lineHeight: 1.65,
              color: 'var(--ink-muted)'
            }}
          >
            {activeDomain.summary}
          </p>

          {activeDomain.highlights && activeDomain.highlights.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: 10,
                paddingTop: 4
              }}
            >
              {activeDomain.highlights.map((item) => (
                <div
                  key={item}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 13.5,
                    fontWeight: 500,
                    color: 'var(--ink)',
                    background: 'var(--bg-studio)',
                    padding: '10px 12px',
                    borderRadius: 12
                  }}
                >
                  <CheckCircle2 size={15} color="var(--olive)" style={{ flexShrink: 0 }} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 6 }}>
            <button type="button" className="btn-primary" onClick={onGoToProjects}>
              <span>Voir les plateformes en direct</span>
              <ArrowRight size={16} />
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
              onClick={() => onWhatsAppClick(`scene_02_${activeDomain.id}`)}
            >
              <span>Discuter de ce besoin</span>
            </a>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
