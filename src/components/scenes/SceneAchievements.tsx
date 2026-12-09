import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, CheckCircle, PlayCircle, X } from 'lucide-react';
import type { AchievementItem } from '../../types';

interface SceneAchievementsProps {
  achievements: AchievementItem[];
  onInspectAchievement: (item: AchievementItem) => void;
  onGoToProjects: () => void;
  whatsappUrl: string;
  onWhatsAppClick: (source: string) => void;
}

export const SceneAchievements: React.FC<SceneAchievementsProps> = ({
  achievements,
  onInspectAchievement,
  onGoToProjects,
  whatsappUrl,
  onWhatsAppClick
}) => {
  const [selectedSector, setSelectedSector] = useState<string>('Tous');
  const [modalItem, setModalItem] = useState<AchievementItem | null>(null);

  const availableSectors = useMemo(() => {
    const sectors = Array.from(new Set(achievements.map((a) => a.sector).filter(Boolean)));
    return sectors.length > 0 ? ['Tous', ...sectors] : [];
  }, [achievements]);

  const filtered = useMemo(() => {
    if (selectedSector === 'Tous') return achievements;
    return achievements.filter((a) => a.sector === selectedSector);
  }, [achievements, selectedSector]);

  const openModal = (item: AchievementItem) => {
    setModalItem(item);
    onInspectAchievement(item);
  };

  return (
    <div className="achievements-shell">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <span className="eyebrow">05 / EXPÉRIENCE & RÉALISATIONS</span>
          <h2
            style={{
              margin: '6px 0 0',
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.65rem, 3vw, 2.4rem)',
              lineHeight: 1.08
            }}
          >
            Travaux vérifiés & études de cas
          </h2>
        </div>

        {availableSectors.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} data-no-scene-swipe="true">
            {availableSectors.map((sector) => {
              const active = selectedSector === sector;
              return (
                <button
                  key={sector}
                  type="button"
                  onClick={() => setSelectedSector(sector)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 999,
                    border: active ? '1px solid var(--olive)' : '1px solid var(--hairline-strong)',
                    background: active ? 'var(--olive)' : '#ffffff',
                    color: active ? '#ffffff' : 'var(--ink)',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {sector}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {achievements.length === 0 ? (
        <div
          style={{
            background: '#ffffff',
            border: '1px solid var(--hairline)',
            borderRadius: 22,
            padding: 'clamp(28px, 4vw, 48px)',
            maxWidth: 720,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 14,
            boxShadow: 'var(--shadow-card)'
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11.5,
              color: 'var(--cobalt)',
              background: 'var(--periwinkle-soft)',
              padding: '4px 10px',
              borderRadius: 999
            }}
          >
            Publication dynamique depuis le back-office
          </span>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
            Aucune réalisation additionnelle publiée pour l’instant.
          </h3>
          <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: 'var(--ink-muted)' }}>
            Cet espace accueille uniquement des campagnes, automatisations, contenus et résultats vérifiés ajoutés
            directement depuis l’administration — sans aucune donnée fictive.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
            <button type="button" className="btn-primary" onClick={onGoToProjects}>
              <span>Explorer les 3 plateformes en direct</span>
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
              onClick={() => onWhatsAppClick('scene_04_empty')}
            >
              <span>Discuter d’un cas concret</span>
            </a>
          </div>
        </div>
      ) : (
        <div className="achievements-scroll-area" onWheel={(e) => e.stopPropagation()}>
          {filtered.map((item) => {
            const cover = item.media?.[0];
            return (
              <article key={item.id} className="achievement-card" onClick={() => openModal(item)}>
                {cover && (
                  <div
                    style={{
                      width: '100%',
                      height: 156,
                      borderRadius: 12,
                      overflow: 'hidden',
                      background: 'var(--bg-studio)',
                      position: 'relative'
                    }}
                  >
                    {cover.kind === 'video' ? (
                      <div
                        style={{
                          width: '100%',
                          height: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: '#181c24',
                          color: '#ffffff'
                        }}
                      >
                        <PlayCircle size={36} />
                      </div>
                    ) : (
                      <img
                        src={cover.url}
                        alt={item.title}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11,
                      fontWeight: 600,
                      color: 'var(--cobalt)'
                    }}
                  >
                    {item.sector}
                  </span>
                  {item.date_label && (
                    <span style={{ fontSize: 11, color: 'var(--ink-subtle)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={11} /> {item.date_label}
                    </span>
                  )}
                </div>

                <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.15rem', lineHeight: 1.25 }}>
                  {item.title}
                </h3>

                <p
                  style={{
                    margin: 0,
                    fontSize: 13.5,
                    lineHeight: 1.5,
                    color: 'var(--ink-muted)',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}
                >
                  {item.description}
                </p>

                {item.verified_results && (
                  <div
                    style={{
                      marginTop: 'auto',
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'rgba(63, 77, 54, 0.08)',
                      color: 'var(--olive-deep)',
                      fontSize: 12.5,
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <CheckCircle size={14} />
                    <span>{item.verified_results}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {modalItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setModalItem(null)}
          onWheel={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(18, 21, 28, 0.52)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 740,
              maxHeight: '86dvh',
              overflowY: 'auto',
              background: '#ffffff',
              borderRadius: 22,
              padding: 28,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxShadow: '0 24px 60px rgba(0,0,0,0.22)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <span className="eyebrow">{modalItem.sector}</span>
              <button type="button" className="icon-circle-btn" onClick={() => setModalItem(null)} aria-label="Fermer">
                <X size={16} />
              </button>
            </div>

            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.65rem' }}>{modalItem.title}</h3>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, color: 'var(--ink-muted)' }}>{modalItem.description}</p>

            {modalItem.verified_results && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'rgba(63, 77, 54, 0.09)',
                  color: 'var(--olive-deep)',
                  fontWeight: 600,
                  fontSize: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <CheckCircle size={16} />
                <span>Résultat vérifié : {modalItem.verified_results}</span>
              </div>
            )}

            {modalItem.media && modalItem.media.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                {modalItem.media.map((m) =>
                  m.kind === 'video' ? (
                    <video
                      key={m.id}
                      src={m.url}
                      controls
                      preload="metadata"
                      style={{ width: '100%', borderRadius: 12, background: '#000' }}
                    />
                  ) : (
                    <img
                      key={m.id}
                      src={m.url}
                      alt={m.original_name}
                      style={{ width: '100%', borderRadius: 12, objectFit: 'cover', maxHeight: 280 }}
                    />
                  )
                )}
              </div>
            )}

            {modalItem.external_links && modalItem.external_links.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {modalItem.external_links.map((link, idx) => (
                  <a
                    key={idx}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                  >
                    <span>{link.label || link.url}</span>
                    <ArrowUpRight size={15} />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
