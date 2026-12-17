import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Users } from 'lucide-react';
import type { GameModeId, GamePillarId } from '../types';
import { CURATED_MODES } from '../data/catalog';
import { sfx } from '../lib/sfx';

interface GamesViewProps {
  onLaunchMode: (mode: GameModeId) => void;
  onStartPartyVote: () => void;
}

const FILTERS: { id: 'all' | GamePillarId; label: string }[] = [
  { id: 'all', label: 'All Pillars' },
  { id: 'classic', label: 'Classic' },
  { id: 'conquest', label: 'Hex Conquest' },
  { id: 'arcade', label: 'Party Arcade' },
  { id: 'interactive', label: 'Interactive Arena' },
  { id: 'daily', label: 'Daily & Solo' },
];

export const GamesView: React.FC<GamesViewProps> = ({ onLaunchMode, onStartPartyVote }) => {
  const [filter, setFilter] = useState<'all' | GamePillarId>('all');
  const visible = CURATED_MODES.filter((m) => filter === 'all' || m.pillar === filter);

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <div className="section-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <div className="kicker">5 CURATED PILLARS</div>
          <h1 style={{ fontSize: '2.1rem' }}>Games</h1>
          <p className="muted">
            Every mode is playable solo against bots or together in a live voting party.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-gold"
          onClick={() => {
            sfx.vote();
            onStartPartyVote();
          }}
        >
          <Users size={17} /> Let the Party Vote
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`btn btn-sm ${filter === f.id ? 'btn-primary' : 'btn-secondary'}`}
            aria-pressed={filter === f.id}
            onClick={() => {
              sfx.click();
              setFilter(f.id);
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid-3">
        {visible.map((m, i) => (
          <motion.article
            key={m.id}
            className="card card-interactive"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            style={{
              background: m.gradient,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '2.1rem' }}>{m.icon}</span>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: 'rgba(0,0,0,0.28)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {m.players}
                </span>
              </div>
              <h3 style={{ fontSize: '1.3rem' }}>{m.name}</h3>
              <p className="muted" style={{ fontSize: '0.92rem' }}>
                {m.tagline}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-gold"
                style={{ flex: 1 }}
                onClick={() => {
                  sfx.click();
                  onLaunchMode(m.id);
                }}
              >
                <Play size={16} /> Play vs Bots
              </button>
            </div>
          </motion.article>
        ))}
      </div>
    </div>
  );
};
