import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Flame,
  Heart,
  MessageCircle,
  Shield,
  Sparkles,
  Timer,
  Compass,
} from 'lucide-react';
import type {
  ActiveGameLaunch,
  ChatMessage,
  GameModeId,
  MatchSummary,
  QuizQuestion,
} from '../types';
import {
  CONQUEST_MAPS,
  CURATED_MODES,
  FRAMES,
  INTERACTIVE_QUESTIONS,
  getFlagSvgUrl,
  getQuestionsForPack,
} from '../data/catalog';
import { RoomChat } from '../components/RoomChat';
import { PodiumView } from './PodiumView';
import { sfx } from '../lib/sfx';

interface GameStageViewProps {
  launch: ActiveGameLaunch;
  chatMessages: ChatMessage[];
  onSendChat: (text: string) => void;
  onReact: (emoji: string) => void;
  onFinishMatch: (summary: MatchSummary) => void;
  onExitToParty: () => void;
  onExitHome: () => void;
  onPlayAgain: () => void;
}

const OPTION_COLORS = ['#7c3aed', '#ec4899', '#0ea5e9', '#f59e0b'];
const LETTERS = ['A', 'B', 'C', 'D'];
const MIX_RULES: { id: GameModeId; name: string; desc: string; icon: string }[] = [
  { id: 'royale', name: 'Hex Royale Round', desc: 'Protect your lives! Wrong answers cost a heart.', icon: '❤️' },
  { id: 'duel', name: 'Hex Duel Round', desc: 'Hit for 20 HP damage with a correct answer!', icon: '⚔️' },
  { id: 'auction', name: 'Hex Auction Round', desc: 'Set your wager before the question drops!', icon: '👑' },
  { id: 'classic', name: 'Double Points Blitz', desc: '2× speed points on this question!', icon: '⚡' },
  { id: 'showdown', name: 'High-Stakes Finale', desc: 'Big bonus points for the final round!', icon: '🎲' },
];

export const GameStageView: React.FC<GameStageViewProps> = ({
  launch,
  chatMessages,
  onSendChat,
  onReact,
  onFinishMatch,
  onExitToParty,
  onExitHome,
  onPlayAgain,
}) => {
  const [showChat, setShowChat] = useState(true);
  const [summary, setSummary] = useState<MatchSummary | null>(null);

  const modeMeta = CURATED_MODES.find((m) => m.id === launch.mode);
  const totalRounds = launch.mode === 'interactive' ? INTERACTIVE_QUESTIONS.length : launch.rounds || 5;
  const timerLimit = launch.timerSeconds || 20;

  // Roster with bots if solo
  const initialRoster = useMemo(() => {
    const base = launch.players.map((p) => ({
      ...p,
      score: launch.mode === 'auction' ? 100 : 0,
      lives: 3,
      hp: 100,
      lastBid: 0,
    }));
    if (base.length < 2 && launch.mode !== 'daily') {
      base.push(
        { id: 'bot-1', name: 'Nova Bot', avatar: '👾', frameId: 'cyber-cyan', isMe: false, host: false, isBot: true, connected: true, score: launch.mode === 'auction' ? 100 : 0, lives: 3, hp: 100, lastBid: 0 },
        { id: 'bot-2', name: 'Hex Bot', avatar: '🤖', frameId: 'gold-crown', isMe: false, host: false, isBot: true, connected: true, score: launch.mode === 'auction' ? 100 : 0, lives: 3, hp: 100, lastBid: 0 }
      );
    }
    return base;
  }, [launch]);

  const questions: QuizQuestion[] = useMemo(
    () => getQuestionsForPack(launch.packId, Math.max(totalRounds + 4, 9)),
    [launch.packId, totalRounds]
  );

  // Core match state
  const [roster, setRoster] = useState(initialRoster);
  const [roundIdx, setRoundIdx] = useState(0);
  const [phase, setPhase] = useState<'splash' | 'bid' | 'board' | 'question' | 'capture' | 'reveal'>(
    launch.mode === 'mix'
      ? 'splash'
      : launch.mode === 'auction'
        ? 'bid'
        : launch.mode === 'showdown'
          ? 'board'
          : 'question'
  );
  const [timeLeft, setTimeLeft] = useState(timerLimit);
  const [chosen, setChosen] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [review, setReview] = useState<MatchSummary['review']>([]);

  // Auction state
  const [bid, setBid] = useState(25);
  const [activePoints, setActivePoints] = useState(200);

  // Showdown board state (3 categories x 3 tiers)
  const [usedTiles, setUsedTiles] = useState<string[]>([]);

  // Hex Conquest state (rock-solid React SVG board — never collapses!)
  const conquestMap = useMemo(
    () => CONQUEST_MAPS.find((m) => m.id === launch.mapId) || CONQUEST_MAPS[0],
    [launch.mapId]
  );
  const [tileOwners, setTileOwners] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    if (conquestMap.tiles.length >= 3) {
      map[conquestMap.tiles[0].join(',')] = initialRoster[0]?.id || 'me';
      if (initialRoster[1]) map[conquestMap.tiles[conquestMap.tiles.length - 1].join(',')] = initialRoster[1].id;
      if (initialRoster[2]) map[conquestMap.tiles[Math.floor(conquestMap.tiles.length / 2)].join(',')] = initialRoster[2].id;
    }
    return map;
  });

  // Interactive Arena state
  const [pinPos, setPinPos] = useState<{ x: number; y: number } | null>(null);
  const [estimateVal, setEstimateVal] = useState(300);
  const [botLockedIds, setBotLockedIds] = useState<string[]>([]);
  const [lastDelta, setLastDelta] = useState<string | null>(null);
  const [botEstimates, setBotEstimates] = useState<{ name: string; avatar: string; val: number }[]>([]);

  const currentQ = questions[roundIdx % questions.length];
  const currentIQ = INTERACTIVE_QUESTIONS[roundIdx % INTERACTIVE_QUESTIONS.length];
  const activeMixRule = MIX_RULES[roundIdx % MIX_RULES.length];
  const effectiveMode: GameModeId = launch.mode === 'mix' ? activeMixRule.id : launch.mode;

  // Reset interactive slider default & bot lock-in badges when question changes
  useEffect(() => {
    if (launch.mode === 'interactive' && currentIQ.format === 'estimate') {
      const mid = Math.round(((currentIQ.min || 0) + (currentIQ.max || 100)) / 2);
      setEstimateVal(mid);
    }
    setPinPos(null);
    setBotLockedIds([]);
    setLastDelta(null);
    setBotEstimates([]);
  }, [roundIdx, launch.mode, currentIQ]);

  // Simulate bots locking in during the question so you feel live group energy!
  useEffect(() => {
    if (phase !== 'question' || summary) return;
    const bots = roster.filter((p) => p.isBot);
    const timers = bots.map((b, i) =>
      setTimeout(() => {
        setBotLockedIds((prev) => (prev.includes(b.id) ? prev : [...prev, b.id]));
      }, 2200 + i * 1900)
    );
    return () => timers.forEach(clearTimeout);
  }, [phase, roundIdx, summary, roster]);

  // Auto-advance Party Mix splash card
  useEffect(() => {
    if (phase !== 'splash') return;
    const t = setTimeout(() => {
      if (activeMixRule.id === 'auction') setPhase('bid');
      else setPhase('question');
      setTimeLeft(timerLimit);
    }, 1500);
    return () => clearTimeout(t);
  }, [phase, activeMixRule.id, timerLimit]);

  // Countdown timer during question phase
  useEffect(() => {
    if (phase !== 'question' || summary) return;
    if (timeLeft <= 0) {
      handleRevealAnswer(-1);
      return;
    }
    if (timeLeft <= 5) sfx.tickUrgent();
    const id = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, timeLeft, summary]);

  const finishGame = (finalRoster: typeof roster, finalCorrect: number, finalReview: MatchSummary['review']) => {
    const sorted = [...finalRoster].sort((a, b) => b.score - a.score);
    const me = sorted.find((p) => p.isMe) || sorted[0];
    const won = sorted[0]?.id === me?.id;
    const coinsEarned = (won ? 80 : 35) + finalCorrect * 15;
    const xpEarned = (won ? 120 : 60) + finalCorrect * 20;
    const result: MatchSummary = {
      mode: launch.mode,
      won,
      score: me?.score || 0,
      correct: finalCorrect,
      total: finalReview.length || totalRounds,
      coinsEarned,
      xpEarned,
      standings: sorted.map((p) => ({
        name: p.name,
        avatar: p.avatar,
        frameId: p.frameId,
        score: p.score,
        isMe: p.isMe,
      })),
      review: finalReview,
    };
    sfx.winnerFanfare();
    setSummary(result);
    onFinishMatch(result);
  };

  const handleRevealAnswer = (idx: number) => {
    if (phase !== 'question') return;
    setChosen(idx);
    const isCorrect = idx === currentQ.correct;
    const nextStreak = isCorrect ? streak + 1 : 0;
    setStreak(nextStreak);
    const nextCorrect = isCorrect ? correctCount + 1 : correctCount;
    setCorrectCount(nextCorrect);

    if (isCorrect) sfx.correct(nextStreak);
    else sfx.wrong();

    const speedBonus = Math.round((timeLeft / timerLimit) * 80);
    const myDelta =
      effectiveMode === 'auction'
        ? isCorrect
          ? `+${bid + 20} pts!`
          : `-${bid} pts`
        : isCorrect
          ? `+${(launch.mode === 'showdown' ? activePoints : 100 + speedBonus) * (launch.mode === 'mix' && roundIdx === 3 ? 2 : 1)} pts!`
          : effectiveMode === 'royale'
            ? '💔 -1 Life'
            : effectiveMode === 'duel'
              ? '💥 -20 HP'
              : 'Missed!';
    setLastDelta(myDelta);
    const updatedRoster = roster.map((p) => {
      if (p.isMe) {
        if (effectiveMode === 'auction') {
          return { ...p, lastBid: bid, score: Math.max(0, p.score + (isCorrect ? bid + 20 : -bid)) };
        }
        const delta = isCorrect
          ? (launch.mode === 'showdown' ? activePoints : 100 + speedBonus) * (launch.mode === 'mix' && roundIdx === 3 ? 2 : 1)
          : 0;
        return {
          ...p,
          score: p.score + delta,
          lives: effectiveMode === 'royale' && !isCorrect ? Math.max(0, p.lives - 1) : p.lives,
          hp: effectiveMode === 'duel' && !isCorrect ? Math.max(0, p.hp - 20) : p.hp,
        };
      }
      // Bot simulation
      const botCorrect = Math.random() < 0.62;
      const botBid = Math.min(p.score, [10, 25, 40, 50][Math.floor(Math.random() * 4)]);
      if (effectiveMode === 'auction') {
        return { ...p, lastBid: botBid, score: Math.max(0, p.score + (botCorrect ? botBid + 15 : -botBid)) };
      }
      return {
        ...p,
        score: p.score + (botCorrect ? (launch.mode === 'showdown' ? activePoints : 115) : 0),
        lives: effectiveMode === 'royale' && !botCorrect ? Math.max(0, p.lives - 1) : p.lives,
        hp: effectiveMode === 'duel' && !botCorrect ? Math.max(0, p.hp - 20) : p.hp,
      };
    });

    setRoster(updatedRoster);
    const nextRev = [
      ...review,
      {
        prompt: currentQ.text,
        chosen: idx >= 0 ? currentQ.options[idx] : 'Timed out',
        answer: currentQ.options[currentQ.correct],
        correct: isCorrect,
        note: currentQ.explanation,
      },
    ];
    setReview(nextRev);

    if (launch.mode === 'conquest') {
      // Bot captures a free hex tile smoothly on the live SVG board (never collapses!)
      setTileOwners((prev) => {
        const next = { ...prev };
        const free = conquestMap.tiles.map((t) => t.join(',')).filter((k) => !next[k]);
        if (free.length > 0 && roster[1]) {
          next[free[Math.floor(Math.random() * free.length)]] = roster[1].id;
        }
        return next;
      });
      if (isCorrect) {
        setPhase('capture');
        return;
      }
    }

    setPhase('reveal');
  };

  const handleCaptureTile = (key: string) => {
    if (tileOwners[key]) return;
    sfx.capture();
    const me = roster.find((p) => p.isMe);
    if (!me) return;
    setTileOwners((prev) => ({ ...prev, [key]: me.id }));
    setRoster((prev) => prev.map((p) => (p.isMe ? { ...p, score: p.score + 150 } : p)));
    setPhase('reveal');
  };

  const handleInteractiveSubmit = (choiceIdx?: number) => {
    let isCorrect = false;
    let chosenLabel = '';
    let answerLabel = '';

    if (currentIQ.format === 'pin' && pinPos) {
      // Simple equirectangular projection back to lat/lng
      const lng = (pinPos.x / 100) * 360 - 180;
      const lat = 90 - (pinPos.y / 100) * 180;
      const dist = Math.round(Math.hypot(lat - (currentIQ.targetLat || 0), lng - (currentIQ.targetLng || 0)) * 111);
      isCorrect = dist <= 1800;
      chosenLabel = `Pinned (~${dist.toLocaleString()} km off)`;
      answerLabel = currentIQ.targetLabel || '';
    } else if (currentIQ.format === 'estimate') {
      const diff = Math.abs(estimateVal - (currentIQ.answerNumber || 0));
      isCorrect = diff <= (currentIQ.tolerance || 25);
      const isYear = currentIQ.unit === 'year';
      chosenLabel = isYear ? `${estimateVal} (off by ${diff})` : `${estimateVal.toLocaleString()} ${currentIQ.unit || ''} (off by ${diff})`;
      answerLabel = isYear ? `${currentIQ.answerNumber}` : `${(currentIQ.answerNumber || 0).toLocaleString()} ${currentIQ.unit || ''}`;
      const minV = currentIQ.min || 0;
      const maxV = currentIQ.max || 100;
      const ans = currentIQ.answerNumber || 50;
      setBotEstimates(
        roster
          .filter((p) => p.isBot)
          .map((b, i) => ({
            name: b.name,
            avatar: b.avatar,
            val: Math.max(minV, Math.min(maxV, Math.round(ans + (i % 2 === 0 ? 1 : -1) * ((maxV - minV) * (0.06 + i * 0.05))))),
          }))
      );
    } else if (typeof choiceIdx === 'number' && currentIQ.options) {
      isCorrect = choiceIdx === currentIQ.correct;
      chosenLabel = currentIQ.options[choiceIdx];
      answerLabel = currentIQ.options[currentIQ.correct || 0];
    }

    if (isCorrect) sfx.correct(streak + 1);
    else sfx.wrong();

    const nextCorrect = isCorrect ? correctCount + 1 : correctCount;
    setCorrectCount(nextCorrect);
    setStreak(isCorrect ? streak + 1 : 0);

    const updatedRoster = roster.map((p) =>
      p.isMe
        ? { ...p, score: p.score + (isCorrect ? 200 : 40) }
        : { ...p, score: p.score + (Math.random() < 0.6 ? 180 : 60) }
    );
    setRoster(updatedRoster);
    setReview((prev) => [
      ...prev,
      { prompt: currentIQ.prompt, chosen: chosenLabel, answer: answerLabel, correct: isCorrect, note: currentIQ.detail },
    ]);
    setChosen(choiceIdx ?? 0);
    setPhase('reveal');
  };

  const handleNextRound = () => {
    const me = roster.find((p) => p.isMe);
    const eliminated = launch.mode === 'royale' && me && me.lives <= 0;
    if (roundIdx + 1 >= totalRounds || eliminated) {
      finishGame(roster, correctCount, review);
      return;
    }
    const nextIdx = roundIdx + 1;
    setRoundIdx(nextIdx);
    setChosen(null);
    setTimeLeft(timerLimit);
    if (launch.mode === 'mix') setPhase('splash');
    else if (launch.mode === 'auction') setPhase('bid');
    else if (launch.mode === 'showdown') setPhase('board');
    else setPhase('question');
  };

  if (summary) {
    return (
      <div className="stage-shell">
        <header className="stage-topbar">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExitHome}>
            <ArrowLeft size={16} /> Home
          </button>
          <strong>{modeMeta?.name || launch.mode}</strong>
          <div />
        </header>
        <div style={{ padding: '24px 20px 60px' }}>
          <PodiumView
            summary={summary}
            fromParty={launch.fromParty}
            onPlayAgain={onPlayAgain}
            onReturnParty={onExitToParty}
            onReturnHome={onExitHome}
          />
        </div>
      </div>
    );
  }

  const timerPct = Math.max(0, Math.round((timeLeft / timerLimit) * 100));
  const timerColor =
    timeLeft <= 5 ? 'var(--danger)' : timeLeft <= 10 ? 'var(--gold)' : 'var(--accent)';
  const mePlayer = roster.find((p) => p.isMe) || roster[0];

  return (
    <div className="stage-shell">
      {/* Clean Single Top Bar (zero stacked headers!) */}
      <header className="stage-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={launch.fromParty ? onExitToParty : onExitHome}
          >
            <ArrowLeft size={16} /> Leave
          </button>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
              {modeMeta?.icon} {modeMeta?.name || launch.mode}
            </div>
            <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              Round {roundIdx + 1} of {totalRounds}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {streak >= 2 && (
            <motion.span
              initial={{ scale: 0.7 }}
              animate={{ scale: 1 }}
              className="chip chip-gold"
            >
              <Flame size={15} /> {streak} Streak!
            </motion.span>
          )}
          <button
            type="button"
            className={`btn btn-sm ${showChat ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowChat((v) => !v)}
          >
            <MessageCircle size={15} /> {showChat ? 'Hide Chat' : 'Show Chat'}
          </button>
        </div>
      </header>

      <div className={`stage-body ${showChat ? '' : 'no-rail'}`}>
        <div style={{ display: 'grid', gap: 18 }}>
          {/* Live Scoreboard Ribbon */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {roster.map((p) => {
              const frame = FRAMES.find((f) => f.id === p.frameId) || FRAMES[0];
              return (
                <div
                  key={p.id}
                  className="card"
                  style={{
                    flex: '1 1 160px',
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    borderColor: p.isMe ? 'var(--gold)' : 'var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="avatar-badge sm" style={{ borderColor: frame.ring }}>
                      {p.avatar}
                    </span>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{p.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--gold)', fontWeight: 800 }}>
                        {p.score.toLocaleString()} pts
                      </div>
                    </div>
                  </div>
                  {effectiveMode === 'royale' && (
                    <div style={{ display: 'flex', gap: 2 }}>
                      {[0, 1, 2].map((i) => (
                        <Heart
                          key={i}
                          size={14}
                          color={i < p.lives ? 'var(--danger)' : 'rgba(255,255,255,0.2)'}
                          fill={i < p.lives ? 'var(--danger)' : 'none'}
                        />
                      ))}
                    </div>
                  )}
                  {effectiveMode === 'duel' && (
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--success)' }}>
                      <Shield size={13} style={{ verticalAlign: 'middle' }} /> {p.hp} HP
                    </div>
                  )}
                  {phase === 'question' && p.isBot && botLockedIds.includes(p.id) && (
                    <motion.span
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        padding: '3px 8px',
                        borderRadius: 999,
                        background: 'rgba(52,211,153,0.18)',
                        color: 'var(--success)',
                        border: '1px solid rgba(52,211,153,0.4)',
                      }}
                    >
                      Locked ✓
                    </motion.span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Party Mix Rule-Switch Splash */}
          <AnimatePresence mode="wait">
            {phase === 'splash' && (
              <motion.div
                key="splash"
                className="card"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                style={{
                  textAlign: 'center',
                  padding: 46,
                  display: 'grid',
                  gap: 10,
                  background: 'linear-gradient(135deg, rgba(236,72,153,0.28), rgba(251,191,36,0.2))',
                }}
              >
                <div style={{ fontSize: '3.2rem' }}>{activeMixRule.icon}</div>
                <div className="kicker" style={{ justifyContent: 'center' }}>
                  ROUND {roundIdx + 1} RULE SWITCH
                </div>
                <h2 style={{ fontSize: '2.2rem' }}>{activeMixRule.name}</h2>
                <p className="muted">{activeMixRule.desc}</p>
              </motion.div>
            )}

            {/* Hex Auction Bid Slider Stage */}
            {phase === 'bid' && (
              <motion.div
                key="bid"
                className="card"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ display: 'grid', gap: 18, padding: 28 }}
              >
                <div className="kicker">
                  <Sparkles size={14} /> HEX AUCTION · PLACE YOUR WAGER
                </div>
                <h2>How many points are you wagering on Round {roundIdx + 1}?</h2>
                <div style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--gold)', textAlign: 'center' }}>
                  {bid} pts
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(50, mePlayer.score)}
                  step={5}
                  value={Math.min(bid, Math.max(50, mePlayer.score))}
                  onChange={(e) => setBid(Number(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--gold)' }}
                />
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {[0, 15, 30, 50, Math.max(50, mePlayer.score)].map((v) => (
                    <button
                      key={v}
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        sfx.click();
                        setBid(v);
                      }}
                    >
                      {v === Math.max(50, mePlayer.score) ? `All-In (${v})` : `${v} pts`}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-gold btn-lg"
                  onClick={() => {
                    sfx.lockIn();
                    setPhase('question');
                    setTimeLeft(timerLimit);
                  }}
                >
                  Lock Bid &amp; Reveal Question
                </button>
              </motion.div>
            )}

            {/* Hex Showdown Multi-Row Jeopardy Board */}
            {phase === 'board' && (
              <motion.div
                key="board"
                className="card"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ display: 'grid', gap: 16 }}
              >
                <div className="kicker">HEX SHOWDOWN · PICK YOUR TILE</div>
                <h2>Choose a Category &amp; Point Value</h2>
                <div className="grid-3">
                  {['Geography & Flags', 'Science & Tech', 'Culture & Sport'].map((cat, cIdx) => (
                    <div key={cat} style={{ display: 'grid', gap: 10 }}>
                      <div style={{ textAlign: 'center', fontWeight: 800, fontSize: '0.9rem', color: 'var(--gold)' }}>
                        {cat}
                      </div>
                      {[100, 200, 300].map((pts) => {
                        const tileId = `${cIdx}-${pts}`;
                        const used = usedTiles.includes(tileId);
                        return (
                          <button
                            key={tileId}
                            type="button"
                            disabled={used}
                            className="btn btn-primary btn-lg"
                            style={{ borderRadius: 16 }}
                            onClick={() => {
                              sfx.vote();
                              setUsedTiles((u) => [...u, tileId]);
                              setActivePoints(pts);
                              setPhase('question');
                              setTimeLeft(timerLimit);
                            }}
                          >
                            {used ? 'Cleared' : `${pts} pts`}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Hex Conquest Live SVG Capture Board (NEVER collapses!) */}
            {phase === 'capture' && (
              <motion.div
                key="capture"
                className="card"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{ display: 'grid', gap: 16 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div className="kicker">
                      <Compass size={14} /> {conquestMap.name.toUpperCase()}
                    </div>
                    <h2>Correct! Tap Any Open Hex to Capture It</h2>
                  </div>
                  <div style={{ display: 'flex', gap: 10, fontSize: '0.82rem', fontWeight: 800 }}>
                    <span style={{ color: '#c084fc' }}>
                      You: {Object.values(tileOwners).filter((id) => id === mePlayer.id).length} hexes
                    </span>
                    <span style={{ color: '#fb7185' }}>
                      Rivals: {Object.values(tileOwners).filter((id) => id !== mePlayer.id).length} hexes
                    </span>
                  </div>
                </div>

                {/* Live Territory Ownership Bar */}
                <div className="timer-track" style={{ display: 'flex', height: 12 }}>
                  <div
                    style={{
                      width: `${(Object.values(tileOwners).filter((id) => id === mePlayer.id).length / conquestMap.tiles.length) * 100}%`,
                      background: 'linear-gradient(90deg, #a855f7, #c084fc)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                  <div
                    style={{
                      width: `${(Object.values(tileOwners).filter((id) => id !== mePlayer.id).length / conquestMap.tiles.length) * 100}%`,
                      background: 'linear-gradient(90deg, #fb7185, #f43f5e)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>

                <svg viewBox="-6.5 -5 13 10" style={{ width: '100%', maxHeight: 360 }}>
                  {conquestMap.tiles.map(([q, r]) => {
                    const key = `${q},${r}`;
                    const owner = tileOwners[key];
                    const cx = Math.sqrt(3) * (q + r / 2);
                    const cy = 1.5 * r;
                    const poly = Array.from({ length: 6 }, (_, i) => {
                      const a = ((60 * i - 30) * Math.PI) / 180;
                      return `${(cx + 0.92 * Math.cos(a)).toFixed(2)},${(cy + 0.92 * Math.sin(a)).toFixed(2)}`;
                    }).join(' ');
                    const fill =
                      owner === mePlayer.id
                        ? '#a855f7'
                        : owner
                          ? '#fb7185'
                          : 'rgba(255,255,255,0.08)';
                    return (
                      <g
                        key={key}
                        onClick={() => handleCaptureTile(key)}
                        style={{ cursor: owner ? 'default' : 'pointer' }}
                      >
                        <polygon
                          points={poly}
                          fill={fill}
                          stroke={owner ? '#fff' : 'var(--gold)'}
                          strokeWidth={owner ? '0.08' : '0.12'}
                        />
                        {owner && (
                          <text
                            x={cx}
                            y={cy + 0.25}
                            textAnchor="middle"
                            fontSize="0.7"
                          >
                            {roster.find((p) => p.id === owner)?.avatar || '⬡'}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </motion.div>
            )}

            {/* Question / Interactive Stage */}
            {(phase === 'question' || phase === 'reveal') && (
              <motion.div
                key={`q-${roundIdx}`}
                className="card"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ display: 'grid', gap: 18, padding: 26 }}
              >
                {/* Tension Timer */}
                {phase === 'question' && (
                  <div style={{ display: 'grid', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 800 }}>
                      <span className="muted">
                        {launch.mode === 'interactive'
                          ? currentIQ.format.toUpperCase()
                          : currentQ.category.toUpperCase()}
                      </span>
                      <span style={{ color: timerColor, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Timer size={15} /> {timeLeft}s
                      </span>
                    </div>
                    <div className="timer-track">
                      <div className="timer-fill" style={{ width: `${timerPct}%`, backgroundColor: timerColor }} />
                    </div>
                  </div>
                )}

                {launch.mode === 'interactive' ? (
                  <>
                    <h2 style={{ fontSize: '1.65rem' }}>{currentIQ.prompt}</h2>

                    {currentIQ.flagCode && (
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <img
                          src={getFlagSvgUrl(currentIQ.flagCode)}
                          alt="Country flag"
                          style={{
                            width: 180,
                            height: 118,
                            objectFit: 'cover',
                            borderRadius: 14,
                            border: '2px solid var(--border-strong)',
                            boxShadow: '0 10px 24px rgba(0,0,0,0.4)',
                          }}
                        />
                      </div>
                    )}

                    {currentIQ.format === 'pin' && (
                      <div style={{ display: 'grid', gap: 12 }}>
                        <div
                          onClick={(e) => {
                            if (phase !== 'question') return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            setPinPos({
                              x: ((e.clientX - rect.left) / rect.width) * 100,
                              y: ((e.clientY - rect.top) / rect.height) * 100,
                            });
                            sfx.click();
                          }}
                          style={{
                            position: 'relative',
                            height: 240,
                            borderRadius: 18,
                            background:
                              'radial-gradient(circle at 50% 45%, rgba(56,189,248,0.22), rgba(14,42,58,0.92))',
                            border: '2px solid var(--border)',
                            cursor: phase === 'question' ? 'crosshair' : 'default',
                            overflow: 'hidden',
                          }}
                        >
                          <svg
                            viewBox="0 0 360 180"
                            preserveAspectRatio="none"
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
                          >
                            {/* Subtle latitude/longitude grid */}
                            {[45, 90, 135].map((y) => (
                              <line key={y} x1="0" y1={y} x2="360" y2={y} stroke="rgba(125,211,252,0.14)" strokeDasharray="3 4" />
                            ))}
                            {[60, 120, 180, 240, 300].map((x) => (
                              <line key={x} x1={x} y1="0" x2={x} y2="180" stroke="rgba(125,211,252,0.14)" strokeDasharray="3 4" />
                            ))}
                            {/* Stylized world continents */}
                            <path d="M28,26 L98,22 L114,54 L88,78 L66,76 L54,96 L38,72 L24,54 Z" fill="rgba(52,211,153,0.28)" stroke="rgba(52,211,153,0.55)" strokeWidth="1" />
                            <path d="M84,96 L112,98 L128,128 L108,162 L92,158 L84,126 Z" fill="rgba(52,211,153,0.28)" stroke="rgba(52,211,153,0.55)" strokeWidth="1" />
                            <path d="M162,24 L218,22 L226,56 L194,64 L164,58 Z" fill="rgba(52,211,153,0.28)" stroke="rgba(52,211,153,0.55)" strokeWidth="1" />
                            <path d="M166,66 L212,68 L224,104 L204,146 L184,142 L172,102 Z" fill="rgba(52,211,153,0.28)" stroke="rgba(52,211,153,0.55)" strokeWidth="1" />
                            <path d="M222,24 L318,26 L332,68 L296,92 L252,86 L224,62 Z" fill="rgba(52,211,153,0.28)" stroke="rgba(52,211,153,0.55)" strokeWidth="1" />
                            <path d="M282,114 L326,116 L332,146 L290,148 Z" fill="rgba(52,211,153,0.28)" stroke="rgba(52,211,153,0.55)" strokeWidth="1" />
                            {phase === 'reveal' && pinPos && currentIQ.targetLat !== undefined && currentIQ.targetLng !== undefined && (
                              <>
                                <line
                                  x1={(pinPos.x / 100) * 360}
                                  y1={(pinPos.y / 100) * 180}
                                  x2={currentIQ.targetLng + 180}
                                  y2={90 - currentIQ.targetLat}
                                  stroke="var(--gold)"
                                  strokeWidth="2"
                                  strokeDasharray="4 3"
                                />
                                <circle
                                  cx={currentIQ.targetLng + 180}
                                  cy={90 - currentIQ.targetLat}
                                  r="5"
                                  fill="var(--success)"
                                  stroke="#fff"
                                  strokeWidth="1.5"
                                />
                              </>
                            )}
                          </svg>
                          {pinPos && (
                            <div
                              style={{
                                position: 'absolute',
                                left: `${pinPos.x}%`,
                                top: `${pinPos.y}%`,
                                transform: 'translate(-50%, -100%)',
                                fontSize: '1.8rem',
                              }}
                            >
                              📍
                            </div>
                          )}
                        </div>
                        {phase === 'question' && (
                          <button
                            type="button"
                            className="btn btn-gold"
                            disabled={!pinPos}
                            onClick={() => handleInteractiveSubmit()}
                          >
                            Confirm Map Pin
                          </button>
                        )}
                      </div>
                    )}

                    {currentIQ.format === 'estimate' && (
                      <div style={{ display: 'grid', gap: 14 }}>
                        <div style={{ fontSize: '2.3rem', fontWeight: 800, color: 'var(--gold)', textAlign: 'center' }}>
                          {currentIQ.unit === 'year'
                            ? estimateVal
                            : `${estimateVal.toLocaleString()} ${currentIQ.unit || ''}`}
                        </div>
                        <input
                          type="range"
                          min={currentIQ.min}
                          max={currentIQ.max}
                          value={estimateVal}
                          disabled={phase !== 'question'}
                          onChange={(e) => setEstimateVal(Number(e.target.value))}
                          style={{ width: '100%', accentColor: 'var(--gold)' }}
                        />
                        {phase === 'question' && (
                          <button type="button" className="btn btn-gold" onClick={() => handleInteractiveSubmit()}>
                            Lock Estimate
                          </button>
                        )}
                        {phase === 'reveal' && currentIQ.min !== undefined && currentIQ.max !== undefined && currentIQ.answerNumber !== undefined && (
                          <div style={{ display: 'grid', gap: 8, paddingTop: 6 }}>
                            <div style={{ position: 'relative', height: 34, borderRadius: 999, background: 'var(--bg-1)', border: '1px solid var(--border)' }}>
                              {/* True Answer Marker */}
                              <div
                                title={`Answer: ${currentIQ.answerNumber}`}
                                style={{
                                  position: 'absolute',
                                  left: `${((currentIQ.answerNumber - currentIQ.min) / (currentIQ.max - currentIQ.min)) * 100}%`,
                                  top: '50%',
                                  transform: 'translate(-50%, -50%)',
                                  padding: '3px 8px',
                                  borderRadius: 999,
                                  background: 'var(--success)',
                                  color: '#052e16',
                                  fontWeight: 800,
                                  fontSize: '0.74rem',
                                  zIndex: 3,
                                }}
                              >
                                ✓ {currentIQ.answerNumber}
                              </div>
                              {/* Player Guess Marker */}
                              <div
                                title={`Your guess: ${estimateVal}`}
                                style={{
                                  position: 'absolute',
                                  left: `${((estimateVal - currentIQ.min) / (currentIQ.max - currentIQ.min)) * 100}%`,
                                  top: '50%',
                                  transform: 'translate(-50%, -50%)',
                                  fontSize: '1.15rem',
                                  zIndex: 2,
                                }}
                              >
                                {mePlayer.avatar}
                              </div>
                              {botEstimates.map((be) => (
                                <div
                                  key={be.name}
                                  title={`${be.name}: ${be.val}`}
                                  style={{
                                    position: 'absolute',
                                    left: `${((be.val - (currentIQ.min || 0)) / ((currentIQ.max || 100) - (currentIQ.min || 0))) * 100}%`,
                                    top: '50%',
                                    transform: 'translate(-50%, -50%)',
                                    fontSize: '1rem',
                                    opacity: 0.85,
                                  }}
                                >
                                  {be.avatar}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {currentIQ.options && (
                      <div className="answer-grid">
                        {currentIQ.options.map((opt, idx) => {
                          const reveal = phase === 'reveal';
                          const cls = reveal
                            ? idx === currentIQ.correct
                              ? 'correct'
                              : idx === chosen
                                ? 'wrong'
                                : ''
                            : '';
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={reveal}
                              className={`answer-btn ${cls}`}
                              onClick={() => handleInteractiveSubmit(idx)}
                            >
                              <span className="answer-letter" style={{ background: OPTION_COLORS[idx % 4] }}>
                                {LETTERS[idx]}
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <h2 style={{ fontSize: '1.65rem' }}>{currentQ.text}</h2>

                    {/* Crisp Flag Rendering — fixes the Daily Quiz missing-flag bug! */}
                    {currentQ.flagCode && (
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <img
                          src={getFlagSvgUrl(currentQ.flagCode)}
                          alt="Country flag"
                          style={{
                            width: 190,
                            height: 124,
                            objectFit: 'cover',
                            borderRadius: 14,
                            border: '2px solid var(--border-strong)',
                            boxShadow: '0 10px 26px rgba(0,0,0,0.45)',
                          }}
                        />
                      </div>
                    )}

                    <div className="answer-grid">
                      {currentQ.options.map((opt, idx) => {
                        const reveal = phase === 'reveal';
                        const cls = reveal
                          ? idx === currentQ.correct
                            ? 'correct'
                            : idx === chosen
                              ? 'wrong'
                              : ''
                          : chosen === idx
                            ? 'chosen'
                            : '';
                        return (
                          <motion.button
                            key={opt}
                            type="button"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            disabled={reveal}
                            className={`answer-btn ${cls}`}
                            onClick={() => handleRevealAnswer(idx)}
                          >
                            <span className="answer-letter" style={{ background: OPTION_COLORS[idx % 4] }}>
                              {LETTERS[idx]}
                            </span>
                            <span>{opt}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Instant Reveal Banner + Floating Score Delta + Auction Bot Bids */}
                {phase === 'reveal' && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      padding: 16,
                      borderRadius: 16,
                      background: 'var(--bg-1)',
                      border: '1px solid var(--border-strong)',
                      display: 'grid',
                      gap: 10,
                    }}
                  >
                    {lastDelta && (
                      <motion.div
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: '1.25rem',
                          fontWeight: 800,
                          color: lastDelta.startsWith('+') ? 'var(--gold)' : 'var(--danger)',
                        }}
                      >
                        <span>{lastDelta}</span>
                      </motion.div>
                    )}
                    <p style={{ fontWeight: 700 }}>
                      {launch.mode === 'interactive' ? currentIQ.detail : currentQ.explanation}
                    </p>
                    {effectiveMode === 'auction' && (
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: '0.84rem' }}>
                        {roster.map((p) => (
                          <span key={p.id} className="voter-chip">
                            {p.avatar} {p.name} wagered {p.lastBid} pts
                          </span>
                        ))}
                      </div>
                    )}
                    <div>
                      <button type="button" className="btn btn-gold" onClick={handleNextRound}>
                        {roundIdx + 1 >= totalRounds ? 'See Podium 🏆' : 'Next Round →'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {showChat && (
          <RoomChat
            messages={chatMessages}
            onSend={onSendChat}
            onReact={onReact}
            title="Match Chat"
          />
        )}
      </div>
    </div>
  );
};
