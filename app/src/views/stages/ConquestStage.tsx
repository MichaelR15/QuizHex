import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ActiveGameLaunch, MatchSummary, PlayerProfile } from '../../types';
import { conquestApi } from '../../lib/apiClient';
import { RichQuizText, axialToPixel, computeHexViewBox, hexPolygonPoints } from '../../lib/twemoji';
import { CONQUEST_MAPS } from '../../data/catalog';
import { BrandIcon } from '../../components/BrandIcon';
import { KahootChoiceGrid } from './KahootChoiceGrid';
import { sfx } from '../../lib/sfx';

interface ConquestStageProps {
  launch: ActiveGameLaunch;
  profile: PlayerProfile;
  onExit: () => void;
  onFinish: (summary: MatchSummary) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const SIDE_COLORS = ['#ba5941', '#1c70c8', '#2a8f56', '#8d4ba4'];
const SIDE_LIGHT = ['#f2cbb9', '#c2dcf8', '#c6ebd6', '#e3ccf0'];

export const ConquestStage: React.FC<ConquestStageProps> = ({
  launch,
  profile,
  onExit,
  onFinish,
  onToast,
}) => {
  const de = profile.lang === 'de';
  const [token, setToken] = useState<string>(launch.existingToken || '');
  const [state, setState] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [chosenChoice, setChosenChoice] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [recentCapture, setRecentCapture] = useState<{
    tileId: string;
    stolen: boolean;
    side: number;
    at: number;
  } | null>(null);
  const lastCaptureAtRef = useRef<number>(0);
  const finishedRef = useRef(false);

  // Initialize room (create or join or fetch existing)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        let res: any;
        if (launch.joinCode && launch.existingToken) {
          res = await conquestApi.call({
            action: 'state',
            code: launch.joinCode,
            token: launch.existingToken,
          });
          if (alive) {
            setToken(launch.existingToken);
            setState(res.state);
          }
        } else if (launch.joinCode) {
          res = await conquestApi.call({
            action: 'join',
            code: launch.joinCode,
            name: profile.name,
            avatar: profile.avatar,
          });
          if (alive) {
            setToken(res.token);
            setState(res.state);
          }
        } else {
          res = await conquestApi.call({
            action: 'create',
            name: profile.name,
            avatar: profile.avatar,
            map: launch.mapId || 'kingdom',
            size: launch.conquestScale || 3,
            mode: launch.conquestMode || 'classic',
            tempo: launch.conquestTempo || 'round',
            pack: launch.packId || 'mixed',
            solo: launch.solo !== false,
            bots: launch.conquestBots || 2,
            botSkill: launch.conquestBotSkill || 'medium',
            rounds: launch.conquestRounds || 10,
            worldRules: launch.conquestWorldRules !== false,
            powers: launch.conquestPowers !== false,
            campaign: launch.conquestCampaign,
            customTiles: launch.conquestCustomTiles,
          });
          if (alive) {
            setToken(res.token);
            setState(res.state);
          }
        }
      } catch (e: any) {
        if (alive) {
          onToast(e.message || 'Could not start Hex Conquest', 'error');
          onExit();
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [launch]);

  // Reset local selected choice whenever qid changes
  useEffect(() => {
    setChosenChoice(null);
  }, [state?.me?.qid, state?.round]);

  // Live clock + server polling so bots answer & capture in real time
  useEffect(() => {
    const clockId = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(clockId);
  }, []);

  useEffect(() => {
    if (!state?.code || !token || state?.phase === 'finished') return;
    const pollId = setInterval(async () => {
      try {
        const res = await conquestApi.call({ action: 'state', code: state.code, token });
        setState(res.state);
      } catch {}
    }, 1050);
    return () => clearInterval(pollId);
  }, [state?.code, state?.phase, token]);

  // Finish transition
  useEffect(() => {
    if (!state || state.phase !== 'finished' || finishedRef.current) return;
    finishedRef.current = true;
    const meSide = state.me?.side ?? 0;
    const won = Array.isArray(state.winner) && state.winner.includes(meSide);
    if (won) sfx.fanfare();

    const scoreBySide = new Map<number, { points: number; tiles: number }>();
    for (const s of state.scores || []) scoreBySide.set(s.side, s);

    const standings = [...(state.players || [])]
      .map((pl: any) => ({
        name: pl.name,
        avatar: pl.avatar || 'HX',
        score: scoreBySide.get(pl.side)?.points ?? pl.captures * 2,
        isMe: !!pl.isMe,
        badge: `${scoreBySide.get(pl.side)?.tiles ?? 0} Hexes`,
      }))
      .sort((a, b) => b.score - a.score);

    const myHistory = (state.history || []).filter(
      (h: any) => h.type === 'answer' && h.side === meSide
    );

    onFinish({
      mode: 'conquest',
      packId: state.pack,
      roomCode: state.code,
      won,
      score: scoreBySide.get(meSide)?.points ?? 0,
      correct: state.me?.correct ?? 0,
      total: Math.max(1, state.me?.attempts ?? 1),
      coinsEarned: 15 + (state.me?.captures ?? 0) * 4 + (won ? 20 : 0),
      xpEarned: 35 + (state.me?.correct ?? 0) * 12 + (won ? 40 : 0),
      conquestReplay: state.replay
        ? {
            initial: state.replay.initial || [],
            events: state.replay.events || [],
            tiles: (state.tiles || []).map((t: any) => ({
              id: t.id,
              q: t.q,
              r: t.r,
              bonus: t.bonus,
              special: t.special,
            })),
            players: (state.players || []).map((p: any) => ({ name: p.name, side: p.side })),
          }
        : undefined,
      standings,
      review: myHistory.map((h: any) => ({
        prompt: de ? h.deText || h.text : h.text,
        chosen: h.correct ? (de ? h.deAnswer || h.answer : h.answer) : de ? 'Verfehlt' : 'Missed',
        answer: de ? h.deAnswer || h.answer : h.answer,
        correct: !!h.correct,
        note: de ? h.deExplanation || h.explanation : h.explanation,
      })),
    });
  }, [state?.phase]);

  // Fixed deterministic SVG viewBox — NEVER collapses to 0x0!
  const tiles: any[] = state?.tiles || [];
  const viewBox = useMemo(() => computeHexViewBox(tiles, 13, 18), [tiles]);
  const legalSet = useMemo(() => new Set<string>(state?.legal || []), [state?.legal]);

  // Friendly adjacency bridges (+1 bonus point per 2 connected friendly hexes)
  const friendlyBridges = useMemo(() => {
    const owned = tiles.filter((t: any) => !t.removed && t.owner !== null && t.owner !== undefined);
    const bridges: { key: string; x1: number; y1: number; x2: number; y2: number; side: number }[] = [];
    for (let i = 0; i < owned.length; i++) {
      const a = owned[i];
      for (let j = i + 1; j < owned.length; j++) {
        const b = owned[j];
        if (a.owner !== b.owner) continue;
        const dq = a.q - b.q;
        const dr = a.r - b.r;
        const dist = (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
        if (dist === 1) {
          const [x1, y1] = axialToPixel(a.q, a.r, 13);
          const [x2, y2] = axialToPixel(b.q, b.r, 13);
          bridges.push({ key: `${a.id}-${b.id}`, x1, y1, x2, y2, side: a.owner });
        }
      }
    }
    return bridges;
  }, [tiles]);

  // Trigger 1.6s tile-capture pulse whenever a capture occurs
  useEffect(() => {
    const last = state?.last;
    if (!last || last.type !== 'capture' || !last.tile || !last.at) return;
    if (last.at === lastCaptureAtRef.current) return;
    lastCaptureAtRef.current = last.at;
    setRecentCapture({
      tileId: last.tile,
      stolen: typeof last.previous === 'number' && last.previous !== last.side,
      side: typeof last.side === 'number' ? last.side : 0,
      at: last.at,
    });
    const timer = setTimeout(() => {
      setRecentCapture((prev) => (prev?.at === last.at ? null : prev));
    }, 1600);
    return () => clearTimeout(timer);
  }, [state?.last?.at, state?.last?.tile, state?.last?.type]);

  if (loading || !state) {
    return (
      <div className="stage-shell" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <h2>{de ? 'Hex-Schlachtfeld wird aufgebaut…' : 'Preparing Hex Conquest Battlefield…'}</h2>
        </div>
      </div>
    );
  }

  const mapMeta = CONQUEST_MAPS.find((m) => m.id === state.map);
  const mapLabel =
    state.map === 'custom'
      ? de
        ? 'Eigene Hex-Welt'
        : 'Custom Hex World'
      : mapMeta
        ? de
          ? mapMeta.deName
          : mapMeta.name
        : state.map;

  const remainingSec = state.deadline
    ? Math.max(0, Math.ceil((state.deadline - nowMs) / 1000))
    : 0;
  const matchEndSec =
    state.tempo === 'rush' && state.endAt
      ? Math.max(0, Math.ceil((state.endAt - nowMs) / 1000))
      : 0;
  const cooldownSec =
    state.me?.status === 'cooldown' && state.me?.nextAt
      ? Math.max(1, Math.ceil((state.me.nextAt - nowMs) / 1000))
      : 0;
  const meStatus = state.me?.status || 'waiting';
  const q = state.question;
  const rawQText = q ? (de ? q.de?.text || q.text : q.text) : '';
  const qText = rawQText ? rawQText.charAt(0).toUpperCase() + rawQText.slice(1) : '';
  const qOpts: string[] = q ? (de ? q.de?.options || q.options : q.options) : [];
  const scoutHintIdx =
    typeof state.powers?.hint === 'number' ? [state.powers.hint] : [];

  const handleAnswer = async (choice: number) => {
    if (chosenChoice !== null || !state.me?.qid) return;
    setChosenChoice(choice);
    sfx.click();
    try {
      const res = await conquestApi.call({
        action: 'answer',
        code: state.code,
        token,
        choice,
        qid: state.me.qid,
      });
      if (res.state?.me?.status === 'claim') sfx.correct();
      setState(res.state);
    } catch (e: any) {
      setChosenChoice(null);
      onToast(e.message || 'Answer rejected', 'error');
    }
  };

  const handleCapture = async (tileId: string) => {
    if (!legalSet.has(tileId) || !state.me?.qid) return;
    const targetTile = tiles.find((t: any) => t.id === tileId);
    const prevSide = targetTile?.owner;
    const prevOwnerName =
      typeof prevSide === 'number'
        ? state.players.find((x: any) => x.side === prevSide)?.name
        : null;
    sfx.correct();
    try {
      const res = await conquestApi.call({
        action: 'capture',
        code: state.code,
        token,
        tile: tileId,
        qid: state.me.qid,
      });
      if (prevOwnerName) {
        onToast(
          de ? `Gebiet von ${prevOwnerName} erobert!` : `Stole territory from ${prevOwnerName}!`,
          'success'
        );
      }
      setState(res.state);
    } catch (e: any) {
      onToast(e.message || 'Could not claim tile', 'error');
    }
  };

  const handlePower = async (kind: 'scout' | 'airlift') => {
    if (!state.me?.qid) return;
    sfx.vote();
    try {
      const res = await conquestApi.call({
        action: 'power',
        code: state.code,
        token,
        kind,
        qid: state.me.qid,
      });
      setState(res.state);
      onToast(
        kind === 'scout'
          ? de
            ? 'Späher aktiv: Eine falsche Antwort wurde gestrichen!'
            : 'Scout deployed: 1 wrong answer eliminated!'
          : de
            ? 'Luftbrücke aktiv: Jedes neutrale Feld ist jetzt erreichbar!'
            : 'Airlift deployed: You can drop onto ANY neutral hex!',
        'success'
      );
    } catch (e: any) {
      onToast(e.message || 'Power unavailable', 'error');
    }
  };

  return (
    <div className="stage-shell">
      <header className="stage-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span className="v62-chip" style={{ cursor: 'default' }}>
            <BrandIcon name="conquest" size={16} />
            <span>H-{state.code}</span>
          </span>
          <strong>
            {mapLabel} ·{' '}
            {state.tempo === 'rush'
              ? de
                ? 'Echtzeit-Rush'
                : 'Real-Time Rush'
              : `${de ? 'Runde' : 'Round'} ${state.round}/${state.roundLimit}`}
          </strong>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {state.tempo === 'rush' && matchEndSec > 0 && (
            <span className="v62-chip" style={{ cursor: 'default' }}>
              <BrandIcon name="clock" size={15} />
              <span>
                {de ? 'Match' : 'Match'} {Math.floor(matchEndSec / 60)}:{String(matchEndSec % 60).padStart(2, '0')}
              </span>
            </span>
          )}
          {meStatus === 'cooldown' ? (
            <span className="v62-chip" style={{ cursor: 'default', borderColor: '#e21b3c', color: '#e21b3c' }}>
              <BrandIcon name="clock" size={15} />
              <span>{de ? `Abklingzeit ${cooldownSec}s` : `Cooldown ${cooldownSec}s`}</span>
            </span>
          ) : (
            remainingSec > 0 &&
            !(state.tempo === 'rush' && remainingSec === matchEndSec) && (
              <span className="v62-chip" style={{ cursor: 'default', borderColor: remainingSec <= 5 ? '#e21b3c' : 'var(--line)' }}>
                <BrandIcon name="clock" size={15} />
                <span>{remainingSec}s</span>
              </span>
            )
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExit}>
            {de ? 'Beenden' : 'Exit Battle'}
          </button>
        </div>
      </header>

      <div className="stage-body">
        {/* Left: Persistent Non-Collapsing SVG Hex Map + Active Action Card */}
        <div style={{ display: 'grid', gap: 16 }}>
          {/* Lobby Controls */}
          {state.phase === 'lobby' && (
            <section className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div className="kicker">CONQUEST LOBBY · PIN H-{state.code}</div>
                <h2 style={{ fontSize: '1.35rem' }}>
                  {state.players.length}/4 {de ? 'Kommandanten bereit' : 'Commanders Ready'}
                </h2>
              </div>
              {state.me?.host && (
                <div style={{ display: 'flex', gap: 8 }}>
                  {state.players.length < 4 && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={async () => {
                        const res = await conquestApi.call({ action: 'bot', code: state.code, token });
                        setState(res.state);
                      }}
                    >
                      <BrandIcon name="bot" size={15} />
                      <span>{de ? '+ KI-Rivale' : '+ Add Bot'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-accent btn-sweep"
                    disabled={state.players.length < 2}
                    onClick={async () => {
                      sfx.launch();
                      const res = await conquestApi.call({ action: 'start', code: state.code, token });
                      setState(res.state);
                    }}
                  >
                    <BrandIcon name="play" size={15} />
                    <span>{de ? 'Schlacht starten!' : 'Start Conquest!'}</span>
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Persistent Hex Battlefield SVG */}
          <section
            className="card"
            style={{
              padding: 16,
              background: 'linear-gradient(155deg, var(--white), var(--soft))',
              display: 'grid',
              gap: 10,
            }}
          >
            <div className="section-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: meStatus === 'claim' ? '#26890c' : SIDE_COLORS[state.me?.side ?? 0],
                  }}
                />
                <strong style={{ fontSize: '0.95rem' }}>
                  {meStatus === 'claim'
                    ? de
                      ? 'TREFFER! Klicke auf ein gold-markiertes Hex-Feld zum Erobern!'
                      : 'CORRECT! Click any gold-outlined hex tile to capture territory!'
                    : meStatus === 'question'
                      ? de
                        ? 'Beantworte die Frage unten, um anzugreifen!'
                        : 'Answer the trivia prompt below to unlock your territorial strike!'
                      : meStatus === 'cooldown'
                        ? de
                          ? `Knapp daneben! ${cooldownSec}s Abklingzeit — nächste Frage folgt sofort…`
                          : `Missed! ${cooldownSec}s cooldown — next trivia strike loading…`
                        : de
                          ? 'Rivalen ziehen — Karte aktualisiert live…'
                          : 'Rivals resolving moves on the board…'}
                </strong>
              </div>

              {/* Tactical Powers */}
              {state.powers && (
                <div style={{ display: 'flex', gap: 6 }}>
                  {meStatus === 'question' && state.powers.scout && (
                    <button type="button" className="btn btn-gold btn-sm" onClick={() => handlePower('scout')}>
                      <BrandIcon name="search" size={14} />
                      <span>{de ? 'Späher (50/50)' : 'Scout Hint'}</span>
                    </button>
                  )}
                  {meStatus === 'claim' && state.powers.airlift && (
                    <button type="button" className="btn btn-gold btn-sm" onClick={() => handlePower('airlift')}>
                      <BrandIcon name="bolt" size={14} />
                      <span>{de ? 'Luftbrücke' : 'Airlift Jump'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div
              style={{
                width: '100%',
                minHeight: 310,
                borderRadius: 16,
                background: 'color-mix(in srgb, var(--halo) 16%, var(--paper))',
                border: '1px solid var(--line)',
                padding: 10,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <svg
                viewBox={viewBox}
                style={{ width: '100%', height: 320, display: 'block' }}
                aria-label="Hex Conquest Tactical Board"
              >
                {tiles.map((t: any) => {
                  if (t.removed) return null;
                  const [cx, cy] = axialToPixel(t.q, t.r, 13);
                  const isLegal = legalSet.has(t.id);
                  const owned = t.owner !== null && t.owner !== undefined;
                  const fill = owned
                    ? SIDE_COLORS[t.owner % SIDE_COLORS.length]
                    : t.bonus
                      ? 'var(--map-b)'
                      : 'var(--map-c)';
                  return (
                    <g
                      key={t.id}
                      style={{ cursor: isLegal ? 'pointer' : 'default' }}
                      onClick={() => isLegal && handleCapture(t.id)}
                    >
                      <polygon
                        points={hexPolygonPoints(cx, cy, 12.1)}
                        fill={fill}
                        fillOpacity={owned ? 0.92 : 0.72}
                        stroke={isLegal ? '#ffd67e' : 'var(--white)'}
                        strokeWidth={isLegal ? 2.4 : 1.1}
                      />
                    </g>
                  );
                })}

                {/* Glowing Adjacency Link Bridges (+1 pt per 2 connected friendly hexes) */}
                <g aria-hidden="true" style={{ pointerEvents: 'none' }}>
                  {friendlyBridges.map((br) => {
                    const col = SIDE_COLORS[br.side % SIDE_COLORS.length];
                    return (
                      <g key={br.key}>
                        <line
                          x1={br.x1}
                          y1={br.y1}
                          x2={br.x2}
                          y2={br.y2}
                          stroke={col}
                          strokeWidth={4.2}
                          strokeOpacity={0.75}
                          strokeLinecap="round"
                        />
                        <line
                          x1={br.x1}
                          y1={br.y1}
                          x2={br.x2}
                          y2={br.y2}
                          stroke="#fffaf0"
                          strokeWidth={1.7}
                          strokeOpacity={0.88}
                          strokeLinecap="round"
                        />
                      </g>
                    );
                  })}
                </g>

                {/* Tile Overlays (Legal indicators, Capitals, +2/+3 Badges, & Capture Shockwave Pulse) */}
                {tiles.map((t: any) => {
                  if (t.removed) return null;
                  const [cx, cy] = axialToPixel(t.q, t.r, 13);
                  const isLegal = legalSet.has(t.id);
                  const owned = t.owner !== null && t.owner !== undefined;
                  const isPulsing = recentCapture?.tileId === t.id && !profile.reducedMotion;
                  return (
                    <g key={`ov-${t.id}`} style={{ pointerEvents: 'none' }}>
                      {isPulsing && (
                        <g key={`pulse-${recentCapture!.at}`}>
                          <polygon
                            className="hex-capture-pulse"
                            points={hexPolygonPoints(cx, cy, 12.4)}
                            fill="none"
                            stroke={recentCapture!.stolen ? '#ffd67e' : '#ffffff'}
                          />
                          <circle
                            className="hex-capture-ring"
                            cx={cx}
                            cy={cy}
                            r={10}
                            fill="none"
                            stroke={
                              recentCapture!.stolen
                                ? '#ffd67e'
                                : SIDE_COLORS[recentCapture!.side % SIDE_COLORS.length]
                            }
                            strokeWidth={2.2}
                          />
                        </g>
                      )}
                      {isLegal && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={4.2}
                          fill="#ffd67e"
                          stroke="#382515"
                          strokeWidth={1}
                        />
                      )}
                      {t.capital !== null && t.capital !== undefined && (
                        <text
                          x={cx}
                          y={cy + 3.4}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="900"
                          fill="#ffffff"
                        >
                          ★
                        </text>
                      )}
                      {t.capital === null && t.bonus && !isLegal && (() => {
                        const bonusVal =
                          state.worldRules && t.special
                            ? ({ city: 3, port: 2, airport: 2, resource: 3 } as Record<string, number>)[t.special] || 3
                            : 3;
                        return (
                          <text
                            x={cx}
                            y={cy + 3}
                            textAnchor="middle"
                            fontSize="7.5"
                            fontWeight="800"
                            fill={owned ? '#ffffff' : '#5a3c28'}
                          >
                            +{bonusVal}
                          </text>
                        );
                      })()}
                    </g>
                  );
                })}
              </svg>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.76rem',
                color: 'var(--muted)',
                fontWeight: 700,
                padding: '0 4px',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <span>
                {de
                  ? 'Leuchtende Brücken = verbundene Gebiete (+1 Bonuspunkt je 2 Verbindungen)'
                  : 'Glowing bridges = linked friendly hexes (+1 bonus pt per 2 links)'}
              </span>
              {friendlyBridges.length > 0 && (
                <span>
                  {friendlyBridges.length} {friendlyBridges.length === 1 ? (de ? 'Verbindung' : 'active link') : de ? 'Verbindungen' : 'active links'}
                </span>
              )}
            </div>
          </section>

          {/* Active Question Panel */}
          {q && meStatus === 'question' && (
            <section className="card" style={{ display: 'grid', gap: 16 }}>
              <h2 style={{ fontSize: 'clamp(1.2rem, 2vw, 1.5rem)' }}>
                <RichQuizText text={qText} flagSize={34} />
              </h2>
              <KahootChoiceGrid
                options={qOpts}
                chosenIndex={chosenChoice}
                hiddenIndices={scoutHintIdx}
                disabled={chosenChoice !== null}
                onSelect={handleAnswer}
              />
            </section>
          )}

          {/* Feedback Banner when waiting after answer */}
          {state.me?.feedback && meStatus !== 'question' && (
            <section
              className="card"
              style={{
                padding: '13px 16px',
                borderColor: state.me.feedback.correct ? '#26890c' : '#e21b3c',
                background: state.me.feedback.correct
                  ? 'color-mix(in srgb, #26890c 10%, var(--white))'
                  : 'color-mix(in srgb, #e21b3c 10%, var(--white))',
              }}
            >
              <div style={{ fontWeight: 800 }}>
                {state.me.feedback.correct
                  ? de
                    ? 'Richtig beantwortet!'
                    : 'Strike successful!'
                  : `${de ? 'Richtige Antwort:' : 'Correct answer:'} ${
                      de ? state.me.feedback.deAnswer || state.me.feedback.answer : state.me.feedback.answer
                    }`}
              </div>
            </section>
          )}
        </div>

        {/* Right: Faction Territory Standings & Battle Feed */}
        <aside className="card" style={{ display: 'grid', gap: 14 }}>
          <div className="kicker">{de ? 'FRAKTIONEN & GEBIETE' : 'TERRITORY STANDINGS'}</div>
          <div style={{ display: 'grid', gap: 8 }}>
            {(state.players || []).map((pl: any) => {
              const sc = (state.scores || []).find((s: any) => s.side === pl.side);
              const color = SIDE_COLORS[pl.side % SIDE_COLORS.length];
              const bg = SIDE_LIGHT[pl.side % SIDE_LIGHT.length];
              return (
                <div
                  key={pl.name}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 13,
                    background: pl.isMe ? bg : 'var(--soft)',
                    border: `2px solid ${color}`,
                    color: pl.isMe ? '#241917' : 'var(--ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 4,
                        background: color,
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                        {pl.name} {pl.isMe ? (de ? '(Du)' : '(You)') : ''}
                      </div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.78, fontWeight: 700 }}>
                        {sc?.tiles ?? 0}{' '}
                        {(sc?.tiles ?? 0) === 1
                          ? de
                            ? 'Feld'
                            : 'hex'
                          : de
                            ? 'Felder'
                            : 'hexes'}
                        {Math.floor((sc?.links ?? 0) / 2) > 0
                          ? ` · +${Math.floor((sc?.links ?? 0) / 2)} ${de ? 'Brücken' : 'link'}`
                          : ''}{' '}
                        ·{' '}
                        {pl.status === 'question'
                          ? de
                            ? 'Antwortet'
                            : 'Answering'
                          : pl.status === 'answered'
                            ? de
                              ? 'Eingeloggt'
                              : 'Locked in'
                            : pl.status === 'claim'
                              ? de
                                ? 'Erobert Feld'
                                : 'Claiming hex'
                              : pl.status === 'cooldown'
                                ? de
                                  ? 'Abklingzeit'
                                  : 'Cooldown'
                                : de
                                  ? 'Bereit'
                                  : 'Ready'}
                      </div>
                    </div>
                  </div>
                  <strong style={{ fontSize: '1.1rem' }}>{sc?.points ?? 0}</strong>
                </div>
              );
            })}
          </div>

          {state.last && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                background: 'var(--soft)',
                border: '1px solid var(--line)',
                fontSize: '0.82rem',
                fontWeight: 700,
              }}
            >
              {state.last.type === 'capture'
                ? (() => {
                    const stolenFrom =
                      typeof state.last.previous === 'number'
                        ? state.players.find((x: any) => x.side === state.last.previous)?.name
                        : null;
                    return stolenFrom
                      ? de
                        ? `${state.last.player} eroberte ein Gebiet von ${stolenFrom}!`
                        : `${state.last.player} stole a hex from ${stolenFrom}!`
                      : de
                        ? `${state.last.player} besetzte ein neutrales Gebiet!`
                        : `${state.last.player} claimed a neutral hex!`;
                  })()
                : state.last.type === 'shrink'
                  ? de
                    ? 'Küstenfelder versinken im Meer!'
                    : 'Survival tide! Coastal hexes sank into the sea!'
                  : `${state.last.correct} ${
                      state.last.correct === 1
                        ? de
                          ? 'Kommandant lag richtig'
                          : 'commander answered right'
                        : de
                          ? 'Kommandanten lagen richtig'
                          : 'commanders answered right'
                    }`}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
