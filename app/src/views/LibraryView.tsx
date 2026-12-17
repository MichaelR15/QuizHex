import React, { useState } from 'react';
import { Search, Star, Play, Users } from 'lucide-react';
import type { PlayerProfile } from '../types';
import { PACKS } from '../data/catalog';
import { sfx } from '../lib/sfx';

interface LibraryViewProps {
  profile: PlayerProfile;
  onToggleFavourite: (packId: string) => void;
  onPlayPack: (packId: string) => void;
  onHostPackInParty: (packId: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  profile,
  onToggleFavourite,
  onPlayPack,
  onHostPackInParty,
}) => {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState<'all' | 'geo' | 'culture' | 'tech' | 'sport' | 'general' | 'fav'>('all');

  const filtered = PACKS.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      (p.title + ' ' + p.desc).toLowerCase().includes(search.trim().toLowerCase());
    const matchesCat =
      cat === 'all'
        ? true
        : cat === 'fav'
          ? profile.favouritePacks.includes(p.id)
          : p.category === cat;
    return matchesSearch && matchesCat;
  });

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <div className="section-head">
        <div>
          <div className="kicker">QUIZ PACKS</div>
          <h1 style={{ fontSize: '2.1rem' }}>Library</h1>
          <p className="muted">Pick a topic for solo play or load it straight into your party.</p>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            className="field"
            style={{ paddingLeft: 40 }}
            placeholder="Search quiz packs…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {[
          ['all', 'All'],
          ['geo', 'Geography'],
          ['culture', 'Culture'],
          ['tech', 'Science & Tech'],
          ['sport', 'Sport & Gaming'],
          ['fav', 'Favourites'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`btn btn-sm ${cat === id ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              sfx.click();
              setCat(id as typeof cat);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid-3">
        {filtered.map((p) => {
          const fav = profile.favouritePacks.includes(p.id);
          return (
            <article
              key={p.id}
              className="card card-interactive"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 14,
                borderTop: `4px solid ${p.accent}`,
              }}
            >
              <div style={{ display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '1.9rem' }}>{p.icon}</span>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-pressed={fav}
                    aria-label={`Favourite ${p.title}`}
                    onClick={() => {
                      sfx.click();
                      onToggleFavourite(p.id);
                    }}
                    style={{ color: fav ? 'var(--gold)' : 'var(--text-muted)' }}
                  >
                    <Star size={16} fill={fav ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <h3 style={{ fontSize: '1.2rem' }}>{p.title}</h3>
                <p className="muted" style={{ fontSize: '0.88rem' }}>
                  {p.desc}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => {
                    sfx.click();
                    onPlayPack(p.id);
                  }}
                >
                  <Play size={14} /> Play
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    sfx.vote();
                    onHostPackInParty(p.id);
                  }}
                >
                  <Users size={14} /> Party
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
