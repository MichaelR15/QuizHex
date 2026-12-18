import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ReactionBurst } from '../types';
import { BrandIcon, type BrandIconName } from './BrandIcon';

const WIRE_TO_ICON: Record<string, { icon: BrandIconName; label: string; bg: string }> = {
  '🔥': { icon: 'flame', label: 'FIRE!', bg: '#e21b3c' },
  '⚡': { icon: 'bolt', label: 'CLUTCH!', bg: '#d89e00' },
  '🎉': { icon: 'sparkle', label: 'HYPE!', bg: '#8d4ba4' },
  '👑': { icon: 'crown', label: 'CROWN!', bg: '#d89e00' },
  '👏': { icon: 'star', label: 'GG!', bg: '#26890c' },
  '😱': { icon: 'target', label: 'WHOA!', bg: '#1368ce' },
  '😂': { icon: 'sparkle', label: 'HAHA!', bg: '#1368ce' },
  '💀': { icon: 'shield', label: 'OOF!', bg: '#78362c' },
};

export const FloatingReactions: React.FC<{ reactions: ReactionBurst[] }> = ({ reactions }) => {
  return (
    <div className="fx-reactions" aria-hidden="true">
      <AnimatePresence>
        {reactions.map((r, idx) => {
          const spec = WIRE_TO_ICON[r.emoji] || { icon: 'sparkle', label: 'HYPE!', bg: 'var(--green)' };
          const left = r.x ?? 20 + ((idx * 19 + r.name.length * 13) % 60);
          return (
            <motion.div
              key={r.id}
              className="fx-reaction-item"
              style={{ left: `${left}%` }}
              initial={{ opacity: 0, y: 0, scale: 0.6 }}
              animate={{ opacity: [0, 1, 1, 0], y: -300, scale: [0.7, 1.18, 1.05, 0.9] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.2, ease: 'easeOut' }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 13px',
                  borderRadius: 999,
                  background: spec.bg,
                  color: '#fff',
                  fontFamily: 'Fredoka, sans-serif',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.22)',
                }}
              >
                <BrandIcon name={spec.icon} size={18} />
                <span>{spec.label}</span>
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: 'var(--white)',
                  border: '1px solid var(--line)',
                  color: 'var(--ink)',
                }}
              >
                {r.name}
              </span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
