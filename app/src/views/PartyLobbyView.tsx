import React, { useEffect, useMemo, useState } from 'react';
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
  Shuffle,
  Bell,
  Zap,
  Timer,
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

function LiveHexShowcase({ tiles, lit }: { tiles: [number, number][]; lit?: boolean }) {
  const pts = tiles.map(([q, r]) => [Math.sqrt(3) * (q + r / 2), 1.5 * r]);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs) - 1.2;
  const minY = Math.min(...ys) - 1.2;
  const w = Math.max(...xs) - minX + 1.2;
  const h = Math.max(...ys) - minY + 1.2;

  return (
    <svg viewBox={`${minX} ${minY} ${w} ${h}`} style={{ width: '100%', height: 108 }}>
      {pts.map(([cx, cy], idx) => {
        const poly = Array.from({ length: 6 }, (_, i) => {
          const a = ((60 * i - 30) * Math.PI) / 180;
          return `${(cx + 0.88 * Math.cos(a)).toFixed(2)},${(cy + 0.88 * Math.sin(a)).toFixed(2)}`;
        }).join(' ');
        const accentFill =
          idx === 0
            ? 'rgba(168,85,247,0.65)'
            : idx === pts.length - 1
              ? 'rgba(251,113,133,0.65)'
              : lit
                ? 'rgba(251,191,36,0.42)'
                : 'rgba(251,191,36,0.22)';
        return (
          <polygon
            key={idx}
            points={poly}
            fill={accentFill}
            stroke="var(--gold)"
            strokeWidth="0.14"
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
  const [slateSeed, setSlateSeed] = useState(0);
  const [showAllModes, setShowAllModes] = useState(false);
  const [hypeCombo, setHypeCombo] = useState(0);
  const [voteCountdown, setVoteCountdown] = useState(18);

  // Curated 3-card Mario-Kart-style Showdown slate (+ Wildcard) so players never stare at 20 dull chips!
  const featuredModes = useMemo(() => {
    if (showAllModes) return VOTABLE_MODES;
    const rotated = [...VOTABLE_MODES.slice(slateSeed % VOTABLE_MODES.length), ...VOTABLE_MODES.slice(0, slateSeed % VOTABLE_MODES.length)];
    // Always include any mode that already has votes so no voter chip is hidden
    const voted = new Set(party?.ballot.options.filter((o) => o.count > 0).map((o) => o.id) || []);
    const picked = [...VOTABLE_MODES.filter((m) => voted.has(m.id))];
    for (const m of rotated) {
      if (picked.length >= 4) break;
      if (!picked.some((x) => x.id === m.id)) picked.push(m);
    }
    return picked.slice(0, 4);
  }, [slateSeed, showAllModes, party?.ballot.options]);

  // Live lobby countdown timer when 2+ players are voting
  useEffect(() => {
    if (!party || isRolling || party.players.length < 2) {
      setVoteCountdown(18);
      return;
    }
    if (party.ballot.stage !== 'mode' && party.ballot.stage !== 'map') return;
    if (voteCountdown <= 0) {
      if (party.ballot.canLock) {
        void handleAnimatedLock();
      } else {
        setVoteCountdown(18);
      }
      return;
    }
    const id = setTimeout(() => setVoteCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [party?.ballot.stage, party?.ballot.round, party?.players.length, voteCountdown, isRolling]);

  useEffect(() => {
    setVoteCountdown(18);
  }, [party?.ballot.round, party?.ballot.stage]);

  if (!party) {
    return (
      <motion.div
        className="card"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          maxWidth: 660,
          margin: '32px auto',
          textAlign: 'center',
          display: 'grid',
          gap: 16,
          padding: 40,
          background: 'linear-gradient(135deg, rgba(168,85,247,0.26), rgba(251,191,36,0.14))',
        }}
      >
        <motion.div
          animate={{ rotate: [0, -8, 8, 0] }}
          transition={{ duration: 2.4, repeat: Infinity }}
          style={{ fontSize: '3.4rem' }}
        >
          🎪
        </motion.div>
        <h1 style={{ fontSize: '2.4rem' }}>Open the Party Stage</h1>
        <p className="muted" style={{ fontSize: '1.02rem' }}>
          One room code for the entire night. Pick from big illustrated showdown cards, smash the
          hype button while waiting, watch the spotlight roulette break ties, and dive straight into play.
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

  async function handleAnimatedLock() {
    if (isRolling || !ballot.canLock) return;
    setIsRolling(true);
    const contenders = votedIds.length ? votedIds : ballot.options.map((o) => o.id);

    const steps = contenders.length > 1 ? 14 : 6;
    for (let i = 0; i < steps; i++) {
      const pick = contenders[i % contenders.length];
      setRollingId(pick);
      sfx.rouletteTick(i);
      await new Promise((r) => setTimeout(r, 75 + i * 14));
    }

    const winner = await onLockVote();
    setRollingId(null);
    if (winner) {
      setWinnerFlash(winner);
      sfx.winnerFanfare();
      await new Promise((r) => setTimeout(r, 950));
      setWinnerFlash(null);
    }
    setIsRolling(false);
  }

  const handleWildcardVote = () => {
    const pool = ballot.stage === 'map' ? CONQUEST_MAPS.map((m) => m.id) : VOTABLE_MODES.map((m) => m.id);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    sfx.vote();
    onVote(pick);
    onReact('🎲');
  };

  const handleHypeTap = () => {
    const next = hypeCombo + 1;
    setHypeCombo(next);
    sfx.correct(Math.min(next, 6));
    if (next % 5 === 0) {
      onReact(next % 10 === 0 ? '🔥' : '⚡');
    }
  };

  const handleNudge = () => {
    sfx.emote();
    onSendChat('🔔 Nudge! Lock those votes in!');
    onReact('⚡');
  };

  const winningModeMeta = CURATED_MODES.find((m) => m.id === (ballot.mode as GameModeId));
  const winningMapMeta = CONQUEST_MAPS.find((m) => m.id === ballot.map);
  const pct = ballot.total > 0 ? Math.round((ballot.cast / ballot.total) * 100) : 0;

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Stage Banner */}
      <section
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          padding: '18px 22px',
          background: 'linear-gradient(135deg, rgba(168,85,247,0.24), rgba(251,191,36,0.12))',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div className="kicker" style={{ marginBottom: 2 }}>
              PARTY STAGE CODE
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
            {party.visibility === 'public' ? 'Public' : 'Private'}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            className="btn btn-secondary btn-sm"
            onClick={handleHypeTap}
            title="Tap to build lobby hype while waiting!"
            style={{ borderColor: hypeCombo > 0 ? 'var(--gold)' : undefined }}
          >
            <Zap size={14} color="var(--gold)" /> Hype {hypeCombo > 0 ? `×${hypeCombo}` : ''}
          </motion.button>

          <button type="button" className="btn btn-secondary btn-sm" onClick={handleNudge}>
            <Bell size={14} /> Nudge
          </button>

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

      <div className="party-grid">
        <div style={{ display: 'grid', gap: 18 }}>
          {/* Live Animated Player Stage */}
          <section className="card" style={{ padding: 18, display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ fontSize: '1.1rem' }}>
                On Stage ({party.players.length} {party.players.length === 1 ? 'player' : 'players'})
              </h3>
              {party.players.length >= 2 && (ballot.stage === 'mode' || ballot.stage === 'map') && (
                <span
                  className="chip"
                  style={{
                    borderColor: voteCountdown <= 5 ? 'var(--danger)' : 'var(--gold)',
                    color: voteCountdown <= 5 ? 'var(--danger)' : 'var(--gold)',
                  }}
                >
                  <Timer size={14} /> Auto-roll in {voteCountdown}s
                </span>
              )}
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
                      initial={{ opacity: 0, scale: 0.75, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.75 }}
                      whileHover={{ y: -3 }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 14px',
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

          {/* Mario-Kart-Style Showdown Voting Stage */}
          <section className="card" style={{ display: 'grid', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div className="kicker">
                  {ballot.stage === 'mode'
                    ? 'ROUND VOTE · SHOWDOWN SLATE'
                    : ballot.stage === 'map'
                      ? 'BATTLEFIELD VOTE · PICK THE ARENA'
                      : 'WINNER LOCKED IN!'}
                </div>
                <h2 style={{ fontSize: '1.75rem' }}>
                  {ballot.stage === 'mode'
                    ? 'Pick the Next Showdown'
                    : ballot.stage === 'map'
                      ? 'Choose Your Hex Battlefield'
                      : `${winningModeMeta?.name || ballot.mode}${winningMapMeta ? ` · ${winningMapMeta.name}` : ''}`}
                </h2>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {ballot.stage === 'mode' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        sfx.click();
                        setSlateSeed((s) => s + 2);
                      }}
                    >
                      <Shuffle size={14} /> Shuffle Slate
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        sfx.click();
                        setShowAllModes((v) => !v);
                      }}
                    >
                      {showAllModes ? 'Show Top 4' : `All ${VOTABLE_MODES.length}`}
                    </button>
                  </>
                )}
                {party.host && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={onResetVote}>
                    <RotateCcw size={14} /> Reset
                  </button>
                )}
              </div>
            </div>

            {(ballot.stage === 'mode' || ballot.stage === 'map') && (
              <>
                {/* Live Animated Vote Meter */}
                <div style={{ display: 'grid', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 700 }}>
                    <span>
                      {ballot.cast} / {ballot.total}{' '}
                      {ballot.total === 1 ? 'player' : 'players'} locked in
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

                {/* Big Illustrated Showdown Cards (NOT 20 tiny chips!) */}
                {ballot.stage === 'mode' ? (
                  <div className="grid-2" style={{ gap: 14 }}>
                    {featuredModes.map((m) => {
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
                          whileHover={{ scale: 1.015 }}
                          whileTap={{ scale: 0.97 }}
                          className={`vote-card ${selected ? 'selected' : ''} ${lit ? 'roulette-lit' : ''} ${won ? 'winner-lit' : ''}`}
                          style={{ background: m.gradient, padding: 20 }}
                          onClick={() => {
                            sfx.vote();
                            onVote(m.id);
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '2.2rem' }}>{m.icon}</span>
                            <span
                              style={{
                                fontSize: '0.8rem',
                                fontWeight: 800,
                                padding: '4px 11px',
                                borderRadius: 999,
                                background: count > 0 ? 'var(--gold)' : 'rgba(0,0,0,0.34)',
                                color: count > 0 ? '#1b1102' : 'var(--text-muted)',
                              }}
                            >
                              {count} {count === 1 ? 'vote' : 'votes'}
                            </span>
                          </div>
                          <div style={{ fontWeight: 800, fontSize: '1.22rem' }}>{m.name}</div>
                          <div className="muted" style={{ fontSize: '0.86rem', lineHeight: 1.4 }}>
                            {m.tagline}
                          </div>

                          <div className="voter-chips">
                            <AnimatePresence>
                              {voters.map((v) => (
                                <motion.span
                                  key={v.name}
                                  className="voter-chip"
                                  initial={{ opacity: 0, scale: 0.4, y: 8 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.4 }}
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
                  <div className="grid-2" style={{ gap: 14 }}>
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
                          whileHover={{ scale: 1.015 }}
                          whileTap={{ scale: 0.97 }}
                          className={`vote-card ${selected ? 'selected' : ''} ${lit ? 'roulette-lit' : ''} ${won ? 'winner-lit' : ''}`}
                          style={{
                            padding: 20,
                            background: 'linear-gradient(135deg, rgba(251,191,36,0.16), rgba(168,85,247,0.14))',
                          }}
                          onClick={() => {
                            sfx.vote();
                            onVote(mp.id);
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span className="kicker" style={{ marginBottom: 0 }}>
                              {mp.region} · {mp.tiles.length} HEXES
                            </span>
                            <span
                              style={{
                                fontSize: '0.8rem',
                                fontWeight: 800,
                                padding: '4px 11px',
                                borderRadius: 999,
                                background: count > 0 ? 'var(--gold)' : 'rgba(0,0,0,0.34)',
                                color: count > 0 ? '#1b1102' : 'var(--text-muted)',
                              }}
                            >
                              {count} {count === 1 ? 'vote' : 'votes'}
                            </span>
                          </div>
                          <LiveHexShowcase tiles={mp.tiles} lit={selected || lit || won} />
                          <div style={{ fontWeight: 800, fontSize: '1.18rem' }}>{mp.name}</div>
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

                {/* Wildcard + Lock Vote Bar */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <button type="button" className="btn btn-secondary" onClick={handleWildcardVote}>
                    🎲 Mystery Wildcard Vote
                  </button>

                  <button
                    type="button"
                    className="btn btn-gold btn-lg"
                    disabled={!ballot.canLock || isRolling}
                    onClick={handleAnimatedLock}
                  >
                    <Sparkles size={18} />
                    {isRolling
                      ? 'Spinning Spotlight…'
                      : ballot.stage === 'map'
                        ? 'Lock Battlefield & Roll'
                        : 'Lock Vote & Roll'}
                  </button>
                </div>
              </>
            )}

            {/* Winner Locked In -> Seamless Pack Chips + Launch */}
            {ballot.stage === 'ready' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{ display: 'grid', gap: 18 }}
              >
                {ballot.lastTie && ballot.lastTie.length > 1 && (
                  <div
                    style={{
                      padding: '12px 16px',
                      borderRadius: 16,
                      background: 'rgba(251,191,36,0.18)',
                      border: '1px solid var(--border-strong)',
                      fontWeight: 800,
                      fontSize: '0.94rem',
                    }}
                  >
                    🎰 Spotlight Roulette broke a {ballot.lastTie.length}-way tie!
                  </div>
                )}

                {ballot.mode !== 'interactive' && (
                  <div style={{ display: 'grid', gap: 10 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>Pick Topic Deck</div>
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

                <div>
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

        <RoomChat messages={party.chat} onSend={onSendChat} onReact={onReact} title="Party Chat" />
      </div>
    </div>
  );
};
