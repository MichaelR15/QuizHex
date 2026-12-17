import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Copy,
  Crown,
  UserPlus,
  RotateCcw,
  Sparkles,
  Play,
  Globe,
  Lock,
  LogOut,
  CheckCircle2,
} from 'lucide-react';
import type { GameModeId, PartyState } from '../types';
import { CONQUEST_MAPS, CURATED_MODES, FRAMES, PACKS } from '../data/catalog';
import { RoomChat } from '../components/RoomChat';
import { sfx } from '../lib/sfx';

interface PartyLobbyViewProps {
  party: PartyState | null;
  onCreateParty: () => void;
  onLeaveParty: () => void;
  onAddBot: () => void;
  onToggleVisibility: () => void;
  onVote: (choiceId: string) => void;
  onLockVote: () => Promise<string | null>;
  onResetVote: () => void;
  onSelectPack: (packId: string) => void;
  onLaunchVotedGame: () => void;
  onSendChat: (text: string) => void;
  onReact: (emoji: string) => void;
  onCopyInvite: () => void;
}

const VOTABLE_MODES = CURATED_MODES.filter((m) => m.votable);

function MiniHexPreview({ tiles }: { tiles: [number, number][] }) {
  const pts = tiles.map(([q, r]) => [Math.sqrt(3) * (q + r / 2), 1.5 * r]);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs) - 1.2;
  const minY = Math.min(...ys) - 1.2;
  const w = Math.max(...xs) - minX + 1.2;
  const h = Math.max(...ys) - minY + 1.2;

  return (
    <svg viewBox={`${minX} ${minY} ${w} ${h}`} style={{ width: 64, height: 48 }}>
      {pts.map(([cx, cy], idx) => {
        const poly = Array.from({ length: 6 }, (_, i) => {
          const a = ((60 * i - 30) * Math.PI) / 180;
          return `${(cx + 0.88 * Math.cos(a)).toFixed(2)},${(cy + 0.88 * Math.sin(a)).toFixed(2)}`;
        }).join(' ');
        return (
          <polygon
            key={idx}
            points={poly}
            fill="rgba(251, 191, 36, 0.28)"
            stroke="var(--gold)"
            strokeWidth="0.16"
          />
        );
      })}
    </svg>
  );
}

export const PartyLobbyView: React.FC<PartyLobbyViewProps> = ({
  party,
  onCreateParty,
  onLeaveParty,
  onAddBot,
  onToggleVisibility,
  onVote,
  onLockVote,
  onResetVote,
  onSelectPack,
  onLaunchVotedGame,
  onSendChat,
  onReact,
  onCopyInvite,
}) => {
  const [rollingId, setRollingId] = useState<string | null>(null);
  const [winnerFlash, setWinnerFlash] = useState<string | null>(null);
  const [isRolling, setIsRolling] = useState(false);

  if (!party) {
    return (
      <motion.div
        className="card"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          maxWidth: 640,
          margin: '32px auto',
          textAlign: 'center',
          display: 'grid',
          gap: 16,
          padding: 36,
          background: 'linear-gradient(135deg, rgba(168,85,247,0.22), rgba(251,191,36,0.12))',
        }}
      >
        <div style={{ fontSize: '3rem' }}>🎉</div>
        <h1 style={{ fontSize: '2.2rem' }}>Start a QuizHex Party</h1>
        <p className="muted" style={{ fontSize: '1rem' }}>
          Get one room code for the entire night. Chat, toss floating reactions, vote together on
          every game with animated tie-breakers, and stay grouped between matches.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 8 }}>
          <button
            type="button"
            className="btn btn-gold btn-lg"
            onClick={() => {
              sfx.vote();
              onCreateParty();
            }}
          >
            <Sparkles size={18} /> Create Party Room
          </button>
        </div>
      </motion.div>
    );
  }

  const { ballot } = party;
  const votedIds = ballot.options.filter((o) => o.count > 0).map((o) => o.id);

  const handleAnimatedLock = async () => {
    if (isRolling || !ballot.canLock) return;
    setIsRolling(true);
    const contenders = votedIds.length ? votedIds : ballot.options.map((o) => o.id);

    // Dramatic spotlight roulette bounce across contenders
    const steps = contenders.length > 1 ? 12 : 6;
    for (let i = 0; i < steps; i++) {
      const pick = contenders[i % contenders.length];
      setRollingId(pick);
      sfx.rouletteTick(i);
      await new Promise((r) => setTimeout(r, 85 + i * 14));
    }

    const winner = await onLockVote();
    setRollingId(null);
    if (winner) {
      setWinnerFlash(winner);
      sfx.winnerFanfare();
      await new Promise((r) => setTimeout(r, 900));
      setWinnerFlash(null);
    }
    setIsRolling(false);
  };

  const winningModeMeta = CURATED_MODES.find((m) => m.id === (ballot.mode as GameModeId));
  const winningMapMeta = CONQUEST_MAPS.find((m) => m.id === ballot.map);
  const pct = ballot.total > 0 ? Math.round((ballot.cast / ballot.total) * 100) : 0;

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Unified Party Header Bar */}
      <section
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          padding: '18px 22px',
          background: 'linear-gradient(135deg, rgba(168,85,247,0.2), rgba(251,191,36,0.1))',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div className="kicker" style={{ marginBottom: 2 }}>
              PARTY ROOM CODE
            </div>
            <div
              className="display-font"
              style={{ fontSize: '2rem', fontWeight: 700, letterSpacing: '0.12em', color: 'var(--gold)' }}
            >
              {party.code}
            </div>
          </div>

          <button type="button" className="btn btn-secondary btn-sm" onClick={onCopyInvite}>
            <Copy size={14} /> Copy Invite
          </button>

          <button type="button" className="btn btn-secondary btn-sm" onClick={onToggleVisibility}>
            {party.visibility === 'public' ? <Globe size={14} /> : <Lock size={14} />}
            {party.visibility === 'public' ? 'Public Room' : 'Private Room'}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {party.players.length < 8 && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                sfx.vote();
                onAddBot();
              }}
            >
              <UserPlus size={15} /> Add Bot Friend
            </button>
          )}
          <button type="button" className="btn btn-danger btn-sm" onClick={onLeaveParty}>
            <LogOut size={14} /> Leave
          </button>
        </div>
      </section>

      {/* Main Split: Voting Stage + Persistent Live Room Chat */}
      <div className="party-grid">
        <div style={{ display: 'grid', gap: 18 }}>
          {/* Live Player Stage */}
          <section className="card" style={{ padding: 18, display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.08rem' }}>
                Players in Room ({party.players.length}{' '}
                {party.players.length === 1 ? 'player' : 'players'})
              </h3>
              <span className="muted" style={{ fontSize: '0.82rem' }}>
                {party.players.length < 2
                  ? 'Add a Bot Friend or invite someone to unlock voting!'
                  : 'Everyone is connected'}
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <AnimatePresence>
                {party.players.map((p) => {
                  const frame = FRAMES.find((f) => f.id === p.frameId) || FRAMES[0];
                  const hasVoted = ballot.options.some((o) => o.voters.some((v) => v.name === p.name));
                  return (
                    <motion.div
                      key={p.id}
                      layout
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 13px',
                        borderRadius: 999,
                        background: 'var(--bg-1)',
                        border: p.isMe ? '1.5px solid var(--gold)' : '1px solid var(--border)',
                      }}
                    >
                      <span
                        className="avatar-badge sm"
                        style={{ borderColor: frame.ring, boxShadow: `0 0 10px ${frame.glow}` }}
                      >
                        {p.avatar}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                        {p.name} {p.isMe && <span className="muted">(You)</span>}
                      </span>
                      {p.host && <Crown size={14} color="var(--gold)" />}
                      {hasVoted && ballot.stage !== 'ready' && (
                        <CheckCircle2 size={15} color="var(--success)" />
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </section>

          {/* Animated Voting Stage */}
          <section className="card" style={{ display: 'grid', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div className="kicker">
                  {ballot.stage === 'mode'
                    ? 'STEP 1 · LIVE MODE VOTE'
                    : ballot.stage === 'map'
                      ? 'STEP 2 · LIVE MAP VOTE'
                      : 'WINNER LOCKED IN!'}
                </div>
                <h2 style={{ fontSize: '1.65rem' }}>
                  {ballot.stage === 'mode'
                    ? 'Vote for the Next Game'
                    : ballot.stage === 'map'
                      ? 'Vote for the Hex Battlefield'
                      : `${winningModeMeta?.name || ballot.mode}${winningMapMeta ? ` · ${winningMapMeta.name}` : ''}`}
                </h2>
              </div>

              {party.host && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={onResetVote}>
                  <RotateCcw size={14} /> New Vote
                </button>
              )}
            </div>

            {(ballot.stage === 'mode' || ballot.stage === 'map') && (
              <>
                {/* Animated Vote Meter */}
                <div style={{ display: 'grid', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 700 }}>
                    <span>
                      {ballot.cast} / {ballot.total}{' '}
                      {ballot.total === 1 ? 'player' : 'players'} voted
                    </span>
                    <span style={{ color: 'var(--gold)' }}>{pct}%</span>
                  </div>
                  <div className="timer-track">
                    <motion.div
                      className="timer-fill"
                      animate={{ width: `${pct}%` }}
                      style={{
                        background:
                          pct === 100
                            ? 'linear-gradient(90deg, var(--success), var(--gold))'
                            : 'linear-gradient(90deg, var(--accent), var(--accent-2))',
                      }}
                    />
                  </div>
                </div>

                {/* Mode or Map Cards with Live Voter Avatar Chips */}
                {ballot.stage === 'mode' ? (
                  <div className="vote-grid">
                    {VOTABLE_MODES.map((m) => {
                      const opt = ballot.options.find((o) => o.id === m.id);
                      const count = opt?.count || 0;
                      const voters = opt?.voters || [];
                      const selected = ballot.mine === m.id;
                      const lit = rollingId === m.id;
                      const won = winnerFlash === m.id;

                      return (
                        <motion.button
                          key={m.id}
                          type="button"
                          layout
                          whileTap={{ scale: 0.97 }}
                          className={`vote-card ${selected ? 'selected' : ''} ${lit ? 'roulette-lit' : ''} ${won ? 'winner-lit' : ''}`}
                          style={{ background: m.gradient }}
                          onClick={() => {
                            sfx.vote();
                            onVote(m.id);
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '1.7rem' }}>{m.icon}</span>
                            <span
                              style={{
                                fontSize: '0.78rem',
                                fontWeight: 800,
                                padding: '3px 9px',
                                borderRadius: 999,
                                background: count > 0 ? 'var(--gold)' : 'rgba(0,0,0,0.3)',
                                color: count > 0 ? '#1b1102' : 'var(--text-muted)',
                              }}
                            >
                              {count} {count === 1 ? 'vote' : 'votes'}
                            </span>
                          </div>
                          <div style={{ fontWeight: 800, fontSize: '1.08rem' }}>{m.name}</div>
                          <div className="muted" style={{ fontSize: '0.8rem', lineHeight: 1.35 }}>
                            {m.tagline}
                          </div>

                          <div className="voter-chips">
                            <AnimatePresence>
                              {voters.map((v) => (
                                <motion.span
                                  key={v.name}
                                  className="voter-chip"
                                  initial={{ opacity: 0, scale: 0.5, y: 6 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.5 }}
                                >
                                  <span>{v.avatar}</span>
                                  <span>{v.name}</span>
                                </motion.span>
                              ))}
                            </AnimatePresence>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="vote-grid">
                    {CONQUEST_MAPS.map((mp) => {
                      const opt = ballot.options.find((o) => o.id === mp.id);
                      const count = opt?.count || 0;
                      const voters = opt?.voters || [];
                      const selected = ballot.mine === mp.id;
                      const lit = rollingId === mp.id;
                      const won = winnerFlash === mp.id;

                      return (
                        <motion.button
                          key={mp.id}
                          type="button"
                          layout
                          whileTap={{ scale: 0.97 }}
                          className={`vote-card ${selected ? 'selected' : ''} ${lit ? 'roulette-lit' : ''} ${won ? 'winner-lit' : ''}`}
                          onClick={() => {
                            sfx.vote();
                            onVote(mp.id);
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <MiniHexPreview tiles={mp.tiles} />
                            <span
                              style={{
                                fontSize: '0.78rem',
                                fontWeight: 800,
                                padding: '3px 9px',
                                borderRadius: 999,
                                background: count > 0 ? 'var(--gold)' : 'rgba(0,0,0,0.3)',
                                color: count > 0 ? '#1b1102' : 'var(--text-muted)',
                              }}
                            >
                              {count} {count === 1 ? 'vote' : 'votes'}
                            </span>
                          </div>
                          <div style={{ fontWeight: 800, fontSize: '1.08rem' }}>{mp.name}</div>
                          <div className="muted" style={{ fontSize: '0.8rem' }}>
                            {mp.region} · {mp.tiles.length} hex tiles
                          </div>
                          <div className="voter-chips">
                            {voters.map((v) => (
                              <span key={v.name} className="voter-chip">
                                {v.avatar} {v.name}
                              </span>
                            ))}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {/* Lock Vote CTA */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <p className="muted" style={{ fontSize: '0.86rem' }}>
                    {party.players.length < 2
                      ? 'Tip: Click “Add Bot Friend” above to test multi-player voting & tie-breakers!'
                      : !ballot.canLock
                        ? 'Waiting for everyone to pick a card…'
                        : 'All votes are in! Ties trigger the spotlight roulette.'}
                  </p>
                  <button
                    type="button"
                    className="btn btn-gold btn-lg"
                    disabled={!ballot.canLock || isRolling}
                    onClick={handleAnimatedLock}
                  >
                    <Sparkles size={18} />
                    {isRolling
                      ? 'Rolling winner…'
                      : ballot.stage === 'map'
                        ? 'Lock Map & Reveal'
                        : 'Lock Vote & Reveal'}
                  </button>
                </div>
              </>
            )}

            {/* Ready to Launch Stage */}
            {ballot.stage === 'ready' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{ display: 'grid', gap: 18 }}
              >
                {ballot.lastTie && ballot.lastTie.length > 1 && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 14,
                      background: 'rgba(251,191,36,0.16)',
                      border: '1px solid var(--border-strong)',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                    }}
                  >
                    🎰 Tie-breaker roulette settled a {ballot.lastTie.length}-way tie!
                  </div>
                )}

                {ballot.mode !== 'interactive' && (
                  <div style={{ display: 'grid', gap: 10 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>Choose Quiz Pack</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {PACKS.slice(0, 8).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className={`btn btn-sm ${party.selectedPack === p.id ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => {
                            sfx.click();
                            onSelectPack(p.id);
                          }}
                        >
                          {p.icon} {p.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-gold btn-lg"
                    onClick={() => {
                      sfx.winnerFanfare();
                      onLaunchVotedGame();
                    }}
                  >
                    <Play size={18} /> Launch Everyone Into Game!
                  </button>
                </div>
              </motion.div>
            )}
          </section>
        </div>

        {/* Persistent Room Chat + Floating Quick Emotes */}
        <RoomChat messages={party.chat} onSend={onSendChat} onReact={onReact} title="Party Chat" />
      </div>
    </div>
  );
};
