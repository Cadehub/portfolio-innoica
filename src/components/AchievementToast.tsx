import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award } from 'lucide-react';
import type { AchievementDef } from '../utils/gamification';

interface AchievementToastProps {
  achievement: AchievementDef | null;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({ achievement }) => {
  return (
    <AnimatePresence>
      {achievement && (
        <motion.div
          initial={{ opacity: 0, y: -16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.96 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          style={{
            position: 'fixed',
            top: 82,
            right: 'clamp(16px, 4vw, 56px)',
            zIndex: 50,
            background: '#ffffff',
            border: '1px solid var(--olive)',
            borderRadius: 16,
            padding: '12px 16px',
            boxShadow: '0 16px 36px rgba(18, 21, 28, 0.12)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            maxWidth: 320,
            pointerEvents: 'none'
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: 'rgba(63, 77, 54, 0.12)',
              color: 'var(--olive)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <Award size={18} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--cobalt)', fontWeight: 600 }}>
              SUCCÈS DÉBLOQUÉ • {achievement.tag}
            </div>
            <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ink)' }}>{achievement.title}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
