import React from 'react';
import { Coins, Trophy, Sparkles, Check, Lock } from 'lucide-react';
import type { PlayerProfile } from '../types';
import { AVATARS, FRAMES, TITLES } from '../data/catalog';
import { sfx } from '../lib/sfx';

interface ProfileViewProps {
  profile: PlayerProfile;
  onUpdate: (patch: Partial<PlayerProfile>) => void;
  onBuyOrEquipFrame: (frameId: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onUpdate,
  onBuyOrEquipFrame,
}) => {
  const activeFrame = FRAMES.find((f) => f.id === profile.frameId) || FRAMES[0];
  const level = Math.floor(profile.xp / 250) + 1;
  const accuracy =
    profile.totalAnswered > 0
      ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100)
      : 0;

  const spark = profile.recentAccuracy.length ? profile.recentAccuracy : [65, 72, 80, 78, 90];

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      {/* Identity & Real Stats */}
      <section
        className="card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)',
          gap: 24,
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            className="avatar-badge lg"
            style={{
              borderColor: activeFrame.ring,
              boxShadow: `0 0 24px ${activeFrame.glow}`,
            }}
          >
            {profile.avatar}
          </div>
          <div style={{ display: 'grid', gap: 4 }}>
            <div className="kicker" style={{ marginBottom: 0 }}>
              {profile.title} · LEVEL {level}
            </div>
            <h1 style={{ fontSize: '2rem' }}>{profile.name}</h1>
            <p className="muted" style={{ fontSize: '0.9rem' }}>
              Your avatar, frame, and title appear live in Party Lobbies, Room Chat, and Podiums.
            </p>
          </div>
        </div>

        <div className="grid-3" style={{ gap: 12 }}>
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              background: 'var(--surface-soft)',
              border: '1px solid var(--border)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--gold)' }}>
              {profile.coins.toLocaleString()}
            </div>
            <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              Hex Coins
            </div>
          </div>
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              background: 'var(--surface-soft)',
              border: '1px solid var(--border)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>
              {profile.wins}/{profile.gamesPlayed}
            </div>
            <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              Wins / Games
            </div>
          </div>
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              background: 'var(--surface-soft)',
              border: '1px solid var(--border)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--success)' }}>
              {profile.totalAnswered > 0 ? `${accuracy}%` : '—'}
            </div>
            <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              Accuracy
            </div>
          </div>
        </div>
      </section>

      {/* Cosmetics Locker (Shop + Equip Unified!) */}
      <section className="card" style={{ display: 'grid', gap: 18 }}>
        <div className="section-head" style={{ marginBottom: 0 }}>
          <div>
            <div className="kicker">
              <Sparkles size={14} /> COSMETICS LOCKER &amp; HEX SHOP
            </div>
            <h2>Avatar Frames</h2>
          </div>
          <span className="chip chip-gold">
            <Coins size={15} /> {profile.coins.toLocaleString()} Coins
          </span>
        </div>

        <div className="grid-3">
          {FRAMES.map((f) => {
            const owned = profile.unlockedFrames.includes(f.id);
            const equipped = profile.frameId === f.id;
            const canAfford = profile.coins >= f.cost;
            return (
              <div
                key={f.id}
                style={{
                  padding: 16,
                  borderRadius: 18,
                  background: 'var(--bg-1)',
                  border: equipped ? `2px solid ${f.ring}` : '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span
                    className="avatar-badge"
                    style={{ borderColor: f.ring, boxShadow: `0 0 14px ${f.glow}` }}
                  >
                    {profile.avatar}
                  </span>
                  <div>
                    <div style={{ fontWeight: 800 }}>{f.name}</div>
                    <div className="muted" style={{ fontSize: '0.8rem' }}>
                      {owned ? 'Owned' : `${f.cost} Coins`}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${equipped ? 'btn-secondary' : owned ? 'btn-primary' : 'btn-gold'}`}
                  disabled={!owned && !canAfford}
                  onClick={() => onBuyOrEquipFrame(f.id)}
                >
                  {equipped ? (
                    <>
                      <Check size={14} /> Equipped
                    </>
                  ) : owned ? (
                    'Equip'
                  ) : (
                    <>
                      <Lock size={13} /> Unlock
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="grid-2">
          <div>
            <div style={{ fontWeight: 800, marginBottom: 10 }}>Pick Avatar</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => {
                    sfx.click();
                    onUpdate({ avatar: av });
                  }}
                  style={{
                    width: 44,
                    height: 44,
                    fontSize: '1.35rem',
                    borderRadius: 12,
                    border: profile.avatar === av ? '2px solid var(--gold)' : '1px solid var(--border)',
                    background: profile.avatar === av ? 'rgba(251,191,36,0.18)' : 'var(--bg-1)',
                    cursor: 'pointer',
                  }}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 800, marginBottom: 10 }}>Player Title</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {TITLES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`btn btn-sm ${profile.title === t ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    sfx.click();
                    onUpdate({ title: t });
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Working Recent Accuracy Sparkline Chart (Fixes the blank purple rectangle bug!) */}
      <section className="card" style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={18} color="var(--gold)" />
            <h3>Recent Match Accuracy</h3>
          </div>
          <span className="muted" style={{ fontSize: '0.84rem' }}>
            {profile.recentAccuracy.length
              ? `Last ${profile.recentAccuracy.length} matches`
              : 'Sample trend — play a match to record yours'}
          </span>
        </div>
        <svg viewBox="0 0 420 110" style={{ width: '100%', height: 110, overflow: 'visible' }}>
          {[25, 50, 75, 100].map((v) => {
            const y = 100 - v * 0.85;
            return (
              <g key={v}>
                <line x1="28" y1={y} x2="410" y2={y} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4" />
                <text x="0" y={y + 4} fill="var(--text-muted)" fontSize="10">
                  {v}%
                </text>
              </g>
            );
          })}
          <polyline
            fill="none"
            stroke="var(--gold)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={spark
              .map((v, i) => {
                const x = 40 + (i * 355) / Math.max(1, spark.length - 1);
                const y = 100 - v * 0.85;
                return `${x},${y}`;
              })
              .join(' ')}
          />
          {spark.map((v, i) => {
            const x = 40 + (i * 355) / Math.max(1, spark.length - 1);
            const y = 100 - v * 0.85;
            return (
              <circle key={i} cx={x} cy={y} r="5" fill="var(--accent)" stroke="var(--gold)" strokeWidth="2" />
            );
          })}
        </svg>
      </section>
    </div>
  );
};
