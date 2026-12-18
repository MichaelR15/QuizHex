import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { MatchSummary, PlayerProfile } from '../types';
import { ThemedArt, type V62PaletteSpec } from '../lib/artRecolor';
import { RichQuizText, axialToPixel, computeHexViewBox, hexPolygonPoints } from '../lib/twemoji';
import { arcadeApi } from '../lib/apiClient';
import { BrandIcon } from '../components/BrandIcon';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { SIDE_COLORS } from './stages/ConquestStage';
import { sfx } from '../lib/sfx';

interface PodiumViewProps {
  summary: MatchSummary;
  profile: PlayerProfile;
  palette: V62PaletteSpec;
  paletteKey: string;
  fromParty?: boolean;
  onPlayAgain: () => void;
  onReturnToParty?: () => void;
  onHome: () => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const PodiumView: React.FC<PodiumViewProps> = ({
  summary,
  profile,
  palette,
  paletteKey,
  fromParty,
  onPlayAgain,
  onReturnToParty,
  onHome,
  onToast,
}) => {
  const de = profile.lang === 'de';
  const [ghostPublished, setGhostPublished] = useState(false);

  // Conquest Animated Battle Replay state
  const replay = summary.conquestReplay;
  const [replayStep, setReplayStep] = useState<number>(replay?.events.length || 0);
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState<1 | 2>(1);

  useEffect(() => {
    if (!replay || !replayPlaying) return;
    const intervalMs = replaySpeed === 2 ? 220 : 440;
    const id = setInterval(() => {
      setReplayStep((prev) => {
        if (prev >= replay.events.length) {
          setReplayPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [replay, replayPlaying, replaySpeed]);

  const replayTiles = useMemo(() => {
    if (!replay) return [];
    const ownerMap = new Map<string, { owner: number | null; capital: number | null; removed: boolean }>();
    for (const init of replay.initial) {
      ownerMap.set(init.id, { owner: init.owner, capital: init.capital, removed: init.removed });
    }
    for (let i = 0; i < Math.min(replayStep, replay.events.length); i++) {
      const ev = replay.events[i];
      const cur = ownerMap.get(ev.tile);
      if (!cur) continue;
      if (ev.type === 'capture' && typeof ev.side === 'number') {
        cur.owner = ev.side;
      } else if (ev.type === 'remove') {
        cur.removed = true;
        cur.owner = null;
      }
    }
    return replay.tiles.map((t) => ({
      ...t,
      ...(ownerMap.get(t.id) || { owner: null, capital: null, removed: false }),
    }));
  }, [replay, replayStep]);

  const replayBridges = useMemo(() => {
    const owned = replayTiles.filter((t) => !t.removed && t.owner !== null && t.owner !== undefined);
    const out: { key: string; x1: number; y1: number; x2: number; y2: number; side: number }[] = [];
    for (let i = 0; i < owned.length; i++) {
      const a = owned[i];
      for (let j = i + 1; j < owned.length; j++) {
        const b = owned[j];
        if (a.owner !== b.owner) continue;
        const dq = a.q - b.q;
        const dr = a.r - b.r;
        if ((Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2 === 1) {
          const [x1, y1] = axialToPixel(a.q, a.r, 12);
          const [x2, y2] = axialToPixel(b.q, b.r, 12);
          out.push({ key: `${a.id}-${b.id}`, x1, y1, x2, y2, side: a.owner! });
        }
      }
    }
    return out;
  }, [replayTiles]);

  const replayActiveTileId =
    replay && replayStep > 0 && replay.events[replayStep - 1]?.type === 'capture'
      ? replay.events[replayStep - 1].tile
      : null;

  const replayViewBox = useMemo(
    () => (replay ? computeHexViewBox(replay.tiles, 12, 16) : '-60 -60 120 120'),
    [replay]
  );

  const top3 = summary.standings.slice(0, 3);
  const podiumOrder =
    top3.length >= 3
      ? [
          { entry: top3[1], rank: 2, height: 118, bg: '#1368ce' },
          { entry: top3[0], rank: 1, height: 156, bg: '#d89e00' },
          { entry: top3[2], rank: 3, height: 96, bg: '#aa4935' },
        ]
      : top3.map((entry, idx) => ({
          entry,
          rank: idx + 1,
          height: idx === 0 ? 150 : 114,
          bg: idx === 0 ? '#d89e00' : '#1368ce',
        }));

  return (
    <div className="stage-shell">
      <ConfettiBurst active={summary.won && !profile.reducedMotion} />

      <div
        style={{
          width: 'min(980px, 100%)',
          margin: '0 auto',
          padding: '28px 20px 56px',
          display: 'grid',
          gap: 20,
        }}
      >
        {/* Podium Hero Card */}
        <section className="card" style={{ textAlign: 'center', display: 'grid', gap: 18, padding: '28px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div className="v62-art-box" style={{ width: 116, height: 116, padding: 8 }}>
              <ThemedArt kind="trophy" palette={palette} paletteKey={paletteKey} alt="Trophy" />
            </div>
          </div>

          <div>
            <div className="kicker" style={{ justifyContent: 'center' }}>
              {summary.mode.toUpperCase()} {de ? 'ENDERGEBNIS' : 'FINAL PODIUM'}
            </div>
            <h1 style={{ fontSize: 'clamp(1.9rem, 3vw, 2.5rem)' }}>
              {summary.mode === 'challenge'
                ? summary.standings.length <= 1
                  ? de
                    ? 'Richtwert gesetzt — fordere Freunde heraus!'
                    : 'Attempt Recorded — Challenge Your Friends!'
                  : summary.won
                    ? de
                      ? 'Spitzenplatz im Freundes-Duell!'
                      : 'Leading the Friend Challenge!'
                    : de
                      ? 'Versuch eingetragen!'
                      : 'Challenge Attempt Recorded!'
                : summary.won
                  ? de
                    ? 'Sieg am Spieltisch!'
                    : 'Victory on the Table!'
                  : de
                    ? 'Starke Runde gespielt!'
                    : 'Well Played Match!'}
            </h1>
          </div>

          {/* Rising Kahoot Podium */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              gap: 14,
              minHeight: 224,
              paddingTop: 12,
            }}
          >
            {podiumOrder.map(({ entry, rank, height, bg }) => (
              <div
                key={`${entry.name}-${rank}`}
                style={{ width: 154, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
              >
                <strong style={{ fontSize: '0.95rem', lineHeight: 1.2 }}>{entry.name}</strong>
                <span className="muted" style={{ fontSize: '0.8rem', fontWeight: 750 }}>
                  {entry.score.toLocaleString()} {entry.score === 1 ? 'pt' : 'pts'}
                </span>
                <motion.div
                  initial={{ height: Math.max(68, Math.round(height * 0.52)), opacity: 0.85 }}
                  animate={{ height, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 210, damping: 20, delay: rank * 0.06 }}
                  style={{
                    width: '100%',
                    minHeight: 68,
                    borderRadius: '16px 16px 8px 8px',
                    background: bg,
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    fontFamily: 'Fredoka, sans-serif',
                    fontSize: '1.8rem',
                    fontWeight: 700,
                    lineHeight: 1,
                    boxShadow: 'inset 0 4px 0 rgba(255,255,255,0.28)',
                  }}
                >
                  #{rank}
                </motion.div>
              </div>
            ))}
          </div>

          {/* Reward Chips */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span className="v62-chip" style={{ cursor: 'default', background: 'color-mix(in srgb, var(--spark) 32%, var(--white))' }}>
              <BrandIcon name="hex" size={16} />
              <span>+{summary.coinsEarned} Hex Coins</span>
            </span>
            <span className="v62-chip" style={{ cursor: 'default' }}>
              <BrandIcon name="star" size={16} />
              <span>+{summary.xpEarned} XP</span>
            </span>
            <span className="v62-chip" style={{ cursor: 'default' }}>
              <BrandIcon name="check" size={16} />
              <span>
                {summary.correct}/{summary.total} {de ? 'Treffer' : 'Correct'}
              </span>
            </span>
          </div>

          {/* Primary Actions */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', paddingTop: 4 }}>
            {summary.mode !== 'daily' && (
              <button type="button" className="btn btn-accent btn-lg btn-sweep" onClick={onPlayAgain}>
                <BrandIcon name="play" size={16} />
                <span>{de ? 'Nochmal spielen' : 'Play Again'}</span>
              </button>
            )}

            {fromParty && onReturnToParty && (
              <button type="button" className="btn btn-gold btn-lg btn-sweep" onClick={onReturnToParty}>
                <BrandIcon name="users" size={16} />
                <span>{de ? 'Zurück zur Party-Abstimmung' : 'Return to Party Vote'}</span>
              </button>
            )}

            {summary.canPublishGhost && !ghostPublished && (
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={async () => {
                  try {
                    await arcadeApi.call({
                      action: 'publishGhost',
                      code: summary.canPublishGhost!.code,
                      token: summary.canPublishGhost!.token,
                    });
                    sfx.fanfare();
                    setGhostPublished(true);
                    onToast(de ? 'Geister-Rekord veröffentlicht!' : 'Published Ghost Record for this pack!', 'success');
                  } catch (e: any) {
                    onToast(e.message || 'Could not publish ghost', 'error');
                  }
                }}
              >
                <BrandIcon name="clock" size={16} />
                <span>{de ? 'Geist veröffentlichen' : 'Publish Ghost Record'}</span>
              </button>
            )}

            {summary.canPublishGhost && ghostPublished && (
              <span
                className="v62-chip"
                style={{
                  cursor: 'default',
                  minHeight: 50,
                  padding: '10px 18px',
                  borderColor: '#26890c',
                  color: '#26890c',
                  fontWeight: 800,
                }}
              >
                <BrandIcon name="check" size={16} />
                <span>{de ? 'Geist-Rekord veröffentlicht ✓' : 'Ghost Record Published ✓'}</span>
              </span>
            )}

            <button type="button" className="btn btn-secondary btn-lg" onClick={onHome}>
              <span>{de ? 'Zur Startseite' : 'Back to Tabletop'}</span>
            </button>
          </div>
        </section>

        {/* ── Shareable Async Friend Challenge Code & Standings Card ── */}
        {summary.mode === 'challenge' && summary.roomCode && (
          <section className="card" style={{ display: 'grid', gap: 12 }}>
            <div className="section-head">
              <div>
                <div className="kicker">{de ? '7-TAGE FREUNDES-DUELL' : '7-DAY ASYNC FRIEND CHALLENGE'}</div>
                <h2 style={{ fontSize: '1.35rem' }}>
                  {de ? 'Teile deinen Duell-Code:' : 'Share Challenge PIN:'} Q-{summary.roomCode}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-gold btn-sm btn-sweep"
                onClick={() => {
                  navigator.clipboard?.writeText(`Q-${summary.roomCode}`).catch(() => {});
                  sfx.click();
                  onToast(
                    de ? `Code Q-${summary.roomCode} kopiert!` : `Copied Q-${summary.roomCode} to clipboard!`,
                    'success'
                  );
                }}
              >
                <span>{de ? 'Code kopieren' : 'Copy Challenge PIN'}</span>
              </button>
            </div>
            <div style={{ display: 'grid', gap: 7 }}>
              {summary.standings.map((row, idx) => (
                <div
                  key={`${row.name}-${idx}`}
                  style={{
                    padding: '9px 13px',
                    borderRadius: 12,
                    background: row.isMe ? 'color-mix(in srgb, var(--green) 11%, var(--white))' : 'var(--soft)',
                    border: row.isMe ? '2px solid var(--green)' : '1px solid var(--line)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <strong>#{idx + 1}</strong>
                    <span style={{ fontWeight: 750 }}>{row.name}</span>
                  </div>
                  <strong style={{ color: 'var(--green)' }}>
                    {row.badge || `${row.score} pts`}
                  </strong>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Animated Hex Conquest Battle Replay (1x / 2x Speed!) ── */}
        {replay && replay.events.length > 0 && (
          <section className="card" style={{ display: 'grid', gap: 14 }}>
            <div className="section-head">
              <div>
                <div className="kicker">BATTLE TIMELINE REPLAY</div>
                <h2 style={{ fontSize: '1.35rem' }}>
                  {de ? 'Schlachtverlauf abspielen' : 'Watch Territorial Capture Replay'} ({replayStep}/{replay.events.length})
                </h2>
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() => {
                    sfx.click();
                    if (replayStep >= replay.events.length) setReplayStep(0);
                    setReplayPlaying((p) => !p);
                  }}
                >
                  <BrandIcon name="play" size={14} />
                  <span>{replayPlaying ? (de ? 'Pause' : 'Pause') : de ? 'Abspielen' : 'Replay'}</span>
                </button>

                {([1, 2] as const).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    className={`v62-chip ${replaySpeed === spd ? 'party-live' : ''}`}
                    style={{ minHeight: 34, padding: '4px 10px' }}
                    onClick={() => setReplaySpeed(spd)}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={replay.events.length}
              value={replayStep}
              onChange={(e) => {
                setReplayPlaying(false);
                setReplayStep(Number(e.target.value));
              }}
              style={{ width: '100%', accentColor: 'var(--green)' }}
            />

            <div
              style={{
                borderRadius: 15,
                background: 'var(--soft)',
                padding: 12,
                border: '1px solid var(--line)',
              }}
            >
              <svg viewBox={replayViewBox} style={{ width: '100%', height: 240, display: 'block' }}>
                {replayTiles.map((t) => {
                  if (t.removed) return null;
                  const [cx, cy] = axialToPixel(t.q, t.r, 12);
                  const fill =
                    t.owner !== null && t.owner !== undefined
                      ? SIDE_COLORS[t.owner % SIDE_COLORS.length]
                      : 'var(--map-c)';
                  const isJustCaptured = replayActiveTileId === t.id;
                  return (
                    <polygon
                      key={t.id}
                      points={hexPolygonPoints(cx, cy, 11.1)}
                      fill={fill}
                      stroke={isJustCaptured ? '#ffd67e' : 'var(--white)'}
                      strokeWidth={isJustCaptured ? 2.4 : 1}
                    />
                  );
                })}
                {replayBridges.map((br) => (
                  <g key={br.key} aria-hidden="true">
                    <line
                      x1={br.x1}
                      y1={br.y1}
                      x2={br.x2}
                      y2={br.y2}
                      stroke={SIDE_COLORS[br.side % SIDE_COLORS.length]}
                      strokeWidth={3.6}
                      strokeOpacity={0.78}
                      strokeLinecap="round"
                    />
                    <line
                      x1={br.x1}
                      y1={br.y1}
                      x2={br.x2}
                      y2={br.y2}
                      stroke="#fffaf0"
                      strokeWidth={1.5}
                      strokeOpacity={0.9}
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </svg>
            </div>
          </section>
        )}

        {/* Question Review List */}
        {summary.review.length > 0 && (
          <section className="card" style={{ display: 'grid', gap: 12 }}>
            <div className="kicker">{de ? 'FRAGEN-RÜCKBLICK' : 'ROUND-BY-ROUND REVIEW'}</div>
            <div style={{ display: 'grid', gap: 8 }}>
              {summary.review.map((r, i) => (
                <div
                  key={i}
                  style={{
                    padding: '11px 14px',
                    borderRadius: 13,
                    background: 'var(--soft)',
                    borderLeft: `4px solid ${r.correct ? '#26890c' : '#e21b3c'}`,
                    display: 'grid',
                    gap: 4,
                  }}
                >
                  <div style={{ fontWeight: 750 }}>
                    <RichQuizText text={r.prompt} flagSize={24} />
                  </div>
                  <div style={{ fontSize: '0.84rem', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                    <span>
                      {de ? 'Deine Wahl:' : 'You:'}{' '}
                      <strong>
                        <RichQuizText text={r.chosen} flagSize={20} />
                      </strong>
                    </span>
                    {!r.correct && (
                      <span style={{ color: '#26890c' }}>
                        {de ? 'Richtig:' : 'Answer:'}{' '}
                        <strong>
                          <RichQuizText text={r.answer} flagSize={20} />
                        </strong>
                      </span>
                    )}
                  </div>
                  {r.note && r.note.trim().toLowerCase() !== r.answer.trim().toLowerCase() && (
                    <div className="muted" style={{ fontSize: '0.8rem' }}>
                      {r.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
