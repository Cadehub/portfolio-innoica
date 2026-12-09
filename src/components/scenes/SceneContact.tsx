import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Award, MessageCircle, Phone, Sparkles } from 'lucide-react';
import type { SiteSettings } from '../../types';

interface SceneContactProps {
  profile: SiteSettings['profile'];
  socials: SiteSettings['socials'];
  finalUnlocked: boolean;
  onWhatsAppClick: (source: string) => void;
}

const NEED_OPTIONS = [
  'Site Web / SaaS',
  'Automatisation & IA',
  'Facebook Ads',
  'Création de contenu'
];

export const SceneContact: React.FC<SceneContactProps> = ({
  profile,
  socials,
  finalUnlocked,
  onWhatsAppClick
}) => {
  const [selectedNeed, setSelectedNeed] = useState<string | null>(null);

  const buildWhatsAppUrl = (extra = '') => {
    const base = profile.whatsappUrl.split('?')[0];
    const parts = [
      'Bonjour Ethan, j’ai découvert votre portfolio et je souhaite discuter d’un projet'
    ];
    if (selectedNeed) parts.push(`(Besoin : ${selectedNeed})`);
    if (extra) parts.push(extra);
    return `${base}?text=${encodeURIComponent(parts.join(' ') + '.')}`;
  };

  return (
    <div className="contact-shell">
      <motion.span
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="eyebrow"
      >
        06 / PASSER À L’ACTION
      </motion.span>

      <motion.h2
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.5 }}
        style={{
          margin: 0,
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(1.75rem, 3.8vw, 3.2rem)',
          lineHeight: 1.08,
          letterSpacing: '-0.025em',
          color: 'var(--ink)'
        }}
      >
        « {profile.closingHeadline} »
      </motion.h2>

      {/* Optional 1-click need selector for higher conversion */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
        {NEED_OPTIONS.map((need) => {
          const active = selectedNeed === need;
          return (
            <button
              key={need}
              type="button"
              onClick={() => setSelectedNeed(active ? null : need)}
              style={{
                padding: '7px 14px',
                borderRadius: 999,
                border: active ? '1px solid var(--cobalt)' : '1px solid var(--hairline-strong)',
                background: active ? 'var(--periwinkle-soft)' : 'rgba(255,255,255,0.75)',
                color: active ? 'var(--cobalt)' : 'var(--ink-muted)',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.16s ease'
              }}
            >
              {need}
            </button>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16, duration: 0.5 }}
        style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}
      >
        <a
          href={buildWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary"
          style={{ minHeight: 52, padding: '0 28px', fontSize: 15 }}
          onClick={() => onWhatsAppClick('scene_05_primary')}
        >
          <MessageCircle size={18} />
          <span>{profile.closingCtaLabel}</span>
        </a>

        <a
          href={`tel:${profile.whatsappNumber.replace(/\s+/g, '')}`}
          className="btn-secondary"
          style={{ minHeight: 52, padding: '0 22px' }}
        >
          <Phone size={16} />
          <span>{profile.whatsappNumber}</span>
        </a>
      </motion.div>

      {finalUnlocked && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          style={{
            background: '#ffffff',
            border: '1px solid var(--olive)',
            borderRadius: 18,
            padding: '14px 20px',
            maxWidth: 580,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            boxShadow: 'var(--shadow-card)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--olive)', fontWeight: 700, fontSize: 13 }}>
            <Award size={17} />
            <span>Final Unlock — Parcours 100% exploré</span>
          </div>
          <a
            href={buildWhatsAppUrl('(Exploration complète validée)')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onWhatsAppClick('scene_05_final_unlock')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--cobalt)',
              textDecoration: 'none'
            }}
          >
            <Sparkles size={14} />
            <span>Message prioritaire sur WhatsApp →</span>
          </a>
        </motion.div>
      )}

      <div
        style={{
          marginTop: 8,
          paddingTop: 18,
          borderTop: '1px solid var(--hairline)',
          width: '100%',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          fontSize: 12.5,
          color: 'var(--ink-subtle)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="/assets/images/innoica-logo.png" alt="INNOICA" style={{ height: 18, width: 'auto' }} />
          <span style={{ fontFamily: 'var(--font-mono)' }}>{profile.fullName}</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
          {socials.map((s) => (
            <a
              key={s.label}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--ink-muted)', textDecoration: 'none', fontWeight: 500 }}
            >
              {s.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
