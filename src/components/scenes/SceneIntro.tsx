import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, MessageCircle, Sparkles } from 'lucide-react';
import type { SiteSettings } from '../../types';

interface SceneIntroProps {
  profile: SiteSettings['profile'];
  pointerOffset: { x: number; y: number };
  onExploreProjects: () => void;
  onWhatsAppClick: (source: string) => void;
}

export const SceneIntro: React.FC<SceneIntroProps> = ({
  profile,
  pointerOffset,
  onExploreProjects,
  onWhatsAppClick
}) => {
  const nameParts = profile.fullName.trim().split(' ');
  const firstLine = nameParts.slice(0, 3).join(' ');
  const secondLine = nameParts.slice(3).join(' ');

  return (
    <div className="intro-grid">
      <div className="intro-copy">
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="intro-title"
        >
          {firstLine}
          {secondLine && <span className="intro-title-accent">{secondLine}</span>}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="intro-tagline"
        >
          « {profile.tagline} »
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="intro-cta-row"
        >
          <button type="button" className="btn-primary btn-cta-arrow" onClick={onExploreProjects}>
            <span>{profile.primaryCtaLabel}</span>
            <ArrowRight size={17} className="cta-arrow-icon" />
          </button>

          <a
            href={profile.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
            onClick={() => onWhatsAppClick('scene_01_intro')}
          >
            <MessageCircle size={17} />
            <span>{profile.secondaryCtaLabel}</span>
          </a>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45, duration: 0.6 }}
          className="intro-hint"
        >
          <Sparkles size={13} color="var(--cobalt)" />
          <span>Molette, flèches clavier ou carte d’exploration</span>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="intro-portrait-stage"
      >
        <div
          className="portrait-halo"
          aria-hidden="true"
          style={{
            transform: `translate3d(${pointerOffset.x * -10}px, ${pointerOffset.y * -6}px, 0)`
          }}
        />
        <img
          src="/assets/images/portrait-cutout.png"
          alt="Biteck De Bong Ethan Cade"
          width={728}
          height={879}
          className="intro-portrait-img"
          style={{
            transform: `translate3d(${pointerOffset.x * 12}px, ${pointerOffset.y * 8}px, 0)`
          }}
        />
      </motion.div>
    </div>
  );
};
