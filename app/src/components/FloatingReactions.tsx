import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ReactionBurst } from '../types';

export const FloatingReactions: React.FC<{ reactions: ReactionBurst[] }> = ({ reactions }) => {
  return (
    <div className="fx-reactions" aria-hidden="true">
      <AnimatePresence>
        {reactions.map((r) => (
          <motion.div
            key={r.id}
            className="fx-reaction-item"
            style={{ left: `${r.x ?? 50}%` }}
            initial={{ opacity: 0, y: 0, scale: 0.5 }}
            animate={{ opacity: [0, 1, 1, 0], y: -320, scale: [0.6, 1.35, 1.1, 0.9] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.1, ease: 'easeOut' }}
          >
            <span style={{ fontSize: '2.2rem', filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.45))' }}>
              {r.emoji}
            </span>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: 999,
                background: 'rgba(17,11,36,0.82)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#fff',
              }}
            >
              {r.name}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
