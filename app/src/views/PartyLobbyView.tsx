import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type {
  ActiveGameLaunch,
  GameModeId,
  OfficialPackMeta,
  PartySession,
  PlayerProfile,
} from '../types';
import { ThemedArt, type V62PaletteSpec } from '../lib/artRecolor';
import { HexMapPreviewSvg } from '../lib/twemoji';
import { CONQUEST_MAPS, PARTY_MODE_CARDS } from '../data/catalog';
import { arcadeApi, classicApi, conquestApi, hubApi, interactiveApi } from '../lib/apiClient';
import { BrandIcon } from '../components/BrandIcon';
import { RoomChat } from '../components/RoomChat';
import { sfx } from '../lib/sfx';

interface PartyLobbyViewProps {
  profile: PlayerProfile;
  palette: V62PaletteSpec;
  paletteKey: string;
  packs: OfficialPackMeta[];
  party: PartySession | null;
  onPartyChange: (next: PartySession | null) => void;
  onCreateParty: (visibility: 'private' | 'public', withBots?: number) => Promise<void>;
  onJoinPartyCode: (code: string) => Promise<void>;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  onLaunchGame: (cfg: Omit<ActiveGameLaunch, 'instanceId'>) => void;
}

export const PartyLobbyView: React.FC<PartyLobbyViewProps> = ({
  profile,
  palette,
  paletteKey,
  packs,
  party,
  onPartyChange,
  onCreateParty,
  onJoinPartyCode,
  onToast,
  onLaunchGame,
}) => {
  const de = profile.lang === 'de';
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [showAllModes, setShowAllModes] = useState(false);
  const [slateSeed, setSlateSeed] = useState(0);
  const [mapFilter, setMapFilter] = useState<'showdown' | 'europe' | 'world' | 'fictional'>('showdown');
  const [mapSeed, setMapSeed] = useState(0);
  const [rouletteLitId, setRouletteLitId] = useState<string | null>(null);
  const [launching, setLaunching] = useState(false);
  const [acting, setActing] = useState(false);

  const friendlyChoiceLabel = (id: string | null | undefined): string => {
    if (!id) return '';
    const modeCard = PARTY_MODE_CARDS[id];
    if (modeCard) return de ? modeCard.deTitle : modeCard.title;
    const mapCard = CONQUEST_MAPS.find((m) => m.id === id);
    if (mapCard) return de ? mapCard.deName : mapCard.name;
    return id.toUpperCase();
  };

  // Reset slate filters when ballot stage changes
  useEffect(() => {
    setRouletteLitId(null);
  }, [party?.ballot?.stage, party?.ballot?.round]);

  const ballot = party?.ballot || null;

  // Curate 4-card Showdown slate for Mode stage (always preserving cards with active votes!)
  const displayedModeOptions = useMemo(() => {
    if (!ballot || ballot.stage !== 'mode') return [];
    if (showAllModes || ballot.options.length <= 4) return ballot.options;
    const voted = ballot.options.filter((o) => o.count > 0 || ballot.mine === o.id);
    const unvoted = ballot.options.filter((o) => !voted.includes(o));
    const offset = (slateSeed * 3) % Math.max(1, unvoted.length);
    const rotated = [...unvoted.slice(offset), ...unvoted.slice(0, offset)];
    const combined = [...voted, ...rotated].slice(0, Math.max(4, voted.length));
    return combined;
  }, [ballot, showAllModes, slateSeed]);

  // Curate visual Hex Map Showdown cards for Map stage (replaces old 22 text chips!)
  const displayedMapOptions = useMemo(() => {
    if (!ballot || ballot.stage !== 'map') return [];
    const byId = new Map(ballot.options.map((o) => [o.id, o]));
    if (mapFilter !== 'showdown') {
      return CONQUEST_MAPS.filter((m) => m.region === mapFilter)
        .map((m) => byId.get(m.id))
        .filter(Boolean) as typeof ballot.options;
    }
    const voted = ballot.options.filter((o) => o.count > 0 || ballot.mine === o.id);
    const rest = ballot.options.filter((o) => !voted.includes(o));
    const offset = (mapSeed * 4) % Math.max(1, rest.length);
    const rotated = [...rest.slice(offset), ...rest.slice(0, offset)];
    return [...voted, ...rotated].slice(0, Math.max(4, voted.length));
  }, [ballot, mapFilter, mapSeed]);

  // No active party screen
  if (!party) {
    return (
      <div style={{ display: 'grid', gap: 22 }}>
        <section className="card" style={{ padding: '26px 28px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.25fr) minmax(220px, 0.75fr)',
              gap: 24,
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="kicker">
                <BrandIcon name="users" size={14} />
                <span>{de ? 'GRUPPEN-SHOWDOWN' : 'JACKBOX-STYLE PARTY LOBBY'}</span>
              </div>
              <h1 style={{ fontSize: 'clamp(1.8rem, 2.8vw, 2.35rem)' }}>
                {de
                  ? 'Ein Raumcode. Vier illustrierte Wahlkarten. Kein Chip-Friedhof.'
                  : 'One Room PIN. Four Illustrated Showdown Cards. Live Tie-Breaker Roulette.'}
              </h1>
              <p className="muted" style={{ fontSize: '0.95rem' }}>
                {de
                  ? 'Lade Freunde per Code ein oder füge KI-Rivalen hinzu. Stimmt mit Live-Stickern über Spielmodus und Eroberungskarte ab, feuert Reaktionen in den Chat und startet nahtlos ins Spiel.'
                  : 'Gather friends with a 6-character PIN or add Rival Bots in one click. Cast live voter stickers on 4 illustrated mode & map cards, trigger Hype bursts while waiting, and launch straight into the match.'}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-accent btn-lg btn-sweep"
                  disabled={busy}
                  onClick={async () => {
                    sfx.launch();
                    setBusy(true);
                    try {
                      await onCreateParty('private', 0);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <BrandIcon name="plus" size={17} />
                  <span>{de ? 'Party-Lobby erstellen' : 'Create Party Lobby'}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-gold btn-lg btn-sweep"
                  disabled={busy}
                  onClick={async () => {
                    sfx.launch();
                    setBusy(true);
                    try {
                      await onCreateParty('private', 2);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <BrandIcon name="bot" size={17} />
                  <span>{de ? 'Party + 2 Bots testen' : 'Start Party with 2 Bots'}</span>
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!joinCode.trim() || busy) return;
                  setBusy(true);
                  try {
                    await onJoinPartyCode(joinCode.trim().toUpperCase());
                  } finally {
                    setBusy(false);
                  }
                }}
                style={{ display: 'flex', gap: 8, maxWidth: 380, marginTop: 4 }}
              >
                <input
                  className="field"
                  value={joinCode}
                  maxLength={8}
                  placeholder={de ? 'Party-PIN (z. B. P-ABC234)' : 'Enter Party PIN (e.g. ABC234)'}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                />
                <button type="submit" className="btn btn-secondary" disabled={!joinCode.trim() || busy}>
                  {de ? 'Beitreten' : 'Join'}
                </button>
              </form>
            </div>

            <div className="v62-art-box" style={{ height: 230 }}>
              <ThemedArt kind="social" palette={palette} paletteKey={paletteKey} alt="Party Lobby" />
            </div>
          </div>
        </section>
      </div>
    );
  }

  // Helpers for active party mutations
  const syncState = (nextState: any) => {
    onPartyChange({
      ...party,
      ...nextState,
      token: party.token,
      selectedPack: party.selectedPack,
    });
  };

  const handleVote = async (choiceId: string) => {
    if (!ballot || acting) return;
    setActing(true);
    sfx.vote();
    try {
      const res = await hubApi.partyVote(party.code, party.token, ballot.round, choiceId);
      syncState(res.state);
    } catch (e: any) {
      onToast(e.message || 'Vote failed', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleMysteryVote = async (pool: { id: string }[]) => {
    if (!pool.length || acting) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    await handleVote(pick.id);
    const label = friendlyChoiceLabel(pick.id);
    onToast(de ? `Zufallswahl: ${label}!` : `Mystery vote cast for ${label}!`, 'info');
  };

  const handleAddBot = async () => {
    sfx.click();
    try {
      const res = await hubApi.partyAddBot(party.code, party.token);
      syncState(res.state);
      onToast(de ? 'KI-Rivale ist der Party beigetreten und hat abgestimmt!' : 'Rival Bot joined and cast a vote!', 'success');
    } catch (e: any) {
      onToast(e.message || 'Could not add bot', 'error');
    }
  };

  const handleLockWithRoulette = async () => {
    if (!ballot || !ballot.canLock || acting) return;
    setActing(true);
    sfx.click();
    try {
      const res = await hubApi.partyBallotLock(party.code, party.token, ballot.round);
      const nextBallot = res.state.ballot;
      const tied: string[] | null = nextBallot?.lastTie || null;
      const winner: string | null = nextBallot?.lastWinner || null;

      if (tied && tied.length > 1 && winner) {
        // Animate Jackbox tie-breaker spotlight roulette before settling!
        for (let step = 0; step < 8; step++) {
          const id = tied[step % tied.length];
          setRouletteLitId(id);
          sfx.tick();
          await new Promise((r) => setTimeout(r, 120 + step * 25));
        }
        setRouletteLitId(winner);
        sfx.fanfare();
        await new Promise((r) => setTimeout(r, 450));
      } else {
        sfx.fanfare();
      }

      setRouletteLitId(null);
      syncState(res.state);
    } catch (e: any) {
      onToast(e.message || 'Could not lock ballot', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleResetBallot = async () => {
    if (acting) return;
    setActing(true);
    sfx.click();
    try {
      const res = await hubApi.partyBallotReset(party.code, party.token);
      syncState(res.state);
    } catch (e: any) {
      onToast(e.message || 'Could not reset vote', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleHypeToy = async (kind: 'hype' | 'nudge') => {
    sfx.emote();
    try {
      await hubApi.partyReact(party.code, party.token, kind === 'hype' ? '🎉' : '⚡');
      const unvoted = party.players.length - (ballot?.cast || 0);
      const iVoted = !!ballot?.mine;
      const msg =
        kind === 'hype'
          ? de
            ? 'feiert die Lobby an — macht euch bereit!'
            : 'hyped the table — get ready!'
          : !iVoted
            ? de
              ? 'trommelt die Runde zur Abstimmung zusammen!'
              : 'rallied the table — time to cast our votes!'
            : unvoted > 0
              ? de
                ? `stupst die Runde an (${unvoted} Stimme fehlt noch!)`
                : `nudged the table (${unvoted} vote still open!)`
              : de
                ? 'ist startklar — Zeit zum Einloggen!'
                : 'is locked and ready to roll!';
      const res = await hubApi.partyChat(party.code, party.token, msg);
      syncState(res.state);
    } catch {}
  };

  const handleLaunchVotedGame = async () => {
    if (!ballot || !ballot.mode || launching) return;
    setLaunching(true);
    sfx.launch();
    try {
      const mode = ballot.mode as GameModeId;
      const mapId = ballot.map || 'kingdom';
      const botCount = party.players.filter((p) => p.bot).length;
      const humanCount = party.players.filter((p) => !p.bot).length;
      const isSoloHuman = humanCount <= 1;
      const packId = party.selectedPack || 'mixed';

      if (mode === 'conquest') {
        const res = await conquestApi.call({
          action: 'create',
          name: profile.name,
          avatar: profile.avatar,
          map: mapId,
          size: 3,
          mode: 'classic',
          tempo: 'round',
          pack: packId,
          solo: isSoloHuman,
          bots: Math.max(1, Math.min(3, botCount || 1)),
          worldRules: true,
          powers: true,
        });
        await hubApi.partyGame(
          party.code,
          party.token,
          ballot.round,
          { kind: 'conquest', mode: 'conquest', map: mapId, code: res.state.code },
          res.token
        );
        onLaunchGame({
          mode: 'conquest',
          packId,
          mapId,
          joinCode: res.state.code,
          existingToken: res.token,
          fromParty: true,
          partyBotCount: botCount,
        });
      } else if (mode === 'classic') {
        const res = await classicApi.call({
          action: 'create',
          name: profile.name,
          avatar: profile.avatar,
          duration: profile.defaultTimer || 20,
          visibility: party.visibility,
        });
        if (botCount > 0) {
          for (let i = 0; i < Math.min(4, botCount); i++) {
            await classicApi.call({ action: 'addBot', code: res.state.code, token: res.token });
          }
        }
        await hubApi.partyGame(
          party.code,
          party.token,
          ballot.round,
          { kind: 'classic', mode: 'classic', code: res.state.code },
          res.token
        );
        onLaunchGame({
          mode: 'classic',
          packId,
          joinCode: res.state.code,
          existingToken: res.token,
          fromParty: true,
          partyBotCount: botCount,
        });
      } else if (mode === 'interactive') {
        const res = await interactiveApi.call({
          action: 'create',
          name: profile.name,
          pack: 'mixed',
          kind: 'mixed',
          count: 10,
          solo: isSoloHuman,
          bots: Math.min(4, botCount),
        });
        await hubApi.partyGame(
          party.code,
          party.token,
          ballot.round,
          { kind: 'interactive', mode: 'interactive', code: res.state.code },
          res.token
        );
        onLaunchGame({
          mode: 'interactive',
          packId: 'mixed',
          joinCode: res.state.code,
          existingToken: res.token,
          fromParty: true,
        });
      } else {
        // Arcade family (royale, duel, jackpot, showdown, auction, mix, tournament)
        const res = await arcadeApi.call({
          action: 'create',
          name: profile.name,
          mode,
          pack: packId,
          rounds: 5,
          size: mode === 'duel' ? 2 : 4,
          solo: isSoloHuman,
          bots: Math.max(1, botCount),
        });
        await hubApi.partyGame(
          party.code,
          party.token,
          ballot.round,
          { kind: 'arcade', mode, code: res.state.code },
          res.token
        );
        onLaunchGame({
          mode,
          packId,
          joinCode: res.state.code,
          existingToken: res.token,
          fromParty: true,
          partyBotCount: botCount,
        });
      }
    } catch (e: any) {
      onToast(e.message || 'Could not launch game', 'error');
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="party-grid">
      {/* ── Main Voting & Roster Stage ── */}
      <div style={{ display: 'grid', gap: 16 }}>
        {/* Party PIN & Waiting Toys Bar */}
        <section
          className="card"
          style={{
            background: 'linear-gradient(145deg, var(--stage-a), var(--stage-b))',
            color: '#fff',
            borderColor: 'var(--edge)',
            display: 'grid',
            gap: 14,
          }}
        >
          <div className="section-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div
                style={{
                  padding: '8px 14px',
                  borderRadius: 12,
                  background: '#fffdf8',
                  color: '#261b18',
                  fontFamily: 'Fredoka, sans-serif',
                  fontSize: '1.32rem',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                }}
              >
                P-{party.code}
              </div>
              <button
                type="button"
                className="btn btn-gold btn-sm btn-sweep"
                onClick={() => {
                  navigator.clipboard?.writeText(`P-${party.code}`).catch(() => {});
                  sfx.click();
                  onToast(de ? `Code P-${party.code} kopiert!` : `Copied P-${party.code} to clipboard!`, 'success');
                }}
              >
                <span>{de ? 'Code kopieren' : 'Copy PIN'}</span>
              </button>
              {party.host && (!ballot || ['mode', 'map'].includes(ballot.stage)) && (
                <button type="button" className="btn btn-stage-ghost btn-sm" onClick={handleAddBot}>
                  <BrandIcon name="bot" size={15} />
                  <span>{de ? '+ KI-Rivale' : '+ Add Rival Bot'}</span>
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-stage-ghost btn-sm" onClick={() => handleHypeToy('hype')}>
                <BrandIcon name="sparkle" size={15} />
                <span>{de ? 'Jubel!' : 'Hype Table'}</span>
              </button>
              <button type="button" className="btn btn-stage-ghost btn-sm" onClick={() => handleHypeToy('nudge')}>
                <BrandIcon name="bolt" size={15} />
                <span>{de ? 'Anstupsen' : 'Nudge Vote'}</span>
              </button>
              <button
                type="button"
                className="btn btn-stage-ghost btn-sm"
                onClick={async () => {
                  try {
                    await hubApi.partyLeave(party.code, party.token);
                  } catch {}
                  onPartyChange(null);
                }}
              >
                <span>{de ? 'Verlassen' : 'Leave'}</span>
              </button>
            </div>
          </div>

          {/* Connected Players Strip */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {party.players.map((pl) => {
              const hasVoted = ballot?.options.some((o) => o.voters.some((v) => v.name === pl.name));
              return (
                <div
                  key={pl.name}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '6px 11px',
                    borderRadius: 999,
                    background: pl.isMe ? 'rgba(255, 214, 126, 0.25)' : 'rgba(0,0,0,0.2)',
                    border: pl.isMe ? '1px solid var(--spark)' : '1px solid rgba(255,255,255,0.2)',
                    fontSize: '0.82rem',
                    fontWeight: 750,
                  }}
                >
                  <BrandIcon name={pl.bot ? 'bot' : pl.host ? 'crown' : 'user'} size={14} />
                  <span>{pl.name}</span>
                  {hasVoted && (
                    <span
                      style={{
                        padding: '1px 6px',
                        borderRadius: 999,
                        background: '#26890c',
                        color: '#fff',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                      }}
                    >
                      {de ? 'BEREIT' : 'VOTED'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Tie-Breaker / Winner Spotlight Callout (derived directly from authoritative server ballot!) */}
        {ballot?.lastWinner && (
          <motion.div
            key={`${ballot.round}-${ballot.lastWinner}`}
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="card"
            style={{
              padding: '12px 16px',
              background: 'color-mix(in srgb, var(--spark) 28%, var(--white))',
              borderColor: '#d89e00',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, fontWeight: 800 }}>
              <BrandIcon name="trophy" size={18} />
              <span>
                {ballot.lastTie && ballot.lastTie.length > 1
                  ? de
                    ? `Roulette-Entscheidung zwischen ${ballot.lastTie.length} Favoriten → ${friendlyChoiceLabel(ballot.lastWinner)} gewinnt!`
                    : `Tie-Breaker Roulette spun across ${ballot.lastTie.length} tied picks → ${friendlyChoiceLabel(ballot.lastWinner)} wins!`
                  : de
                    ? `Abstimmung entschieden: ${friendlyChoiceLabel(ballot.lastWinner)}!`
                    : `Table voted for ${friendlyChoiceLabel(ballot.lastWinner)}!`}
              </span>
            </div>
          </motion.div>
        )}

        {/* Enable voting if legacy non-voting party */}
        {!ballot && (
          <section className="card" style={{ textAlign: 'center', display: 'grid', gap: 12 }}>
            <h3>{de ? 'Showdown-Abstimmung aktivieren' : 'Start Showdown Game Vote'}</h3>
            {party.host ? (
              <button
                type="button"
                className="btn btn-accent btn-sweep"
                style={{ justifySelf: 'center' }}
                onClick={async () => {
                  const res = await hubApi.partyEnableVoting(party.code, party.token);
                  syncState(res.state);
                }}
              >
                <BrandIcon name="play" size={16} />
                <span>{de ? 'Abstimmung starten' : 'Open 4-Card Showdown Vote'}</span>
              </button>
            ) : (
              <p className="muted">{de ? 'Warte auf den Party-Leader…' : 'Waiting for party leader…'}</p>
            )}
          </section>
        )}

        {/* ── STAGE 1: 4-CARD ILLUSTRATED MODE SHOWDOWN ── */}
        {ballot && ballot.stage === 'mode' && (
          <section className="card" style={{ display: 'grid', gap: 16 }}>
            <div className="section-head">
              <div>
                <div className="kicker">
                  {de ? 'SCHRITT 1 · SPIELMODUS WÄHLEN' : 'ROUND 1 · GAME SHOWDOWN VOTE'} ({ballot.cast}/{ballot.total})
                </div>
                <h2 style={{ fontSize: '1.45rem' }}>
                  {de ? 'Worauf habt ihr Lust?' : 'Pick tonight’s game on the table!'}
                </h2>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="v62-chip"
                  onClick={() => {
                    sfx.click();
                    setSlateSeed((s) => s + 1);
                  }}
                >
                  <BrandIcon name="compass" size={15} />
                  <span>{de ? '4 neue Karten' : 'Shuffle 4 Cards'}</span>
                </button>
                <button
                  type="button"
                  className="v62-chip"
                  onClick={() => handleMysteryVote(displayedModeOptions)}
                >
                  <BrandIcon name="sparkle" size={15} />
                  <span>{de ? 'Zufall' : 'Mystery Pick'}</span>
                </button>
                <button
                  type="button"
                  className="v62-chip"
                  onClick={() => setShowAllModes((v) => !v)}
                >
                  <span>{showAllModes ? (de ? '4er-Showdown' : '4-Card Slate') : de ? 'Alle Modi' : 'All Modes'}</span>
                </button>
              </div>
            </div>

            {party.players.length < 2 && (
              <div
                style={{
                  padding: '11px 14px',
                  borderRadius: 13,
                  background: 'var(--soft)',
                  border: '1px solid var(--line)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                  {de
                    ? 'Mindestens 2 Spieler nötig zum Abschließen — teile deinen PIN oder füge einen KI-Rivalen hinzu!'
                    : 'Need at least 2 voters to lock the ballot — share your PIN or add a Rival Bot!'}
                </span>
                {party.host && (
                  <button type="button" className="btn btn-accent btn-sm" onClick={handleAddBot}>
                    <BrandIcon name="bot" size={15} />
                    <span>{de ? '+ KI-Rivale hinzufügen' : '+ Add Rival Bot'}</span>
                  </button>
                )}
              </div>
            )}

            <div className="grid-2">
              {displayedModeOptions.map((opt) => {
                const spec = PARTY_MODE_CARDS[opt.id] || PARTY_MODE_CARDS.classic;
                const selected = ballot.mine === opt.id;
                const lit = rouletteLitId === opt.id;
                const pct = ballot.total > 0 ? Math.round((opt.count / ballot.total) * 100) : 0;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`vote-card ${selected ? 'selected' : ''} ${lit ? 'roulette-lit' : ''}`}
                    onClick={() => handleVote(opt.id)}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '92px minmax(0, 1fr)', gap: 14, alignItems: 'center' }}>
                      <div className="v62-art-box" style={{ height: 86, padding: 6 }}>
                        <ThemedArt kind={spec.art} palette={palette} paletteKey={paletteKey} alt={spec.title} />
                      </div>
                      <div style={{ display: 'grid', gap: 4 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                          <span className="kicker" style={{ fontSize: '0.68rem' }}>
                            <BrandIcon name={spec.icon} size={13} />
                            <span>{de ? spec.deSeats : spec.seats}</span>
                          </span>
                          <span style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--green)' }}>
                            {opt.count} {opt.count === 1 ? (de ? 'Stimme' : 'Vote') : de ? 'Stimmen' : 'Votes'}
                          </span>
                        </div>
                        <h3 style={{ fontSize: '1.16rem' }}>{de ? spec.deTitle : spec.title}</h3>
                        <p className="muted" style={{ fontSize: '0.82rem' }}>
                          {de ? spec.deTagline : spec.tagline}
                        </p>
                      </div>
                    </div>

                    {/* Vote Progress Bar */}
                    <div className="timer-track" style={{ height: 8 }}>
                      <div
                        className="timer-fill"
                        style={{
                          width: `${pct}%`,
                          background: selected ? 'var(--green)' : '#d89e00',
                        }}
                      />
                    </div>

                    {/* Live Voter Stickers */}
                    <div className="voter-chips">
                      {opt.voters.length === 0 ? (
                        <span className="muted" style={{ fontSize: '0.75rem', fontWeight: 650 }}>
                          {de ? 'Tippen zum Abstimmen' : 'Click card to place your sticker'}
                        </span>
                      ) : (
                        opt.voters.map((v) => (
                          <motion.span
                            key={v.name}
                            initial={{ scale: 0.7, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="voter-chip"
                          >
                            <BrandIcon name="check" size={12} />
                            <span>{v.name}</span>
                          </motion.span>
                        ))
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {party.host && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-accent btn-lg btn-sweep"
                  disabled={!ballot.canLock || acting}
                  onClick={handleLockWithRoulette}
                >
                  <BrandIcon name="lock" size={16} />
                  <span>
                    {ballot.canLock
                      ? de
                        ? 'Stimmen einloggen & Gewinner ziehen!'
                        : 'Lock Votes & Spin Winner!'
                      : de
                        ? `Warte auf alle Stimmen (${ballot.cast}/${ballot.total})`
                        : `Waiting for all players (${ballot.cast}/${ballot.total})`}
                  </span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* ── STAGE 2: VISUAL HEX CONQUEST MAP SHOWDOWN (NO 22 DULL CHIPS!) ── */}
        {ballot && ballot.stage === 'map' && (
          <section className="card" style={{ display: 'grid', gap: 16 }}>
            <div className="section-head">
              <div>
                <div className="kicker">
                  {de ? 'SCHRITT 2 · SCHLACHTFELD WÄHLEN' : 'ROUND 2 · HEX MAP SHOWDOWN'} ({ballot.cast}/{ballot.total})
                </div>
                <h2 style={{ fontSize: '1.45rem' }}>
                  {de ? 'Welche Karte wollt ihr erobern?' : 'Vote on your Hex Conquest battlefield!'}
                </h2>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(
                  [
                    ['showdown', de ? '4er-Showdown' : 'Showdown 4'],
                    ['europe', de ? 'Europa (10)' : 'Europe (10)'],
                    ['world', de ? 'Welt (10)' : 'World (10)'],
                    ['fictional', de ? 'Königreiche (2)' : 'Kingdoms (2)'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`v62-chip ${mapFilter === id ? 'party-live' : ''}`}
                    onClick={() => setMapFilter(id)}
                  >
                    <span>{label}</span>
                  </button>
                ))}
                {mapFilter === 'showdown' && (
                  <button
                    type="button"
                    className="v62-chip"
                    onClick={() => setMapSeed((s) => s + 1)}
                  >
                    <BrandIcon name="compass" size={14} />
                    <span>{de ? 'Mischen' : 'Shuffle 4'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="v62-chip"
                  onClick={() => handleMysteryVote(displayedMapOptions)}
                >
                  <BrandIcon name="sparkle" size={14} />
                  <span>{de ? 'Zufall' : 'Mystery Map'}</span>
                </button>
              </div>
            </div>

            <div className="grid-2">
              {displayedMapOptions.map((opt) => {
                const mapMeta = CONQUEST_MAPS.find((m) => m.id === opt.id) || CONQUEST_MAPS[0];
                const selected = ballot.mine === opt.id;
                const lit = rouletteLitId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`vote-card ${selected ? 'selected' : ''} ${lit ? 'roulette-lit' : ''}`}
                    onClick={() => handleVote(opt.id)}
                  >
                    <div
                      style={{
                        borderRadius: 13,
                        background: 'var(--soft)',
                        padding: 8,
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <HexMapPreviewSvg mapId={opt.id} scale="2" height={116} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <div>
                        <h3 style={{ fontSize: '1.12rem' }}>{de ? mapMeta.deName : mapMeta.name}</h3>
                        <span className="muted" style={{ fontSize: '0.78rem', textTransform: 'uppercase', fontWeight: 750 }}>
                          {mapMeta.region}
                        </span>
                      </div>
                      <span style={{ fontWeight: 800, color: 'var(--green)' }}>
                        {opt.count} {opt.count === 1 ? (de ? 'Stimme' : 'Vote') : de ? 'Stimmen' : 'Votes'}
                      </span>
                    </div>
                    <div className="voter-chips">
                      {opt.voters.map((v) => (
                        <span key={v.name} className="voter-chip">
                          <BrandIcon name="check" size={12} />
                          <span>{v.name}</span>
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            {party.host && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <button type="button" className="btn btn-secondary" disabled={acting} onClick={handleResetBallot}>
                  {de ? 'Neu abstimmen' : 'Restart Vote'}
                </button>
                <button
                  type="button"
                  className="btn btn-accent btn-lg btn-sweep"
                  disabled={!ballot.canLock || acting}
                  onClick={handleLockWithRoulette}
                >
                  <BrandIcon name="lock" size={16} />
                  <span>{de ? 'Karte bestätigen!' : 'Lock Map Vote!'}</span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* ── STAGE 3: READY TO LAUNCH (TOPIC PACK + SEAMLESS ROOM HANDOFF) ── */}
        {ballot && (ballot.stage === 'ready' || ballot.stage === 'launched') && (
          <section className="card" style={{ display: 'grid', gap: 16 }}>
            <div className="section-head">
              <div>
                <div className="kicker">{de ? 'BEREIT ZUM START' : 'WINNER LOCKED IN'}</div>
                <h2 style={{ fontSize: '1.55rem' }}>
                  {PARTY_MODE_CARDS[ballot.mode || 'classic']?.[de ? 'deTitle' : 'title'] || ballot.mode?.toUpperCase()}
                  {ballot.map
                    ? ` · ${CONQUEST_MAPS.find((m) => m.id === ballot.map)?.[de ? 'deName' : 'name'] || ballot.map}`
                    : ''}
                </h2>
              </div>
              {party.host && (
                <button type="button" className="btn btn-secondary btn-sm" disabled={acting} onClick={handleResetBallot}>
                  {de ? 'Neue Abstimmung' : 'New Vote'}
                </button>
              )}
            </div>

            {ballot.mode !== 'interactive' && (
              <div style={{ display: 'grid', gap: 8 }}>
                <label style={{ fontWeight: 750, fontSize: '0.88rem' }}>
                  {de ? 'Fragenpaket für diese Runde (41 zweisprachige Pakete)' : 'Quiz Topic Pack (41 official bilingual packs)'}
                </label>
                <select
                  className="field"
                  disabled={!party.host}
                  value={party.selectedPack}
                  onChange={(e) => onPartyChange({ ...party, selectedPack: e.target.value })}
                >
                  {packs.map((pk) => (
                    <option key={pk.id} value={pk.id}>
                      [{pk.code}] {de ? pk.deTitle : pk.title} — {de ? pk.deDescription : pk.description}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {party.host ? (
              <button
                type="button"
                className="btn btn-accent btn-lg btn-sweep"
                disabled={launching}
                onClick={handleLaunchVotedGame}
              >
                <BrandIcon name="play" size={18} />
                <span>
                  {launching
                    ? de
                      ? 'Starte Spielraum…'
                      : 'Launching room for party…'
                    : de
                      ? 'Spiel für die ganze Party starten!'
                      : 'Launch Match For Everyone!'}
                </span>
              </button>
            ) : (
              <p className="muted" style={{ fontWeight: 700 }}>
                {de
                  ? 'Der Party-Leader startet gleich das Spiel — du trittst automatisch bei!'
                  : 'Waiting for party leader to press Launch — you will enter automatically!'}
              </p>
            )}
          </section>
        )}
      </div>

      {/* ── Live Party Room Chat + Crowd Reactions ── */}
      <RoomChat
        messages={party.chat}
        de={de}
        title={de ? 'Party-Chat' : 'Party Table Chat'}
        onSend={async (text) => {
          try {
            const res = await hubApi.partyChat(party.code, party.token, text);
            syncState(res.state);
          } catch (e: any) {
            onToast(e.message || 'Chat failed', 'error');
          }
        }}
        onReact={async (wireEmoji) => {
          try {
            const res = await hubApi.partyReact(party.code, party.token, wireEmoji);
            syncState(res.state);
          } catch {}
        }}
      />
    </div>
  );
};
