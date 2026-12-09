import React from 'react';
import { Award, CheckCircle2, Compass, Lock, X } from 'lucide-react';
import type { SceneId } from '../types';
import { ACHIEVEMENT_DEFS, type ExplorationState } from '../utils/gamification';

interface ExplorationMapProps {
  isOpen: boolean;
  onClose: () => void;
  scenes: { id: SceneId; number: string; title: string; subtitle: string }[];
  activeScene: SceneId;
  exploration: ExplorationState;
  onNavigate: (id: SceneId) => void;
}

export const ExplorationMap: React.FC<ExplorationMapProps> = ({
  isOpen,
  onClose,
  scenes,
  activeScene,
  exploration,
  onNavigate
}) => {
  if (!isOpen) return null;

  const progressPct = Math.round((exploration.visitedScenes.length / scenes.length) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Carte d'exploration"
      onClick={onClose}
      onWheel={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        background: 'rgba(18, 21, 28, 0.45)',
        backdropFilter: 'blur(8px)',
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
          maxWidth: 860,
          maxHeight: '88dvh',
          overflowY: 'auto',
          background: '#f5f6fa',
          border: '1px solid var(--hairline-strong)',
          borderRadius: 24,
          padding: 'clamp(20px, 3vw, 32px)',
          boxShadow: '0 28px 70px rgba(18, 21, 28, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: 'var(--olive)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Compass size={20} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
                Carte d’Exploration
              </h2>
              <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                Progression : <strong>{progressPct}%</strong> ({exploration.visitedScenes.length}/{scenes.length} scènes)
              </div>
            </div>
          </div>

          <button type="button" className="icon-circle-btn" onClick={onClose} aria-label="Fermer la carte">
            <X size={17} />
          </button>
        </div>

        {/* Scene Spatial Map */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 10
          }}
        >
          {scenes.map((scene) => {
            const visited = exploration.visitedScenes.includes(scene.id);
            const isCurrent = scene.id === activeScene;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => {
                  onNavigate(scene.id);
                  onClose();
                }}
                style={{
                  padding: '14px 14px',
                  borderRadius: 16,
                  border: isCurrent
                    ? '2px solid var(--cobalt)'
                    : visited
                      ? '1px solid var(--olive)'
                      : '1px solid var(--hairline-strong)',
                  background: '#ffffff',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--cobalt)' }}>
                    {scene.number}
                  </span>
                  {visited && <CheckCircle2 size={14} color="var(--olive)" />}
                </div>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ink)' }}>{scene.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>{scene.subtitle}</div>
              </button>
            );
          })}
        </div>

        {/* Achievements */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={17} color="var(--olive)" />
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
              Succès débloqués ({exploration.unlockedAchievements.length}/{ACHIEVEMENT_DEFS.length})
            </h3>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 10
            }}
          >
            {ACHIEVEMENT_DEFS.map((ach) => {
              const unlocked = exploration.unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 14,
                    background: unlocked ? '#ffffff' : 'rgba(255,255,255,0.5)',
                    border: unlocked ? '1px solid var(--olive)' : '1px dashed var(--hairline-strong)',
                    opacity: unlocked ? 1 : 0.68,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--cobalt)' }}>
                      {ach.tag}
                    </span>
                    {unlocked ? <CheckCircle2 size={14} color="var(--olive)" /> : <Lock size={13} color="var(--ink-subtle)" />}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{ach.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.4 }}>{ach.description}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
