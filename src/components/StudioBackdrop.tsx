import React from 'react';
import type { SceneId } from '../types';

interface StudioBackdropProps {
  activeScene: SceneId;
  pointerOffset: { x: number; y: number };
  onEasterEggTrigger: (id: string) => void;
  easterEggFound: boolean;
}

const ORB_TRANSFORMS: Record<SceneId, { periwinkle: string; blush: string }> = {
  intro: {
    periwinkle: 'translate3d(12vw, 8vh, 0) scale(1)',
    blush: 'translate3d(-8vw, 52vh, 0) scale(1)'
  },
  craft: {
    periwinkle: 'translate3d(-14vw, -6vh, 0) scale(0.9)',
    blush: 'translate3d(58vw, 46vh, 0) scale(1.1)'
  },
  stack: {
    periwinkle: 'translate3d(18vw, -10vh, 0) scale(0.96)',
    blush: 'translate3d(-10vw, 24vh, 0) scale(1.04)'
  },
  projects: {
    periwinkle: 'translate3d(42vw, -12vh, 0) scale(0.82)',
    blush: 'translate3d(-6vw, 38vh, 0) scale(0.95)'
  },
  achievements: {
    periwinkle: 'translate3d(52vw, 34vh, 0) scale(0.95)',
    blush: 'translate3d(4vw, -8vh, 0) scale(1.05)'
  },
  contact: {
    periwinkle: 'translate3d(26vw, 12vh, 0) scale(1.12)',
    blush: 'translate3d(12vw, 44vh, 0) scale(0.9)'
  }
};

export const StudioBackdrop: React.FC<StudioBackdropProps> = ({
  activeScene,
  pointerOffset,
  onEasterEggTrigger,
  easterEggFound
}) => {
  const pos = ORB_TRANSFORMS[activeScene];

  return (
    <div className="studio-backdrop" aria-hidden="true">
      {/* Right Periwinkle Studio Sphere (Image 1 reference) */}
      <div
        className="studio-orb-periwinkle"
        style={{
          right: '-10%',
          top: '6%',
          transform: `${pos.periwinkle} translate3d(${pointerOffset.x * -18}px, ${pointerOffset.y * -14}px, 0)`
        }}
      />

      {/* Bottom-left Warm Blush Ambient Sphere (Image 1 reference) */}
      <div
        className="studio-orb-blush"
        style={{
          left: '-6%',
          bottom: '-8%',
          transform: `${pos.blush} translate3d(${pointerOffset.x * 14}px, ${pointerOffset.y * 12}px, 0)`
        }}
      />

      {/* Orbital Hairlines & Dot Matrix (Image 1 reference) */}
      <svg className="studio-orbit-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        {/* Top-left 6x5 dot matrix */}
        <g fill="#9AA8E8" opacity="0.72">
          {Array.from({ length: 5 }).map((_, row) =>
            Array.from({ length: 6 }).map((__, col) => (
              <circle key={`${row}-${col}`} cx={48 + col * 18} cy={88 + row * 18} r="2.3" />
            ))
          )}
        </g>

        {/* Subtle orbital arc */}
        <circle
          cx="1040"
          cy="480"
          r="520"
          fill="none"
          stroke="rgba(142, 159, 248, 0.28)"
          strokeWidth="1.2"
        />
        <circle
          cx="1040"
          cy="480"
          r="670"
          fill="none"
          stroke="rgba(142, 159, 248, 0.16)"
          strokeWidth="1"
        />

        {/* Interactive Easter Egg orbital node */}
        <g
          style={{ pointerEvents: 'auto', cursor: 'pointer' }}
          onClick={() => onEasterEggTrigger('orbital_node')}
        >
          <circle
            cx="1152"
            cy="126"
            r="14"
            fill="transparent"
          />
          <circle
            cx="1152"
            cy="126"
            r={easterEggFound ? '7' : '5'}
            fill={easterEggFound ? '#3F4D36' : '#9AA8E8'}
            opacity={easterEggFound ? '1' : '0.85'}
          />
        </g>
      </svg>
    </div>
  );
};
