import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Compass, MessageCircle } from 'lucide-react';
import type { PortfolioBootstrap, SceneId } from '../types';
import { StudioBackdrop } from '../components/StudioBackdrop';
import { SceneIntro } from '../components/scenes/SceneIntro';
import { SceneCraft } from '../components/scenes/SceneCraft';
import { SceneStack } from '../components/scenes/SceneStack';
import { SceneProjects } from '../components/scenes/SceneProjects';
import { SceneAchievements } from '../components/scenes/SceneAchievements';
import { SceneContact } from '../components/scenes/SceneContact';
import { ExplorationMap } from '../components/ExplorationMap';
import { AchievementToast } from '../components/AchievementToast';
import { trackEvent } from '../utils/analytics';
import {
  ACHIEVEMENT_DEFS,
  loadExplorationState,
  saveExplorationState,
  type AchievementDef,
  type ExplorationState
} from '../utils/gamification';

interface PortfolioExperienceProps {
  data: PortfolioBootstrap;
}

export const PortfolioExperience: React.FC<PortfolioExperienceProps> = ({ data }) => {
  const prefersReducedMotion = useReducedMotion();
  const { settings, projects, achievements, stack } = data;

  const scenesMeta = useMemo(
    () => [
      { id: 'intro' as SceneId, number: '01', title: settings.scenes.scene01Title || 'Introduction', subtitle: 'Identité & Vision' },
      { id: 'craft' as SceneId, number: '02', title: settings.scenes.scene02Title || 'Savoir-Faire', subtitle: '4 Domaines clés' },
      { id: 'stack' as SceneId, number: '03', title: 'My Stack', subtitle: 'Écosystème & Outils' },
      { id: 'projects' as SceneId, number: '04', title: settings.scenes.scene03Title || 'Projets', subtitle: 'Previews en direct' },
      { id: 'achievements' as SceneId, number: '05', title: settings.scenes.scene04Title || 'Réalisations', subtitle: 'Cas & Preuves' },
      { id: 'contact' as SceneId, number: '06', title: settings.scenes.scene05Title || 'Contact', subtitle: 'WhatsApp direct' }
    ],
    [settings.scenes]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [activeDomainId, setActiveDomainId] = useState<string>(settings.domains[0]?.id || 'web-dev');
  const [activeProjectSlug, setActiveProjectSlug] = useState<string>(projects[0]?.slug || '');
  const [mapOpen, setMapOpen] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [exploration, setExploration] = useState<ExplorationState>(() => loadExplorationState());
  const [toastAchievement, setToastAchievement] = useState<AchievementDef | null>(null);

  const wheelLockRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const activeScene = scenesMeta[activeIndex].id;

  const unlockAchievement = useCallback((id: string) => {
    setExploration((prev) => {
      if (prev.unlockedAchievements.includes(id)) return prev;
      const next: ExplorationState = {
        ...prev,
        unlockedAchievements: [...prev.unlockedAchievements, id],
        finalUnlocked: prev.finalUnlocked || id === 'full_explorer'
      };
      saveExplorationState(next);
      const def = ACHIEVEMENT_DEFS.find((a) => a.id === id) || null;
      if (def) {
        setToastAchievement(def);
        window.setTimeout(() => {
          setToastAchievement((curr) => (curr?.id === def.id ? null : curr));
        }, 3600);
      }
      return next;
    });
  }, []);

  const navigateToScene = useCallback(
    (targetId: SceneId) => {
      const targetIdx = scenesMeta.findIndex((s) => s.id === targetId);
      if (targetIdx === -1 || targetIdx === activeIndex) return;
      setDirection(targetIdx > activeIndex ? 1 : -1);
      setActiveIndex(targetIdx);
      trackEvent('scene_view', targetId);

      setExploration((prev) => {
        const visited = prev.visitedScenes.includes(targetId)
          ? prev.visitedScenes
          : [...prev.visitedScenes, targetId];
        const allVisited = visited.length >= scenesMeta.length;
        const next: ExplorationState = {
          ...prev,
          visitedScenes: visited,
          finalUnlocked: prev.finalUnlocked || allVisited
        };
        saveExplorationState(next);
        return next;
      });
    },
    [activeIndex, scenesMeta]
  );

  // Trigger full_explorer achievement when all 5 scenes are visited
  useEffect(() => {
    if (exploration.visitedScenes.length >= scenesMeta.length && !exploration.unlockedAchievements.includes('full_explorer')) {
      unlockAchievement('full_explorer');
    }
  }, [exploration.visitedScenes.length, exploration.unlockedAchievements, scenesMeta.length, unlockAchievement]);

  // Initial analytics session
  useEffect(() => {
    trackEvent('session_start', 'intro');
    trackEvent('scene_view', 'intro');
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMapOpen(false);
        return;
      }
      if (mapOpen) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (activeIndex < scenesMeta.length - 1) {
          navigateToScene(scenesMeta[activeIndex + 1].id);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (activeIndex > 0) {
          navigateToScene(scenesMeta[activeIndex - 1].id);
        }
      } else if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (scenesMeta[idx]) navigateToScene(scenesMeta[idx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, mapOpen, navigateToScene, scenesMeta]);

  const isInsideInteractiveScroll = (target: EventTarget | null): boolean => {
    if (!(target instanceof HTMLElement)) return false;
    return Boolean(
      target.closest(
        '[data-no-scene-swipe="true"], [role="tablist"], .craft-detail-panel, .stack-detail-card, .achievements-scroll-area, .preview-stage'
      )
    );
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (mapOpen) return;
    if (isInsideInteractiveScroll(e.target)) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 680) return;
    if (Math.abs(e.deltaY) < 22 && Math.abs(e.deltaX) < 22) return;

    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (delta > 0 && activeIndex < scenesMeta.length - 1) {
      wheelLockRef.current = now;
      navigateToScene(scenesMeta[activeIndex + 1].id);
    } else if (delta < 0 && activeIndex > 0) {
      wheelLockRef.current = now;
      navigateToScene(scenesMeta[activeIndex - 1].id);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isInsideInteractiveScroll(e.target)) {
      touchStartRef.current = null;
      return;
    }
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || mapOpen) return;
    if (isInsideInteractiveScroll(e.target)) {
      touchStartRef.current = null;
      return;
    }
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) < 56 && Math.abs(dy) < 56) return;
    const primaryDelta = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
    if (primaryDelta < 0 && activeIndex < scenesMeta.length - 1) {
      navigateToScene(scenesMeta[activeIndex + 1].id);
    } else if (primaryDelta > 0 && activeIndex > 0) {
      navigateToScene(scenesMeta[activeIndex - 1].id);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse') return;
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    setPointerOffset({ x: nx, y: ny });
  };

  const handleSelectDomain = (id: string) => {
    setActiveDomainId(id);
    setExploration((prev) => {
      if (prev.exploredDomains.includes(id)) return prev;
      const explored = [...prev.exploredDomains, id];
      const next = { ...prev, exploredDomains: explored };
      saveExplorationState(next);
      if (explored.length >= settings.domains.length) {
        window.setTimeout(() => unlockAchievement('craft_explorer'), 120);
      }
      return next;
    });
  };

  const handleProjectInteract = (slug: string) => {
    trackEvent('project_view', slug);
    unlockAchievement('live_inspector');
  };

  const handleEasterEgg = (eggId: string) => {
    setExploration((prev) => {
      if (prev.easterEggs.includes(eggId)) return prev;
      const next = { ...prev, easterEggs: [...prev.easterEggs, eggId] };
      saveExplorationState(next);
      return next;
    });
    unlockAchievement('easter_egg');
  };

  const handleWhatsAppClick = (source: string) => {
    trackEvent('whatsapp_click', source);
  };

  const sceneVariants = prefersReducedMotion
    ? {
        enter: { opacity: 0 },
        center: { opacity: 1 },
        exit: { opacity: 0 }
      }
    : {
        enter: (dir: number) => ({
          opacity: 0,
          x: dir > 0 ? 70 : -70,
          scale: 0.965,
          rotateY: dir > 0 ? 3.5 : -3.5
        }),
        center: {
          opacity: 1,
          x: 0,
          scale: 1,
          rotateY: 0
        },
        exit: (dir: number) => ({
          opacity: 0,
          x: dir > 0 ? -70 : 70,
          scale: 0.975,
          rotateY: dir > 0 ? -3 : 3
        })
      };

  const progressPct = Math.round((exploration.visitedScenes.length / scenesMeta.length) * 100);

  return (
    <div
      className="cinema-viewport"
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onPointerMove={handlePointerMove}
    >
      <StudioBackdrop
        activeScene={activeScene}
        pointerOffset={pointerOffset}
        onEasterEggTrigger={handleEasterEgg}
        easterEggFound={exploration.easterEggs.includes('orbital_node')}
      />

      {/* Top HUD */}
      <header className="hud-header">
        <button
          type="button"
          className="hud-brand"
          onClick={() => navigateToScene('intro')}
          onDoubleClick={() => handleEasterEgg('innoica_mark')}
          aria-label="Retour à l'introduction"
        >
          <img src="/assets/images/innoica-logo.png" alt="INNOICA" className="hud-brand-logo" />
          <span className="hud-brand-divider" />
          <span className="hud-brand-name">{settings.profile.fullName}</span>
        </button>

        <div className="hud-actions">
          <button
            type="button"
            className="hud-pill"
            onClick={() => setMapOpen(true)}
            aria-label="Ouvrir la carte d'exploration"
          >
            <Compass size={15} color="var(--cobalt)" />
            <span>Carte • {progressPct}%</span>
          </button>

          <a
            href={settings.profile.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hud-pill hud-pill-primary"
            onClick={() => handleWhatsAppClick('hud_top')}
          >
            <MessageCircle size={15} />
            <span>WhatsApp</span>
          </a>
        </div>
      </header>

      {/* Main 2.5D Cinema Stage */}
      <main className="cinema-stage">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.section
            key={activeScene}
            custom={direction}
            variants={sceneVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: prefersReducedMotion ? 0.15 : 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="scene-layer"
            aria-label={`Scène ${scenesMeta[activeIndex].number} : ${scenesMeta[activeIndex].title}`}
          >
            {activeScene === 'intro' && (
              <SceneIntro
                profile={settings.profile}
                pointerOffset={pointerOffset}
                onExploreProjects={() => navigateToScene('projects')}
                onWhatsAppClick={handleWhatsAppClick}
              />
            )}

            {activeScene === 'craft' && (
              <SceneCraft
                domains={settings.domains}
                activeDomainId={activeDomainId}
                onSelectDomain={handleSelectDomain}
                onGoToProjects={() => navigateToScene('projects')}
                onWhatsAppClick={handleWhatsAppClick}
                whatsappUrl={settings.profile.whatsappUrl}
              />
            )}

            {activeScene === 'stack' && (
              <SceneStack
                stack={stack}
                projects={projects}
                onOpenProject={(slug) => {
                  setActiveProjectSlug(slug);
                  navigateToScene('projects');
                  handleProjectInteract(slug);
                }}
              />
            )}

            {activeScene === 'projects' && (
              <SceneProjects
                projects={projects}
                activeSlug={activeProjectSlug}
                onSelectProject={(slug) => {
                  setActiveProjectSlug(slug);
                  handleProjectInteract(slug);
                }}
                onPreviewInteract={handleProjectInteract}
              />
            )}

            {activeScene === 'achievements' && (
              <SceneAchievements
                achievements={achievements}
                onInspectAchievement={(item) => trackEvent('achievement_unlocked', String(item.id))}
                onGoToProjects={() => navigateToScene('projects')}
                whatsappUrl={settings.profile.whatsappUrl}
                onWhatsAppClick={handleWhatsAppClick}
              />
            )}

            {activeScene === 'contact' && (
              <SceneContact
                profile={settings.profile}
                socials={settings.socials}
                finalUnlocked={exploration.finalUnlocked}
                onWhatsAppClick={handleWhatsAppClick}
              />
            )}
          </motion.section>
        </AnimatePresence>
      </main>

      {/* Bottom Discrete Scene Navigation */}
      <footer className="hud-footer">
        <nav className="scene-dots" aria-label="Navigation entre les scènes">
          {scenesMeta.map((scene, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={scene.id}
                type="button"
                className={`scene-dot-btn ${isActive ? 'active' : ''}`}
                onClick={() => navigateToScene(scene.id)}
                aria-current={isActive ? 'step' : undefined}
              >
                <span className="scene-dot-indicator" />
                <span>{scene.number}</span>
                <span className="scene-dot-label">{scene.title}</span>
              </button>
            );
          })}
        </nav>

        <div className="scene-arrows">
          <button
            type="button"
            className="icon-circle-btn"
            disabled={activeIndex === 0}
            onClick={() => navigateToScene(scenesMeta[activeIndex - 1].id)}
            aria-label="Scène précédente"
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            className="icon-circle-btn"
            disabled={activeIndex === scenesMeta.length - 1}
            onClick={() => navigateToScene(scenesMeta[activeIndex + 1].id)}
            aria-label="Scène suivante"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </footer>

      <ExplorationMap
        isOpen={mapOpen}
        onClose={() => setMapOpen(false)}
        scenes={scenesMeta}
        activeScene={activeScene}
        exploration={exploration}
        onNavigate={navigateToScene}
      />

      <AchievementToast achievement={toastAchievement} />
    </div>
  );
};
