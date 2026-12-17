import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Users, Sparkles, ArrowRight, Flame, Compass } from 'lucide-react';
import type { GameModeId, PlayerProfile, RouteId } from '../types';
import { CURATED_MODES } from '../data/catalog';
import { sfx } from '../lib/sfx';

interface HomeViewProps {
  profile: PlayerProfile;
  onStartParty: () => void;
  onJoinCode: (code: string) => void;
  onQuickLaunch: (mode: GameModeId) => void;
  onNavigate: (r: RouteId) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  onStartParty,
  onJoinCode,
  onQuickLaunch,
  onNavigate,
}) => {
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');

  const featured = CURATED_MODES.filter((m) => ['classic', 'conquest', 'interactive'].includes(m.id));

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!/^[A-Z2-9]{6}$/.test(cleaned)) {
      setCodeError('Enter a 6-character room code (e.g. HEX247).');
      sfx.wrong();
      return;
    }
    setCodeError('');
    sfx.click();
    onJoinCode(cleaned);
  };

  return (
    <div style={{ display: 'grid', gap: 28 }}>
      {/* Hero Stage */}
      <motion.section
        className="card"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.25fr) minmax(0, 0.95fr)',
          gap: 24,
          alignItems: 'center',
          padding: 30,
          background:
            'linear-gradient(135deg, rgba(168,85,247,0.22), rgba(251,191,36,0.12) 60%, rgba(236,72,153,0.16))',
        }}
      >
        <div style={{ display: 'grid', gap: 14 }}>
          <div className="kicker">
            <Sparkles size={14} /> PLAY · VOTE · REACT · WIN
          </div>
          <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3.1rem)', lineHeight: 1.06 }}>
            Ready for game night, {profile.name}?
          </h1>
          <p className="muted" style={{ fontSize: '1.03rem', maxWidth: 520 }}>
            One room code for the whole night. Chat, fire off live reactions, vote on the next game
            with animated tie-breakers, and jump straight into full-screen play.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 6 }}>
            <button
              type="button"
              className="btn btn-gold btn-lg"
              onClick={() => {
                sfx.vote();
                onStartParty();
              }}
            >
              <Users size={19} /> Host Party &amp; Vote
            </button>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => {
                sfx.click();
                onQuickLaunch('mix');
              }}
            >
              <Play size={18} /> Quick Party Mix vs Bots
            </button>
          </div>
        </div>

        <div
          className="card"
          style={{
            background: 'var(--bg-1)',
            display: 'grid',
            gap: 12,
            padding: 22,
          }}
        >
          <div className="kicker" style={{ marginBottom: 0 }}>
            JOIN A ROOM
          </div>
          <p className="muted" style={{ fontSize: '0.88rem' }}>
            No prefixes needed — enter any 6-character QuizHex code.
          </p>
          <form onSubmit={handleJoin} style={{ display: 'flex', gap: 8 }}>
            <input
              className="field"
              value={code}
              maxLength={6}
              placeholder="HEX247"
              aria-label="Room code"
              style={{
                fontWeight: 800,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                fontSize: '1.05rem',
              }}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g, ''));
                setCodeError('');
              }}
            />
            <button type="submit" className="btn btn-gold">
              Join
            </button>
          </form>
          {codeError && (
            <p role="alert" style={{ color: 'var(--danger)', fontSize: '0.84rem', fontWeight: 700 }}>
              {codeError}
            </p>
          )}
        </div>
      </motion.section>

      {/* Flagship Pillars */}
      <section>
        <div className="section-head">
          <div>
            <div className="kicker">CURATED PILLARS</div>
            <h2>Jump Straight In</h2>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('games')}
          >
            All modes <ArrowRight size={15} />
          </button>
        </div>
        <div className="grid-3">
          {featured.map((m, idx) => (
            <motion.article
              key={m.id}
              className="card card-interactive"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              style={{
                background: m.gradient,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '2rem' }}>{m.icon}</span>
                  <span
                    style={{
                      fontSize: '0.76rem',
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
              <button
                type="button"
                className={`btn ${m.id === 'conquest' ? 'btn-gold' : 'btn-primary'}`}
                onClick={() => {
                  sfx.click();
                  onQuickLaunch(m.id);
                }}
              >
                <Play size={16} /> Play now
              </button>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Today's Challenges */}
      <section>
        <div className="section-head">
          <div>
            <div className="kicker">DAILY DROPS</div>
            <h2>Today’s Challenges</h2>
          </div>
        </div>
        <div className="grid-2">
          <div
            className="card card-interactive"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              background: 'linear-gradient(135deg, rgba(52,211,153,0.18), rgba(56,189,248,0.1))',
            }}
          >
            <div style={{ display: 'grid', gap: 6 }}>
              <span className="kicker" style={{ marginBottom: 0, color: 'var(--success)' }}>
                <Flame size={14} /> DAILY CHALLENGE
              </span>
              <h3 style={{ fontSize: '1.25rem' }}>Daily Quiz</h3>
              <p className="muted" style={{ fontSize: '0.9rem' }}>
                Timed rounds, crisp flag graphics, instant feedback &amp; full answer review.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => {
                sfx.click();
                onQuickLaunch('daily');
              }}
            >
              Play today
            </button>
          </div>

          <div
            className="card card-interactive"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              background: 'linear-gradient(135deg, rgba(251,191,36,0.18), rgba(168,85,247,0.12))',
            }}
          >
            <div style={{ display: 'grid', gap: 6 }}>
              <span className="kicker" style={{ marginBottom: 0 }}>
                <Compass size={14} /> DAILY BATTLEFIELD
              </span>
              <h3 style={{ fontSize: '1.25rem' }}>Daily Hex Conquest</h3>
              <p className="muted" style={{ fontSize: '0.9rem' }}>
                The Green Kingdom · Conquer territories against Hex Bot &amp; Nova Bot.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                sfx.click();
                onQuickLaunch('conquest');
              }}
            >
              Play map
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
