import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ActiveGameLaunch, MatchSummary, PlayerProfile } from '../../types';
import { interactiveApi } from '../../lib/apiClient';
import { BrandIcon } from '../../components/BrandIcon';
import { KahootChoiceGrid } from './KahootChoiceGrid';
import { sfx } from '../../lib/sfx';

interface InteractiveStageProps {
  launch: ActiveGameLaunch;
  profile: PlayerProfile;
  onExit: () => void;
  onFinish: (summary: MatchSummary) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

function basePath(): string {
  return (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
}

function snapStep(val: number, min: number, max: number, step = 1): number {
  const safeStep = step > 0 ? step : 1;
  const num = Number.isFinite(val) ? val : min;
  const clamped = Math.max(min, Math.min(max, num));
  return Math.max(min, Math.min(max, min + Math.round((clamped - min) / safeStep) * safeStep));
}
function bi(v: any, de: boolean): string {
  if (Array.isArray(v)) return String(de ? v[1] ?? v[0] : v[0]);
  return String(v ?? '');
}

export const InteractiveStage: React.FC<InteractiveStageProps> = ({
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
  const [nowMs, setNowMs] = useState<number>(Date.now());

  // Format-specific interactive inputs
  const [draftPin, setDraftPin] = useState<[number, number] | null>(null);
  const [sliderVal, setSliderVal] = useState<number>(50);
  const [routePath, setRoutePath] = useState<string[]>([]);
  const [chosenOpt, setChosenOpt] = useState<number | null>(null);

  const reviewRef = useRef<{ prompt: string; chosen: string; answer: string; correct: boolean }[]>([]);
  const recordedRoundsRef = useRef<Set<number>>(new Set());
  const finishedRef = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        let res: any;
        if (launch.joinCode && launch.existingToken) {
          res = await interactiveApi.call({ action: 'state', code: launch.joinCode, token: launch.existingToken });
          if (alive) {
            setToken(launch.existingToken);
            setState(res.state);
          }
        } else if (launch.joinCode) {
          res = await interactiveApi.call({ action: 'join', code: launch.joinCode, name: profile.name });
          if (alive) {
            setToken(res.token);
            setState(res.state);
          }
        } else {
          res = await interactiveApi.call({
            action: 'create',
            name: profile.name,
            pack: launch.interactivePack || 'mixed',
            kind: launch.interactiveKind || 'mixed',
            count: launch.interactiveCount || 10,
            solo: launch.solo !== false,
            bots: launch.interactiveBots || 0,
          });
          if (alive) {
            setToken(res.token);
            setState(res.state);
          }
        }
      } catch (e: any) {
        if (alive) {
          onToast(e.message || 'Could not start Interactive Arena', 'error');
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

  // Reset interactive controls on round change
  useEffect(() => {
    setDraftPin(null);
    setChosenOpt(null);
    const q = state?.question;
    if (q?.kind === 'closest') {
      const mid = Math.round(((q.min + q.max) / 2) / (q.step || 1)) * (q.step || 1);
      setSliderVal(mid);
    }
    if (q?.kind === 'route' && q.from) {
      setRoutePath([q.from]);
    } else {
      setRoutePath([]);
    }
  }, [state?.round]);

  // Record reveal results
  useEffect(() => {
    if (!state || state.phase !== 'reveal' || !state.question) return;
    if (recordedRoundsRef.current.has(state.round)) return;
    recordedRoundsRef.current.add(state.round);
    const q = state.question;
    const myLast = (state.last || []).find((x: any) => x.slot === state.me?.slot);
    if (myLast?.hit || (myLast?.points ?? 0) >= 600) sfx.correct();
    else sfx.wrong();

    const prompt = bi(q.title, de);
    let chosenStr = '—';
    let answerStr = '';
    if (q.kind === 'pin') {
      chosenStr = myLast?.error != null ? `${Math.round(myLast.error)} km off` : 'No pin';
      answerStr = q.answer || '';
    } else if (q.kind === 'closest') {
      chosenStr = myLast?.value != null ? `${myLast.value} ${bi(q.unit, de)}` : '—';
      answerStr = `${q.target} ${bi(q.unit, de)}`;
    } else if (q.kind === 'route') {
      chosenStr = Array.isArray(myLast?.value) ? myLast.value.join(' → ') : '—';
      answerStr = `${q.from} → … → ${q.to}`;
    } else if (Array.isArray(q.options)) {
      chosenStr = typeof myLast?.value === 'number' && q.options[myLast.value] ? bi(q.options[myLast.value], de) : '—';
      answerStr = typeof q.correct === 'number' && q.options[q.correct] ? bi(q.options[q.correct], de) : '';
    }
    reviewRef.current.push({
      prompt,
      chosen: chosenStr,
      answer: answerStr,
      correct: !!myLast?.hit,
    });
  }, [state?.phase, state?.round]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  // Poll server (needed for progressive image/clues unlock + multiplayer)
  useEffect(() => {
    if (!state?.code || !token || state?.phase === 'finished') return;
    const id = setInterval(async () => {
      try {
        const res = await interactiveApi.call({ action: 'state', code: state.code, token });
        setState(res.state);
      } catch {}
    }, 1000);
    return () => clearInterval(id);
  }, [state?.code, state?.phase, token]);

  useEffect(() => {
    if (!state || state.phase !== 'finished' || finishedRef.current) return;
    finishedRef.current = true;
    const meSlot = state.me?.slot ?? 0;
    const mePl = (state.players || []).find((p: any) => p.isMe);
    const won = Array.isArray(state.winner) && state.winner.includes(meSlot);
    if (won) sfx.fanfare();

    onFinish({
      mode: 'interactive',
      packId: state.pack,
      roomCode: state.code,
      won,
      score: mePl?.score ?? 0,
      correct: mePl?.hits ?? 0,
      total: Math.max(1, state.count || 10),
      coinsEarned: 14 + (mePl?.hits ?? 0) * 3 + (won ? 15 : 0),
      xpEarned: 32 + (mePl?.hits ?? 0) * 12,
      standings: [...(state.players || [])]
        .sort((a: any, b: any) => b.score - a.score)
        .map((p: any) => ({
          name: p.name,
          avatar: 'AR',
          score: p.score,
          isMe: !!p.isMe,
          badge: `${p.hits}/${state.count} hits`,
        })),
      review: reviewRef.current,
    });
  }, [state?.phase]);

  const submitValue = async (rawValue: any) => {
    if (!state || state.me?.answered || state.phase !== 'question') return;
    const activeQ = state.question;
    const value =
      activeQ?.kind === 'closest'
        ? snapStep(Number(rawValue), activeQ.min, activeQ.max, activeQ.step || 1)
        : rawValue;
    if (activeQ?.kind === 'closest') setSliderVal(value);
    sfx.click();
    try {
      const res = await interactiveApi.call({
        action: 'answer',
        code: state.code,
        token,
        round: state.round,
        value,
      });
      setState(res.state);
    } catch (e: any) {
      onToast(e.message || 'Invalid puzzle answer', 'error');
    }
  };

  const q = state?.question;
  const optionStrings = useMemo(
    () => (Array.isArray(q?.options) ? q.options.map((o: any) => bi(o, de)) : []),
    [q?.options, de]
  );

  if (loading || !state) {
    return (
      <div className="stage-shell" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="card" style={{ padding: 32 }}>
          <h2>{de ? 'Interaktive Arena lädt…' : 'Loading Interactive Arena…'}</h2>
        </div>
      </div>
    );
  }

  const remainingSec = state.deadline ? Math.max(0, Math.ceil((state.deadline - nowMs) / 1000)) : 0;
  const timerPct = state.phase === 'question' ? Math.min(100, (remainingSec / 30) * 100) : 0;
  const isReveal = state.phase === 'reveal';
  const myLast = (state.last || []).find((x: any) => x.slot === state.me?.slot);

  return (
    <div className="stage-shell">
      <header className="stage-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="v62-chip" style={{ cursor: 'default' }}>
            <BrandIcon name="target" size={15} />
            <span>I-{state.code}</span>
          </span>
          <strong>
            {de ? 'Rätsel' : 'Puzzle'} {Math.max(1, state.round)}/{state.count}
          </strong>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {remainingSec > 0 && (
            <span className="v62-chip" style={{ cursor: 'default' }}>
              <BrandIcon name="clock" size={14} />
              <span>{remainingSec}s</span>
            </span>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExit}>
            {de ? 'Beenden' : 'Exit'}
          </button>
        </div>
      </header>

      <div className="stage-body">
        <div style={{ display: 'grid', gap: 16 }}>
          {state.phase === 'question' && (
            <div className="timer-track">
              <div className="timer-fill" style={{ width: `${timerPct}%`, background: 'var(--green)' }} />
            </div>
          )}

          {state.phase === 'lobby' && (
            <section className="card" style={{ display: 'grid', gap: 16 }}>
              <div className="section-head">
                <div>
                  <div className="kicker">INTERACTIVE ARENA LOBBY · PIN I-{state.code}</div>
                  <h2 style={{ fontSize: '1.45rem' }}>
                    {state.players.length}/8{' '}
                    {state.players.length === 1
                      ? de
                        ? 'Spieler im Raum'
                        : 'Player Seated'
                      : de
                        ? 'Spieler im Raum'
                        : 'Players Seated'}
                  </h2>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm btn-sweep"
                    onClick={() => {
                      navigator.clipboard?.writeText(`I-${state.code}`).catch(() => {});
                      sfx.click();
                      onToast(
                        de ? `Code I-${state.code} kopiert!` : `Copied I-${state.code} to clipboard!`,
                        'success'
                      );
                    }}
                  >
                    <span>{de ? 'Code kopieren' : 'Copy PIN'}</span>
                  </button>

                  {state.me?.host && !state.solo && state.players.length < 8 && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={async () => {
                        sfx.click();
                        try {
                          const res = await interactiveApi.call({ action: 'bot', code: state.code, token });
                          setState(res.state);
                          onToast(
                            de ? 'KI-Rivale zur Arena hinzugefügt!' : 'AI Rival added to Arena table!',
                            'success'
                          );
                        } catch (e: any) {
                          onToast(e.message || 'Could not add bot', 'error');
                        }
                      }}
                    >
                      <BrandIcon name="bot" size={15} />
                      <span>{de ? '+ KI-Rivale' : '+ Add Bot'}</span>
                    </button>
                  )}

                  {state.me?.host && (
                    <button
                      type="button"
                      className="btn btn-accent btn-sweep"
                      disabled={state.players.length < (state.solo ? 1 : 2)}
                      onClick={async () => {
                        sfx.launch();
                        try {
                          const res = await interactiveApi.call({ action: 'start', code: state.code, token });
                          setState(res.state);
                        } catch (e: any) {
                          onToast(e.message || 'Could not start Arena', 'error');
                        }
                      }}
                    >
                      <BrandIcon name="play" size={15} />
                      <span>{de ? 'Arena starten!' : 'Start Arena!'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(state.players || []).map((pl: any) => (
                  <span
                    key={pl.slot}
                    className="voter-chip"
                    style={{
                      padding: '6px 12px',
                      borderColor: pl.isMe ? 'var(--green)' : 'var(--line)',
                    }}
                  >
                    <BrandIcon name={pl.bot ? 'bot' : pl.host ? 'crown' : 'user'} size={14} />
                    <span>{pl.name}</span>
                    {pl.bot && (
                      <span className="muted" style={{ fontSize: '0.7rem' }}>
                        ({de ? 'KI' : 'AI'})
                      </span>
                    )}
                  </span>
                ))}
              </div>

              {state.players.length < 2 && !state.solo && (
                <p className="muted" style={{ fontSize: '0.86rem' }}>
                  {de
                    ? `Teile den Code I-${state.code} mit Freunden oder füge KI-Rivalen hinzu, um Plätze aufzufüllen!`
                    : `Share PIN I-${state.code} with friends or click "+ Add Bot" to fill open Arena seats with AI rivals!`}
                </p>
              )}
            </section>
          )}

          {q && (
            <section className="card" style={{ display: 'grid', gap: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="kicker">{String(q.kind).toUpperCase()} FORMAT</span>
                {q.kind === 'image' && (
                  <span className="voter-chip">
                    {de ? `Stufe ${q.imageStage}/5` : `Reveal Stage ${q.imageStage}/5`}
                  </span>
                )}
              </div>

              <h2 style={{ fontSize: 'clamp(1.22rem, 2.1vw, 1.6rem)' }}>{bi(q.title, de)}</h2>

              {/* ── 1 & 2. WORLD MAP PIN & MARKED CITY (viewBox 0 0 360 180) ── */}
              {(q.kind === 'pin' || q.kind === 'location') && (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div
                    style={{
                      position: 'relative',
                      borderRadius: 16,
                      overflow: 'hidden',
                      border: '2px solid var(--line)',
                      background: '#dceaf1',
                      cursor: q.kind === 'pin' && !isReveal && !state.me?.answered ? 'crosshair' : 'default',
                    }}
                    onClick={(e) => {
                      if (q.kind !== 'pin' || isReveal || state.me?.answered) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                      const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                      const lon = Math.round((rx * 360 - 180) * 100) / 100;
                      const lat = Math.round((90 - ry * 180) * 100) / 100;
                      sfx.click();
                      setDraftPin([lon, lat]);
                    }}
                  >
                    <img
                      src={`${basePath()}/interactive-map.svg`}
                      alt="World map"
                      style={{ width: '100%', display: 'block', userSelect: 'none' }}
                      draggable={false}
                    />
                    <svg
                      viewBox="0 0 360 180"
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
                    >
                      {/* Marked city for 'location' format */}
                      {q.kind === 'location' && Array.isArray(q.marker) && (
                        <g transform={`translate(${q.marker[0] + 180}, ${90 - q.marker[1]})`}>
                          <circle r="6.5" fill="rgba(226,27,60,0.28)" />
                          <circle r="3.4" fill="#e21b3c" stroke="#fff" strokeWidth="1.2" />
                        </g>
                      )}

                      {/* Player's dropped pin for 'pin' format */}
                      {q.kind === 'pin' && (draftPin || (Array.isArray(myLast?.value) ? myLast.value : null)) && (
                        (() => {
                          const pt = (Array.isArray(myLast?.value) ? myLast.value : draftPin)!;
                          return (
                            <g transform={`translate(${pt[0] + 180}, ${90 - pt[1]})`}>
                              <circle r="4.2" fill="#1368ce" stroke="#fff" strokeWidth="1.3" />
                            </g>
                          );
                        })()
                      )}

                      {/* Target city reveal + distance line */}
                      {q.kind === 'pin' && isReveal && Array.isArray(q.target) && (
                        <>
                          {Array.isArray(myLast?.value) && (
                            <line
                              x1={myLast.value[0] + 180}
                              y1={90 - myLast.value[1]}
                              x2={q.target[0] + 180}
                              y2={90 - q.target[1]}
                              stroke="#d89e00"
                              strokeWidth="1.6"
                              strokeDasharray="3 2"
                            />
                          )}
                          <g transform={`translate(${q.target[0] + 180}, ${90 - q.target[1]})`}>
                            <circle r="4.8" fill="#26890c" stroke="#fff" strokeWidth="1.3" />
                          </g>
                        </>
                      )}
                    </svg>
                  </div>

                  {q.kind === 'pin' && !isReveal && !state.me?.answered && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span className="muted" style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                        {draftPin
                          ? `${de ? 'Pin gesetzt bei' : 'Pin at'} ${draftPin[1].toFixed(1)}°, ${draftPin[0].toFixed(1)}°`
                          : de
                            ? 'Klicke auf die Weltkarte, um deinen Pin zu setzen!'
                            : 'Click anywhere on the world map to drop your pin!'}
                      </span>
                      <button
                        type="button"
                        className="btn btn-accent btn-sweep"
                        disabled={!draftPin}
                        onClick={() => draftPin && submitValue(draftPin)}
                      >
                        <BrandIcon name="check" size={15} />
                        <span>{de ? 'Pin bestätigen' : 'Lock Map Pin'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ── 3 & 4. F1 CIRCUIT & PROGRESSIVE IMAGE REVEAL (viewBox 0 0 240 240) ── */}
              {(q.kind === 'circuit' || q.kind === 'image' || (q.kind === 'closest' && Array.isArray(q.points))) && (
                <div
                  style={{
                    borderRadius: 16,
                    background: 'var(--soft)',
                    border: '1px solid var(--line)',
                    padding: 16,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <svg viewBox="0 0 240 240" style={{ width: '100%', maxWidth: 250, height: 220 }}>
                    {(q.kind === 'circuit' || q.kind === 'closest') && Array.isArray(q.points) && (
                      <polyline
                        fill="none"
                        stroke="var(--green)"
                        strokeWidth="5.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={q.points.map((p: number[]) => `${p[0]},${p[1]}`).join(' ')}
                      />
                    )}
                    {q.kind === 'image' &&
                      Array.isArray(q.paths) &&
                      q.paths.map((seg: number[][], idx: number) => (
                        <polyline
                          key={idx}
                          fill="none"
                          stroke="var(--green)"
                          strokeWidth="5.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={seg.map((p) => `${p[0]},${p[1]}`).join(' ')}
                        />
                      ))}
                  </svg>
                </div>
              )}

              {/* ── 5. 3-STAGE CLUES ── */}
              {q.kind === 'clues' && Array.isArray(q.clues) && (
                <div style={{ display: 'grid', gap: 8 }}>
                  {q.clues.map((cl: any, idx: number) => (
                    <div
                      key={idx}
                      style={{
                        padding: '11px 14px',
                        borderRadius: 12,
                        background: 'var(--soft)',
                        borderLeft: '4px solid var(--green)',
                        fontWeight: 750,
                      }}
                    >
                      <span className="kicker" style={{ marginRight: 8 }}>
                        CLUE {idx + 1}
                      </span>
                      <span>{bi(cl, de)}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* ── 6. HIGHER OR LOWER REFERENCE BENCHMARK ── */}
              {q.kind === 'higher' && q.reference && (
                <div
                  style={{
                    padding: '14px 18px',
                    borderRadius: 14,
                    background: 'var(--soft)',
                    border: '2px solid var(--line)',
                    textAlign: 'center',
                    display: 'grid',
                    gap: 6,
                    justifyItems: 'center',
                  }}
                >
                  <div className="kicker">{de ? 'REFERENZWERT' : 'REFERENCE BENCHMARK'}</div>
                  <strong style={{ fontSize: '1.35rem', fontFamily: 'Fredoka, sans-serif' }}>
                    {bi(q.reference, de)}
                  </strong>
                </div>
              )}

              {/* ── 7. PRECISION SLIDER ('closest') + NUMBER-LINE REVEAL ── */}
              {q.kind === 'closest' && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      borderRadius: 15,
                      background: 'var(--soft)',
                      border: '2px solid var(--green)',
                    }}
                  >
                    <span style={{ fontWeight: 800 }}>{de ? 'Deine Schätzung:' : 'Your Estimate:'}</span>
                    <strong style={{ fontFamily: 'Fredoka, sans-serif', fontSize: '1.75rem', color: 'var(--green)' }}>
                      {sliderVal.toLocaleString()} {bi(q.unit, de)}
                    </strong>
                  </div>

                  {!isReveal && !state.me?.answered && (
                    <>
                      <input
                        type="range"
                        min={q.min}
                        max={q.max}
                        step={q.step || 1}
                        value={sliderVal}
                        onChange={(e) => setSliderVal(Number(e.target.value))}
                        style={{ width: '100%', accentColor: 'var(--green)', height: 10, cursor: 'pointer' }}
                      />
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <input
                          type="number"
                          className="field"
                          style={{ width: 160 }}
                          min={q.min}
                          max={q.max}
                          step={q.step || 1}
                          value={sliderVal}
                          onChange={(e) => {
                            const parsed = Number(e.target.value);
                            if (Number.isFinite(parsed)) {
                              setSliderVal(snapStep(parsed, q.min, q.max, q.step || 1));
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-accent btn-sweep"
                          style={{ flex: 1 }}
                          onClick={() => submitValue(snapStep(sliderVal, q.min, q.max, q.step || 1))}
                        >
                          <BrandIcon name="check" size={16} />
                          <span>{de ? 'Schätzung einloggen' : 'Lock In Estimate'}</span>
                        </button>
                      </div>
                    </>
                  )}

                  {isReveal && typeof q.target === 'number' && (
                    <div className="card" style={{ background: 'var(--soft)', padding: 14, display: 'grid', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                        <span>
                          {de ? 'Exakter Wert:' : 'Exact Answer:'} {q.target.toLocaleString()} {bi(q.unit, de)}
                        </span>
                        <span style={{ color: 'var(--green)' }}>+{myLast?.points ?? 0} pts</span>
                      </div>
                      <div style={{ position: 'relative', height: 14, borderRadius: 999, background: 'var(--white)', border: '1px solid var(--line)' }}>
                        <div
                          title="Exact target"
                          style={{
                            position: 'absolute',
                            left: `${Math.max(0, Math.min(100, ((q.target - q.min) / Math.max(1, q.max - q.min)) * 100))}%`,
                            top: -3,
                            width: 6,
                            height: 18,
                            borderRadius: 4,
                            background: '#26890c',
                          }}
                        />
                        {typeof myLast?.value === 'number' && (
                          <div
                            title="Your estimate"
                            style={{
                              position: 'absolute',
                              left: `${Math.max(0, Math.min(100, ((myLast.value - q.min) / Math.max(1, q.max - q.min)) * 100))}%`,
                              top: -3,
                              width: 6,
                              height: 18,
                              borderRadius: 4,
                              background: '#1368ce',
                            }}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── 8. TRANSIT ROUTE GRAPH BUILDER ('route') ── */}
              {q.kind === 'route' && q.network && (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div
                    style={{
                      borderRadius: 16,
                      background: 'var(--soft)',
                      border: '1px solid var(--line)',
                      padding: 12,
                    }}
                  >
                    <svg viewBox="0 0 390 190" style={{ width: '100%', height: 220, display: 'block' }}>
                      {q.network.edges.map(([a, b]: [string, string], idx: number) => {
                        const na = q.network.nodes.find((n: any) => n[0] === a);
                        const nb = q.network.nodes.find((n: any) => n[0] === b);
                        if (!na || !nb) return null;
                        const activeEdge = routePath.some(
                          (id, i) =>
                            i > 0 &&
                            ((routePath[i - 1] === a && id === b) || (routePath[i - 1] === b && id === a))
                        );
                        return (
                          <line
                            key={idx}
                            x1={na[3]}
                            y1={na[4]}
                            x2={nb[3]}
                            y2={nb[4]}
                            stroke={activeEdge ? 'var(--green)' : 'var(--line)'}
                            strokeWidth={activeEdge ? 5 : 3}
                          />
                        );
                      })}

                      {q.network.nodes.map((nd: any) => {
                        const [id, enLbl, deLbl, nx, ny] = nd;
                        const inRoute = routePath.includes(id);
                        const lastNode = routePath[routePath.length - 1];
                        const canClick =
                          !isReveal &&
                          !state.me?.answered &&
                          !inRoute &&
                          q.network.edges.some(
                            (e: string[]) => e.includes(id) && e.includes(lastNode)
                          );
                        return (
                          <g
                            key={id}
                            role={canClick ? 'button' : undefined}
                            tabIndex={canClick ? 0 : undefined}
                            aria-label={`${id} ${de ? deLbl : enLbl}`}
                            style={{ cursor: canClick ? 'pointer' : 'default' }}
                            onClick={() => {
                              if (!canClick) return;
                              sfx.click();
                              setRoutePath((prev) => [...prev, id]);
                            }}
                            onKeyDown={(e) => {
                              if (!canClick) return;
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                sfx.click();
                                setRoutePath((prev) => [...prev, id]);
                              }
                            }}
                          >
                            <circle
                              cx={nx}
                              cy={ny}
                              r={16}
                              fill={
                                id === q.to
                                  ? '#d89e00'
                                  : inRoute
                                    ? 'var(--green)'
                                    : canClick
                                      ? 'var(--white)'
                                      : 'var(--soft)'
                              }
                              stroke={canClick || inRoute ? 'var(--green)' : 'var(--muted)'}
                              strokeWidth={2.5}
                            />
                            <text
                              x={nx}
                              y={ny + 4}
                              textAnchor="middle"
                              fontSize="11"
                              fontWeight="800"
                              fill={inRoute || id === q.to ? '#fff' : 'var(--ink)'}
                            >
                              {id}
                            </text>
                            <text
                              x={nx}
                              y={ny + 30}
                              textAnchor="middle"
                              fontSize="9.5"
                              fontWeight="700"
                              fill="var(--ink)"
                            >
                              {de ? deLbl : enLbl}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {!isReveal && !state.me?.answered && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                        {routePath.join(' → ')}
                      </span>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={routePath.length <= 1}
                          onClick={() => setRoutePath([q.from])}
                        >
                          {de ? 'Zurücksetzen' : 'Reset'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-accent btn-sm btn-sweep"
                          disabled={routePath[routePath.length - 1] !== q.to}
                          onClick={() => submitValue(routePath)}
                        >
                          <BrandIcon name="check" size={15} />
                          <span>{de ? 'Route senden' : 'Submit Route'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── 9. VISUAL SCHEMATIC ('diagram') ── */}
              {q.kind === 'diagram' && q.diagram && (
                <div
                  style={{
                    borderRadius: 16,
                    background: 'var(--soft)',
                    border: '1px solid var(--line)',
                    padding: 14,
                  }}
                >
                  <svg viewBox="0 0 300 225" style={{ width: '100%', height: 205, display: 'block' }}>
                    {q.diagram.links.map(([a, b]: [string, string], idx: number) => {
                      const pa = q.diagram.parts.find((p: any) => p.id === a);
                      const pb = q.diagram.parts.find((p: any) => p.id === b);
                      if (!pa || !pb) return null;
                      return (
                        <line
                          key={idx}
                          x1={pa.x}
                          y1={pa.y}
                          x2={pb.x}
                          y2={pb.y}
                          stroke="var(--green)"
                          strokeWidth="3"
                          strokeDasharray="5 3"
                        />
                      );
                    })}
                    {q.diagram.parts.map((pt: any) => {
                      const optIdx = optionStrings.findIndex((s: string) => s.trim() === pt.id);
                      return (
                        <g
                          key={pt.id}
                          style={{ cursor: !isReveal && !state.me?.answered ? 'pointer' : 'default' }}
                          onClick={() => {
                            if (isReveal || state.me?.answered || optIdx < 0) return;
                            setChosenOpt(optIdx);
                            submitValue(optIdx);
                          }}
                        >
                          <rect
                            x={pt.x - 28}
                            y={pt.y - 24}
                            width={56}
                            height={48}
                            rx={12}
                            fill="var(--white)"
                            stroke="var(--green)"
                            strokeWidth="2.5"
                          />
                          <text
                            x={pt.x}
                            y={pt.y + 2}
                            textAnchor="middle"
                            fontSize="16"
                            fontWeight="900"
                            fill="var(--green)"
                          >
                            {pt.id}
                          </text>
                          <text
                            x={pt.x}
                            y={pt.y + 16}
                            textAnchor="middle"
                            fontSize="8.5"
                            fontWeight="700"
                            fill="var(--muted)"
                          >
                            {pt.icon}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}

              {/* Choice Grid for choice-based Arena formats */}
              {optionStrings.length > 0 && (
                <KahootChoiceGrid
                  options={optionStrings}
                  chosenIndex={chosenOpt}
                  correctIndex={isReveal ? q.correct : null}
                  disabled={isReveal || state.me?.answered}
                  onSelect={(idx) => {
                    setChosenOpt(idx);
                    submitValue(idx);
                  }}
                />
              )}

              {/* Reveal Banner + Instant Next Button in Solo! */}
              {isReveal && (
                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: 14,
                    background: 'var(--soft)',
                    border: '1px solid var(--line)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    {q.kind !== 'closest' && (
                      <strong>
                        +{myLast?.points ?? 0} pts{' '}
                        {q.kind === 'pin' && myLast?.error != null
                          ? `(${Math.round(myLast.error)} km → ${q.answer})`
                          : q.explanation
                            ? `· ${bi(q.explanation, de)}`
                            : ''}
                      </strong>
                    )}
                    {q.kind === 'closest' && (
                      <span className="muted" style={{ fontSize: '0.85rem', fontWeight: 750 }}>
                        {de
                          ? `Toleranz ±${q.tolerance} ${bi(q.unit, de)}`
                          : `Target tolerance: ±${q.tolerance} ${bi(q.unit, de)}`}
                      </span>
                    )}
                  </div>
                  {state.me?.host && (
                    <button
                      type="button"
                      className="btn btn-accent btn-sm btn-sweep"
                      onClick={async () => {
                        sfx.click();
                        const res = await interactiveApi.call({ action: 'next', code: state.code, token });
                        setState(res.state);
                      }}
                    >
                      <span>{de ? 'Nächstes Rätsel →' : 'Next Puzzle →'}</span>
                    </button>
                  )}
                </div>
              )}
            </section>
          )}
        </div>

        <aside className="card" style={{ display: 'grid', gap: 10 }}>
          <div className="kicker">{de ? 'ARENA-WERTUNG' : 'ARENA STANDINGS'}</div>
          {(state.players || []).map((pl: any) => (
            <div
              key={pl.slot}
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                background: pl.isMe ? 'color-mix(in srgb, var(--green) 11%, var(--white))' : 'var(--soft)',
                border: pl.isMe ? '2px solid var(--green)' : '1px solid var(--line)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <BrandIcon name={pl.bot ? 'bot' : 'user'} size={14} />
                  <span>{pl.name}</span>
                </div>
                <div className="muted" style={{ fontSize: '0.76rem' }}>
                  {pl.hits} {pl.hits === 1 ? (de ? 'Volltreffer' : 'direct hit') : de ? 'Volltreffer' : 'direct hits'}
                </div>
              </div>
              <strong>{pl.score}</strong>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
};
