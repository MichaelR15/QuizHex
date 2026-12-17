import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

const COLORS = ['#fbbf24', '#a855f7', '#ec4899', '#38bdf8', '#34d399', '#fb7185'];

export const ConfettiBurst: React.FC<{ active: boolean }> = ({ active }) => {
  const pieces = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        id: i,
        left: 8 + ((i * 29) % 84),
        delay: (i % 7) * 0.08,
        dur: 2.2 + (i % 5) * 0.35,
        rot: (i % 2 === 0 ? 1 : -1) * (240 + (i % 4) * 90),
        color: COLORS[i % COLORS.length],
        size: 8 + (i % 4) * 3,
      })),
    []
  );

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 85,
        overflow: 'hidden',
      }}
    >
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: -30, opacity: 1, rotate: 0 }}
          animate={{ y: '105vh', opacity: [1, 1, 0], rotate: p.rot }}
          transition={{ duration: p.dur, delay: p.delay, ease: 'easeIn' }}
          style={{
            position: 'absolute',
            left: `${p.left}%`,
            top: 0,
            width: p.size,
            height: p.size * 0.55,
            borderRadius: 3,
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  );
};
