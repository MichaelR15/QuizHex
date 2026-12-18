import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { ActiveGameLaunch, MatchSummary, PlayerProfile } from '../../types';
import { arcadeApi } from '../../lib/apiClient';
import { RichQuizText } from '../../lib/twemoji';
import { BrandIcon } from '../../components/BrandIcon';
import { KahootChoiceGrid } from './KahootChoiceGrid';
import { sfx } from '../../lib/sfx';

interface ArcadeStageProps {
  launch: ActiveGameLaunch;
  profile: PlayerProfile;
  onExit: () => void;
  onFinish: (summary: MatchSummary) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const RULE_TITLES: Record<string, { en: string; de: string; desc: string; deDesc: string }> = {
  royale: {
    en: 'SURVIVAL ROYALE',
    de: 'SURVIVAL ROYALE',
    desc: 'Wrong answers cost 1 Heart — stay alive!',
    deDesc: 'Falsche Antworten kosten 1 Herz — bleib im Spiel!',
  },
  duel: {
    en: '1V1 HEALTH DUEL',
    de: '1V1-DUELL',
    desc: 'Fast streak combos deal extra HP damage!',
    deDesc: 'Schnelle Trefferserien verursachen Kombo-Schaden!',
  },
  jackpot: {
    en: 'JACKPOT WHEEL',
    de: 'JACKPOT-RAD',
    desc: 'Correct answers roll for 2x, 3x, or a Shield!',
    deDesc: 'Treffer drehen um 2x, 3x Punkte oder ein Schutzschild!',
  },
  showdown: {
    en: 'CATEGORY SHOWDOWN',
    de: 'KATEGORIE-SHOWDOWN',
    desc: 'Spotlight player drafts a 100 / 200 / 300-pt tile!',
    deDesc: 'Aktiver Spieler wählt eine 100-, 200- oder 300-Punkte-Kachel!',
  },
  auction: {
    en: 'HEX AUCTION',
    de: 'HEX-AUKTION',
    desc: 'Slide your secret point wager BEFORE seeing the question!',
    deDesc: 'Setze dein geheimes Punktegebot VOR der Frage!',
  },
  tournament: {
    en: 'TOURNAMENT BRACKET',
    de: 'K.-O.-TURNIERBAUM',
    desc: '3-round knockout match — outscore your bracket rival to advance!',
    deDesc: '3-Fragen-K.-o.-Runde — schlage deinen Duellgegner für die nächste Stufe!',
  },
  ghost: {
    en: 'GHOST TIME TRIAL',
    de: 'GEISTER-RENNEN',
    desc: '10 sprint questions — outrun the benchmark ghost!',
    deDesc: '10 Sprint-Fragen — schlage die Zwischenzeiten des Geistes!',
  },
};

export const ArcadeStage: React.FC<ArcadeStageProps> = ({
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
  const [bidValue, setBidValue] = useState<number>(20);
  const [simulating, setSimulating] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const reviewRef = useRef<{ prompt: string; chosen: string; answer: string; correct: boolean }[]>([]);
  const recordedRoundsRef = useRef<Set<number>>(new Set());
  const finishedRef = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        let res: any;
        if (launch.joinCode && launch.existingToken) {
          res = await arcadeApi.call({ action: 'state', code: launch.joinCode, token: launch.existingToken });
          if (alive) {
            setToken(launch.existingToken);
            setState(res.state);
          }
        } else if (launch.joinCode) {
          res = await arcadeApi.call({ action: 'join', code: launch.joinCode, name: profile.name });
          if (alive) {
            setToken(res.token);
            setState(res.state);
          }
        } else {
          res = await arcadeApi.call({
            action: 'create',
            name: profile.name,
            mode: launch.mode,
            pack: launch.packId || 'mixed',
            rounds: launch.arcadeRounds || 5,
            size: launch.arcadeSize || (launch.mode === 'duel' ? 2 : 4),
            solo: launch.solo !== false,
            bots: launch.arcadeBots || (launch.mode === 'duel' ? 1 : 3),
            race: launch.arcadeGhostRace === true,
            freshSeed: launch.arcadeGhostFreshSeed === true,
          });
          if (alive) {
            setToken(res.token);
            setState(res.state);
          }
        }
      } catch (e: any) {
        if (alive) {
          onToast(e.message || 'Could not start Arcade match', 'error');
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

  // Reset per-round selections
  useEffect(() => {
    setChosenChoice(null);
    const mePlayer = state?.players?.find((p: any) => p.isMe);
    const maxScore = mePlayer?.score ?? 100;
    setBidValue(Math.min(maxScore, Math.floor(Math.max(0, maxScore * 0.25) / 5) * 5));
  }, [state?.round]);

  // Capture reveal history for post-game review
  useEffect(() => {
    if (!state || state.phase !== 'reveal' || !state.question) return;
    if (recordedRoundsRef.current.has(state.round)) return;
    recordedRoundsRef.current.add(state.round);
    const meSlot = state.me?.slot;
    const myLast = (state.last || []).find((x: any) => x.slot === meSlot);
    if (!myLast && state.me?.eliminated) return;
    if (myLast?.ok) sfx.correct();
    else if (myLast) sfx.wrong();

    const opts = de ? state.question.de?.options || state.question.options : state.question.options;
    const prompt = de ? state.question.de?.text || state.question.text : state.question.text;
    const corrIdx = state.question.correct;
    reviewRef.current.push({
      prompt,
      chosen:
        typeof myLast?.choice === 'number' && opts[myLast.choice]
          ? opts[myLast.choice]
          : de
            ? 'Keine Antwort'
            : 'No answer',
      answer: typeof corrIdx === 'number' && opts[corrIdx] ? opts[corrIdx] : '',
      correct: !!myLast?.ok,
    });
  }, [state?.phase, state?.round]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!state?.code || !token || state?.phase === 'finished') return;
    const id = setInterval(async () => {
      try {
        const res = await arcadeApi.call({ action: 'state', code: state.code, token });
        setState(res.state);
      } catch {}
    }, 850);
    return () => clearInterval(id);
  }, [state?.code, state?.phase, token]);

  useEffect(() => {
    if (!state || state.phase !== 'finished' || finishedRef.current) return;
    finishedRef.current = true;
    const meSlot = state.me?.slot ?? 0;
    const mePl = (state.players || []).find((p: any) => p.isMe);
    const won =
      state.mode === 'ghost'
        ? state.ghost
          ? (mePl?.score ?? 0) >= state.ghost.score
          : true
        : Array.isArray(state.winner) && state.winner.includes(meSlot);

    if (won) sfx.fanfare();

    const standings = [...(state.players || [])]
      .sort((a: any, b: any) => b.score - a.score || b.hp - a.hp || b.lives - a.lives)
      .map((pl: any) => ({
        name: pl.name,
        avatar: pl.bot ? 'BT' : 'HX',
        score: pl.score,
        isMe: !!pl.isMe,
        badge:
          state.mode === 'royale'
            ? `${pl.lives} ♥`
            : state.mode === 'duel'
              ? `${pl.hp} HP`
              : `${pl.correct} hits`,
      }));

    if (state.mode === 'ghost' && state.ghost) {
      standings.push({
        name: state.ghost.fresh ? 'Ghost Average Pace' : 'Pack Ghost Record',
        avatar: 'GH',
        score: state.ghost.score,
        isMe: false,
        badge: state.ghost.fresh ? 'Fresh-Q Pace' : 'Fixed 10-Q Seed',
      });
      standings.sort((a, b) => b.score - a.score);
    }

    onFinish({
      mode: launch.mode,
      packId: state.pack,
      roomCode: state.code,
      won,
      score: mePl?.score ?? 0,
      correct: mePl?.correct ?? 0,
      total: Math.max(1, reviewRef.current.length || state.played || state.rounds || 5),
      coinsEarned: 12 + (mePl?.correct ?? 0) * 3 + (won ? 18 : 0),
      xpEarned: 30 + (mePl?.correct ?? 0) * 10 + (won ? 35 : 0),
      canPublishGhost:
        state.mode === 'ghost' && !launch.arcadeGhostRace
          ? { code: state.code, token, pack: state.pack }
          : undefined,
      standings,
      review: reviewRef.current,
    });
  }, [state?.phase]);

  if (loading || !state) {
    return (
      <div className="stage-shell" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="card" style={{ padding: 32 }}>
          <h2>{de ? 'Arcade-Bühne startet…' : 'Setting up Arcade Stage…'}</h2>
        </div>
      </div>
    );
  }

  const activeRule = state.rule || state.mode;
  const ruleSpec = RULE_TITLES[activeRule] || RULE_TITLES.royale;
  const ruleSubtitle =
    state.mode === 'mix' && activeRule === 'royale'
      ? de
        ? 'Schnelligkeitsrunde — falsche Antworten kosten −30 Pkt.!'
        : 'Speed pressure round — wrong answers cost −30 pts!'
      : state.mode === 'mix' && activeRule === 'duel'
        ? de
          ? 'Serien-Kombo-Runde — Trefferserien bringen +10 bis +60 Bonuspunkte!'
          : 'Combo streak round — consecutive hits add +10 to +60 bonus pts!'
        : state.mode === 'ghost' && !state.ghost
          ? de
            ? '10 Sprint-Fragen — stelle einen neuen Geister-Rekord auf!'
            : '10 sprint questions — set a fast benchmark ghost to publish!'
          : state.mode === 'ghost' && state.ghost?.fresh
            ? de
              ? '10 frische Fragen — schlage das Durchschnittstempo des Paket-Geistes!'
              : 'Fresh 10-Q Seed — beat the Recorded Ghost’s average per-round pace!'
            : state.mode === 'ghost' && state.ghost
              ? de
                ? 'Fester 10-Fragen-Speedrun — 1:1-Zwischenzeiten gegen den Paket-Geist!'
                : 'Fixed 10-Q Speedrun Seed — 1:1 split race on the recorded benchmark!'
              : de
                ? ruleSpec.deDesc
                : ruleSpec.desc;
  const mePlayer = (state.players || []).find((p: any) => p.isMe);
  const meFullScore = Math.max(0, mePlayer?.score ?? 0);
  const meMaxBid = Math.floor(meFullScore / 5) * 5;
  const remainingMs = state.deadline ? Math.max(0, state.deadline - nowMs) : 0;
  const totalWindow = state.phase === 'question' ? 20000 : 12000;
  const timerPct = Math.min(100, Math.max(0, (remainingMs / totalWindow) * 100));

  const q = state.question;
  const qText = q ? (de ? q.de?.text || q.text : q.text) : '';
  const qOpts: string[] = q ? (de ? q.de?.options || q.options : q.options) : [];

  return (
    <div className="stage-shell">
      <header className="stage-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="v62-chip" style={{ cursor: 'default' }}>
            <BrandIcon name="bolt" size={15} />
            <span>A-{state.code}</span>
          </span>
          <strong>
            {state.mode.toUpperCase()} · {de ? 'Runde' : 'Round'} {Math.max(1, state.round)}/{state.rounds}
          </strong>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {remainingMs > 0 && (
            <span className="v62-chip" style={{ cursor: 'default' }}>
              <BrandIcon name="clock" size={14} />
              <span>{Math.ceil(remainingMs / 1000)}s</span>
            </span>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExit}>
            {de ? 'Verlassen' : 'Exit'}
          </button>
        </div>
      </header>

      <div className="stage-body">
        <div style={{ display: 'grid', gap: 16 }}>
          {/* Timer Bar */}
          {state.phase !== 'lobby' && (
            <div className="timer-track">
              <div
                className="timer-fill"
                style={{
                  width: `${timerPct}%`,
                  background: timerPct < 25 ? '#e21b3c' : 'var(--green)',
                }}
              />
            </div>
          )}

          {/* Animated Rule-Switch Splash Banner (especially punchy in Party Mix!) */}
          {state.phase !== 'lobby' && (
            <motion.div
              key={`${state.round}-${activeRule}`}
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="card"
              style={{
                padding: '12px 18px',
                background: 'linear-gradient(135deg, var(--stage-a), var(--stage-b))',
                color: '#fff',
                borderColor: 'var(--edge)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--spark)' }}>
                  {state.mode === 'mix'
                    ? de
                      ? `PARTY-MIX REGELWECHSEL · RUNDE ${state.round}`
                      : `PARTY MIX RULE SWITCH · ROUND ${state.round}`
                    : de
                      ? 'AKTIVE SPIELREGEL'
                      : 'ACTIVE ARCADE RULE'}
                </div>
                <strong style={{ fontSize: '1.15rem', fontFamily: 'Fredoka, sans-serif' }}>
                  {de ? ruleSpec.de : ruleSpec.en}
                </strong>
              </div>
              <span style={{ fontSize: '0.84rem', opacity: 0.92 }}>{ruleSubtitle}</span>
            </motion.div>
          )}

          {/* Eliminated / Spectating Banner + Instant Simulate to Final Podium */}
          {state.phase !== 'lobby' && state.me?.eliminated && (
            <div
              className="card"
              style={{
                padding: '12px 16px',
                background: 'color-mix(in srgb, #e21b3c 11%, var(--white))',
                borderColor: '#e21b3c',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <strong style={{ fontSize: '0.9rem' }}>
                {de
                  ? 'Ausgeschieden — schau den Bots zu oder simuliere direkt bis zum Podium!'
                  : 'Eliminated — watch rivals finish or fast-forward straight to the Final Podium!'}
              </strong>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {state.me?.canFastForward && (
                  <button
                    type="button"
                    disabled={simulating}
                    className="btn btn-accent btn-sm btn-sweep"
                    onClick={async () => {
                      setSimulating(true);
                      sfx.launch();
                      try {
                        const res = await arcadeApi.call({
                          action: 'fastForward',
                          code: state.code,
                          token,
                        });
                        setState(res.state);
                      } catch (e: any) {
                        onToast(e.message || 'Could not simulate remaining rounds', 'error');
                        setSimulating(false);
                      }
                    }}
                  >
                    <BrandIcon name="bolt" size={14} />
                    <span>
                      {simulating
                        ? de
                          ? 'Simuliere…'
                          : 'Simulating…'
                        : de
                          ? 'Bot-Runden simulieren → Zum Podium'
                          : 'Simulate Remaining Bot Rounds → Final Podium'}
                    </span>
                  </button>
                )}
                <button type="button" className="btn btn-secondary btn-sm" onClick={onExit}>
                  {de ? 'Verlassen' : 'Leave Early'}
                </button>
              </div>
            </div>
          )}

          {/* Lobby State */}
          {state.phase === 'lobby' && (
            <section className="card" style={{ display: 'grid', gap: 14 }}>
              <div className="kicker">ARCADE LOBBY · PIN A-{state.code}</div>
              <h2>
                {state.players.length}/{state.size} {de ? 'Spieler im Raum' : 'Players in Room'}
              </h2>
              {state.me?.host && (
                <div style={{ display: 'flex', gap: 10 }}>
                  {state.players.length < state.size && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={async () => {
                        const res = await arcadeApi.call({ action: 'bot', code: state.code, token });
                        setState(res.state);
                      }}
                    >
                      <BrandIcon name="bot" size={16} />
                      <span>{de ? '+ KI-Rivale' : '+ Add Bot'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-accent btn-sweep"
                    onClick={async () => {
                      sfx.launch();
                      const res = await arcadeApi.call({ action: 'start', code: state.code, token });
                      setState(res.state);
                    }}
                  >
                    <BrandIcon name="play" size={16} />
                    <span>{de ? 'Spiel starten!' : 'Start Match!'}</span>
                  </button>
                </div>
              )}
            </section>
          )}

          {/* ── HEX AUCTION BID SLIDER PHASE ── */}
          {state.phase === 'bid' && (
            <section className="card" style={{ display: 'grid', gap: 18 }}>
              <div>
                <div className="kicker">{de ? 'GEHEIMES PUNKTEGEBOT' : 'SECRET POINT WAGER'}</div>
                <h2 style={{ fontSize: '1.55rem' }}>
                  {de
                    ? 'Wie viele Punkte setzt du auf die nächste Frage?'
                    : 'Slide your wager before the question is revealed!'}
                </h2>
                <p className="muted" style={{ fontSize: '0.88rem' }}>
                  {de
                    ? `Dein Kontostand: ${mePlayer?.score ?? 0} Punkte. Richtige Antwort bringt +Einsatz (+10 Bonus)!`
                    : `Your bank: ${mePlayer?.score ?? 0} pts. Win +stake (+10 bonus) if right, lose stake if wrong!`}
                </p>
              </div>

              {state.me?.bid !== null && state.me?.bid !== undefined ? (
                <div className="card" style={{ background: 'var(--soft)', textAlign: 'center' }}>
                  <h3>
                    {de
                      ? `Gebot eingeloggt: ${state.me.bid} Punkte! Warte auf Rivalen…`
                      : `Locked in ${state.me.bid} pts! Waiting for rivals…`}
                  </h3>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 14 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      borderRadius: 16,
                      background: 'var(--soft)',
                      border: '2px solid var(--green)',
                    }}
                  >
                    <span style={{ fontWeight: 800 }}>{de ? 'Dein Einsatz:' : 'Your Wager:'}</span>
                    <span style={{ fontFamily: 'Fredoka, sans-serif', fontSize: '1.8rem', fontWeight: 700, color: 'var(--green)' }}>
                      {bidValue} pts
                    </span>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, meMaxBid)}
                    step={5}
                    value={Math.min(bidValue, meMaxBid)}
                    onChange={(e) => setBidValue(Number(e.target.value))}
                    aria-label="Auction bid slider"
                    style={{ width: '100%', accentColor: 'var(--green)', height: 10, cursor: 'pointer' }}
                  />

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {[
                      ['Safe 0', 0],
                      ['25%', Math.floor((meFullScore * 0.25) / 5) * 5],
                      ['50%', Math.floor((meFullScore * 0.5) / 5) * 5],
                      ['ALL IN!', meFullScore],
                    ].map(([lbl, val]) => (
                      <button
                        key={String(lbl)}
                        type="button"
                        className="v62-chip"
                        onClick={() => setBidValue(Number(val))}
                      >
                        {lbl} ({val})
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="btn btn-accent btn-lg btn-sweep"
                    onClick={async () => {
                      sfx.vote();
                      const safeBid = bidValue === meFullScore ? meFullScore : Math.min(bidValue, meMaxBid);
                      try {
                        const res = await arcadeApi.call({
                          action: 'bid',
                          code: state.code,
                          token,
                          round: state.round,
                          value: safeBid,
                        });
                        setState(res.state);
                      } catch (e: any) {
                        onToast(e.message || 'Bid failed', 'error');
                      }
                    }}
                  >
                    <BrandIcon name="lock" size={16} />
                    <span>
                      {de
                        ? `${bidValue === meFullScore ? meFullScore : Math.min(bidValue, meMaxBid)} Punkte bieten!`
                        : `Lock ${bidValue === meFullScore ? meFullScore : Math.min(bidValue, meMaxBid)} Pt Bid!`}
                    </span>
                  </button>
                </div>
              )}
            </section>
          )}

          {/* ── SHOWDOWN CATEGORY BOARD DRAFT PHASE ── */}
          {state.phase === 'choose' && (
            <section className="card" style={{ display: 'grid', gap: 14 }}>
              <div className="kicker">CATEGORY SHOWDOWN BOARD</div>
              <h2 style={{ fontSize: '1.45rem' }}>
                {state.chooser === state.me?.slot
                  ? de
                    ? 'Du bist am Zug! Wähle Kategorie & Punktwert:'
                    : 'Spotlight is on YOU! Draft the next category & point value:'
                  : de
                    ? 'Ein Rivale wählt gerade die nächste Kategorie…'
                    : `${state.players.find((p: any) => p.slot === state.chooser)?.name || 'Rival'} is choosing a tile…`}
              </h2>
              <div className="grid-3">
                {(state.choices || []).map((c: any) => (
                  <button
                    key={c.index}
                    type="button"
                    disabled={state.chooser !== state.me?.slot}
                    className="vote-card"
                    onClick={async () => {
                      sfx.vote();
                      const res = await arcadeApi.call({
                        action: 'choose',
                        code: state.code,
                        token,
                        round: state.round,
                        index: c.index,
                      });
                      setState(res.state);
                    }}
                  >
                    <span className="kicker">{c.value} PTS</span>
                    <h3 style={{ fontSize: '1.2rem' }}>{c.category}</h3>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* ── QUESTION & REVEAL PHASE ── */}
          {(state.phase === 'question' || state.phase === 'reveal') && q && (
            <section className="card" style={{ display: 'grid', gap: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="kicker">
                  {activeRule === 'showdown' ? `${state.value} PTS` : activeRule.toUpperCase()}
                </span>
                {state.me?.bid !== null && state.me?.bid !== undefined && (
                  <span className="voter-chip">
                    {de ? `Dein Gebot: ${state.me.bid}` : `Your Wager: ${state.me.bid} pts`}
                  </span>
                )}
              </div>

              <h2 style={{ fontSize: 'clamp(1.25rem, 2.2vw, 1.65rem)' }}>
                <RichQuizText text={qText} flagSize={36} />
              </h2>

              <KahootChoiceGrid
                options={qOpts}
                chosenIndex={chosenChoice}
                correctIndex={state.phase === 'reveal' ? q.correct : null}
                disabled={state.phase === 'reveal' || state.me?.answered || state.me?.eliminated}
                onSelect={async (choice) => {
                  if (chosenChoice !== null || state.me?.answered) return;
                  setChosenChoice(choice);
                  sfx.click();
                  try {
                    const res = await arcadeApi.call({
                      action: 'answer',
                      code: state.code,
                      token,
                      round: state.round,
                      choice,
                    });
                    setState(res.state);
                  } catch (e: any) {
                    setChosenChoice(null);
                    onToast(e.message || 'Could not submit answer', 'error');
                  }
                }}
              />

              {/* Reveal Breakdown (shows Jackpot rolls, Duel damage & Rival Auction Bids!) */}
              {state.phase === 'reveal' && Array.isArray(state.last) && state.last.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    paddingTop: 6,
                  }}
                >
                  {state.last.map((entry: any) => {
                    const pl = state.players.find((p: any) => p.slot === entry.slot);
                    return (
                      <div
                        key={entry.slot}
                        className="voter-chip"
                        style={{
                          padding: '6px 11px',
                          borderColor: entry.ok ? '#26890c' : '#e21b3c',
                          background: entry.ok
                            ? 'color-mix(in srgb, #26890c 12%, var(--white))'
                            : 'color-mix(in srgb, #e21b3c 10%, var(--white))',
                        }}
                      >
                        <span>{pl?.name || `P${entry.slot}`}:</span>
                        <strong>{entry.points >= 0 ? `+${entry.points}` : entry.points}</strong>
                        {activeRule === 'auction' && <span>(Bid {entry.bid})</span>}
                        {entry.reward && !activeRule.includes('auction') && (
                          <span style={{ textTransform: 'uppercase', color: 'var(--green)' }}>
                            · {entry.reward}!
                          </span>
                        )}
                        {entry.damage > 0 && <span>· −{entry.damage} HP!</span>}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right Rail: Live Scoreboard / Hearts / HP Bars / Ghost Delta / Tournament Bracket */}
        <aside style={{ display: 'grid', gap: 14 }}>
          <section className="card" style={{ display: 'grid', gap: 10 }}>
            <div className="kicker">
              {state.mode === 'duel'
                ? 'COMBAT HEALTH BARS'
                : state.mode === 'royale'
                  ? 'SURVIVAL LIVES'
                  : state.mode === 'ghost'
                    ? 'GHOST TIME TRIAL PACE'
                    : 'LIVE SCOREBOARD'}
            </div>

            {state.mode === 'ghost' && state.ghost && (() => {
              const myScore = mePlayer?.score ?? 0;
              const ghostScore = state.ghost.score ?? 0;
              const delta = myScore - ghostScore;
              const splitPct = Math.max(8, Math.min(92, 50 + Math.round((delta / 150) * 40)));
              return (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'var(--soft)',
                    border: '1px solid var(--line)',
                    display: 'grid',
                    gap: 7,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 750 }}>
                      {state.ghost.fresh
                        ? de
                          ? 'Geister-Schnitt (Neue Fragen)'
                          : 'Avg Ghost Pace (Fresh Qs)'
                        : de
                          ? 'Paket-Geist (Fester Seed)'
                          : 'Recorded Ghost (Fixed Seed)'}
                    </span>
                    <strong>{ghostScore} pts</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 800 }}>
                    <span>{de ? 'Live-Zwischenzeit' : 'Live Split Delta'}</span>
                    <span style={{ color: delta >= 0 ? '#26890c' : '#e21b3c' }}>
                      {delta > 0 ? `+${delta} pts ahead` : delta < 0 ? `${delta} pts behind` : 'Dead even'}
                    </span>
                  </div>
                  <div className="timer-track" style={{ height: 8 }}>
                    <div
                      className="timer-fill"
                      style={{
                        width: `${splitPct}%`,
                        background: delta >= 0 ? '#26890c' : '#e21b3c',
                      }}
                    />
                  </div>
                </div>
              );
            })()}

            {(state.players || []).map((pl: any) => (
              <div
                key={pl.slot}
                style={{
                  padding: '10px 12px',
                  borderRadius: 13,
                  background: pl.isMe ? 'color-mix(in srgb, var(--green) 11%, var(--white))' : 'var(--soft)',
                  border: pl.isMe ? '2px solid var(--green)' : '1px solid var(--line)',
                  opacity: pl.eliminated ? 0.48 : 1,
                  display: 'grid',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <BrandIcon name={pl.bot ? 'bot' : 'user'} size={15} />
                    <strong style={{ fontSize: '0.9rem' }}>{pl.name}</strong>
                    {pl.shield && <BrandIcon name="shield" size={14} />}
                  </div>
                  <strong>{pl.score} pts</strong>
                </div>

                {state.mode === 'duel' && (
                  <div style={{ display: 'grid', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 800 }}>
                      <span className="muted">HP</span>
                      <span style={{ color: pl.hp > 40 ? '#26890c' : '#e21b3c' }}>{pl.hp} / 100 HP</span>
                    </div>
                    <div className="timer-track" style={{ height: 8 }}>
                      <div
                        className="timer-fill"
                        style={{
                          width: `${pl.hp}%`,
                          background: pl.hp > 40 ? '#26890c' : '#e21b3c',
                        }}
                      />
                    </div>
                  </div>
                )}

                {state.mode === 'royale' && (
                  <div style={{ fontSize: '0.82rem', color: '#e21b3c', fontWeight: 800 }}>
                    {'♥ '.repeat(pl.lives)}
                    {'♡ '.repeat(Math.max(0, 3 - pl.lives))}
                  </div>
                )}
              </div>
            ))}
          </section>

          {/* Visual Tournament Knockout Bracket Tree */}
          {state.mode === 'tournament' && Array.isArray(state.bracket) && state.bracket.length > 0 && (
            <section className="card" style={{ display: 'grid', gap: 10, maxHeight: 350, overflowY: 'auto' }}>
              <div className="kicker">
                <BrandIcon name="trophy" size={14} />
                <span>{de ? 'TURNIERBAUM' : 'KNOCKOUT BRACKET'}</span>
              </div>
              {state.bracket.map((st: any) => (
                <div key={st.stage} style={{ display: 'grid', gap: 6 }}>
                  <div className="muted" style={{ fontSize: '0.75rem', fontWeight: 800 }}>
                    STAGE {st.stage}
                  </div>
                  {st.pairs.map((pair: any, idx: number) => {
                    const pa = state.players.find((p: any) => p.slot === pair.a);
                    const pb = state.players.find((p: any) => p.slot === pair.b);
                    const scoreA = typeof pair.aScore === 'number' ? pair.aScore : (pa?.stageScore ?? 0);
                    const scoreB = typeof pair.bScore === 'number' ? pair.bScore : (pb?.stageScore ?? 0);
                    return (
                      <div
                        key={idx}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 11,
                          background: 'var(--soft)',
                          border: '1px solid var(--line)',
                          fontSize: '0.82rem',
                          display: 'grid',
                          gap: 3,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: pair.winner === pair.a ? 800 : 600 }}>
                          <span>{pa?.name || `P${pair.a}`} {pair.winner === pair.a ? '✓' : ''}</span>
                          <span>{scoreA}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: pair.winner === pair.b ? 800 : 600 }}>
                          <span>{pb?.name || `P${pair.b}`} {pair.winner === pair.b ? '✓' : ''}</span>
                          <span>{scoreB}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};
