import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Coins, RotateCcw, Users, ChevronDown, ChevronUp, CheckCircle2, XCircle } from 'lucide-react';
import type { MatchSummary } from '../types';
import { CURATED_MODES, FRAMES } from '../data/catalog';
import { ConfettiBurst } from '../components/ConfettiBurst';

interface PodiumViewProps {
  summary: MatchSummary;
  fromParty?: boolean;
  onPlayAgain: () => void;
  onReturnParty: () => void;
  onReturnHome: () => void;
}

export const PodiumView: React.FC<PodiumViewProps> = ({
  summary,
  fromParty,
  onPlayAgain,
  onReturnParty,
  onReturnHome,
}) => {
  const [showReview, setShowReview] = useState(false);
  const modeMeta = CURATED_MODES.find((m) => m.id === summary.mode);
  const top3 = summary.standings.slice(0, 3);

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', display: 'grid', gap: 22 }}>
      <ConfettiBurst active={summary.won} />
      <motion.section
        className="card"
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        style={{
          textAlign: 'center',
          display: 'grid',
          gap: 18,
          padding: 32,
          background: summary.won
            ? 'linear-gradient(135deg, rgba(251,191,36,0.22), rgba(168,85,247,0.2))'
            : 'linear-gradient(135deg, rgba(168,85,247,0.18), rgba(56,189,248,0.12))',
        }}
      >
        <div className="kicker" style={{ justifyContent: 'center' }}>
          <Trophy size={15} /> {modeMeta?.name || summary.mode} · MATCH COMPLETE
        </div>
        <h1 style={{ fontSize: '2.5rem' }}>
          {summary.won ? 'Victory! 🏆' : 'Great Match! 🎉'}
        </h1>

        {/* Animated Rising Podium */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-end',
            gap: 16,
            marginTop: 12,
            minHeight: 190,
          }}
        >
          {[top3[1], top3[0], top3[2]].map((p, visualIdx) => {
            if (!p) return null;
            const rank = visualIdx === 1 ? 1 : visualIdx === 0 ? 2 : 3;
            const height = rank === 1 ? 136 : rank === 2 ? 104 : 82;
            const frame = FRAMES.find((f) => f.id === p.frameId) || FRAMES[0];
            return (
              <motion.div
                key={p.name}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: rank * 0.12, type: 'spring', stiffness: 200 }}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, width: 130 }}
              >
                <span
                  className="avatar-badge"
                  style={{ borderColor: frame.ring, boxShadow: `0 0 18px ${frame.glow}` }}
                >
                  {p.avatar}
                </span>
                <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>
                  {p.name} {p.isMe && <span style={{ color: 'var(--gold)' }}>(You)</span>}
                </div>
                <div
                  style={{
                    width: '100%',
                    height,
                    borderRadius: '16px 16px 6px 6px',
                    background:
                      rank === 1
                        ? 'linear-gradient(180deg, var(--gold), #b45309)'
                        : rank === 2
                          ? 'linear-gradient(180deg, #cbd5e1, #64748b)'
                          : 'linear-gradient(180deg, #fdba74, #9a3412)',
                    color: '#140c1f',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    fontWeight: 800,
                    boxShadow: '0 10px 24px rgba(0,0,0,0.35)',
                  }}
                >
                  <span style={{ fontSize: '1.5rem' }}>#{rank}</span>
                  <span style={{ fontSize: '0.9rem' }}>{p.score.toLocaleString()} pts</span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Rewards & Metrics */}
        <div className="grid-3" style={{ maxWidth: 560, margin: '8px auto 0', width: '100%' }}>
          <div className="card" style={{ padding: 12, background: 'var(--bg-1)' }}>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--gold)' }}>
              +{summary.coinsEarned}
            </div>
            <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              <Coins size={12} style={{ verticalAlign: 'middle' }} /> Hex Coins
            </div>
          </div>
          <div className="card" style={{ padding: 12, background: 'var(--bg-1)' }}>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--success)' }}>
              {summary.correct} / {summary.total}
            </div>
            <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              Correct
            </div>
          </div>
          <div className="card" style={{ padding: 12, background: 'var(--bg-1)' }}>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--info)' }}>
              +{summary.xpEarned} XP
            </div>
            <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              Career XP
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
          <button type="button" className="btn btn-gold btn-lg" onClick={onPlayAgain}>
            <RotateCcw size={17} /> Play Again
          </button>
          {fromParty && (
            <button type="button" className="btn btn-primary btn-lg" onClick={onReturnParty}>
              <Users size={17} /> Back to Party Vote
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-lg" onClick={onReturnHome}>
            Home
          </button>
        </div>
      </motion.section>

      {/* Full Per-Question Breakdown (fixes the 1-line stubbed Detailed Results bug!) */}
      {summary.review.length > 0 && (
        <section className="card" style={{ display: 'grid', gap: 14 }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ justifyContent: 'space-between', width: '100%' }}
            onClick={() => setShowReview((v) => !v)}
          >
            <span>Question-by-Question Review ({summary.review.length} rounds)</span>
            {showReview ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {showReview && (
            <div style={{ display: 'grid', gap: 10 }}>
              {summary.review.map((r, i) => (
                <div
                  key={i}
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: 'var(--bg-1)',
                    border: `1px solid ${r.correct ? 'rgba(52,211,153,0.4)' : 'rgba(251,113,133,0.4)'}`,
                    display: 'grid',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
                    {r.correct ? (
                      <CheckCircle2 size={17} color="var(--success)" />
                    ) : (
                      <XCircle size={17} color="var(--danger)" />
                    )}
                    <span>
                      Q{i + 1}: {r.prompt}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: '0.86rem' }}>
                    Your answer: <strong style={{ color: 'var(--text)' }}>{r.chosen}</strong> ·
                    Correct: <strong style={{ color: 'var(--success)' }}>{r.answer}</strong>
                  </div>
                  {r.note && (
                    <div className="muted" style={{ fontSize: '0.82rem' }}>
                      {r.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
