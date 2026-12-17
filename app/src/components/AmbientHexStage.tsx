import React from 'react';
import { motion } from 'framer-motion';

const HEXES = [
  { left: '6%', top: '14%', size: 84, dur: 18, delay: 0, rot: 12 },
  { left: '84%', top: '10%', size: 110, dur: 22, delay: 1.5, rot: -15 },
  { left: '72%', top: '62%', size: 92, dur: 20, delay: 3, rot: 20 },
  { left: '14%', top: '72%', size: 120, dur: 24, delay: 2, rot: -10 },
  { left: '48%', top: '38%', size: 70, dur: 16, delay: 0.8, rot: 8 },
];

export const AmbientHexStage: React.FC = () => (
  <div
    aria-hidden="true"
    style={{
      position: 'fixed',
      inset: 0,
      pointerEvents: 'none',
      overflow: 'hidden',
      zIndex: 0,
    }}
  >
    {HEXES.map((h, i) => (
      <motion.svg
        key={i}
        viewBox="0 0 100 100"
        style={{
          position: 'absolute',
          left: h.left,
          top: h.top,
          width: h.size,
          height: h.size,
          opacity: 0.08,
        }}
        animate={{
          y: [0, -24, 0],
          rotate: [h.rot, h.rot + 18, h.rot],
        }}
        transition={{
          duration: h.dur,
          delay: h.delay,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <polygon
          points="50,4 93,27 93,73 50,96 7,73 7,27"
          fill="none"
          stroke={i % 2 === 0 ? 'var(--gold)' : 'var(--accent)'}
          strokeWidth="4"
        />
      </motion.svg>
    ))}
  </div>
);
