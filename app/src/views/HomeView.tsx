import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ActiveGameLaunch, OfficialPackMeta, PlayerProfile, RouteId } from '../types';
import type { GuidedWorldId } from './GamesView';
import { ThemedArt, type V62PaletteSpec } from '../lib/artRecolor';
import { HexMapPreviewSvg } from '../lib/twemoji';
import { getDailyConquestPick } from '../data/catalog';
import { hubApi } from '../lib/apiClient';
import { BrandIcon } from '../components/BrandIcon';
import { sfx } from '../lib/sfx';

interface HomeViewProps {
  profile: PlayerProfile;
  palette: V62PaletteSpec;
  paletteKey: string;
  packs: OfficialPackMeta[];
  onNavigate: (r: RouteId) => void;
  onOpenGuidedWorld: (world: GuidedWorldId | null) => void;
  onJoinPin: (pin: string, opts: { password?: string; spectator?: boolean }) => Promise<void>;
  onCreateParty: (visibility: 'private' | 'public') => Promise<void>;
  onLaunchGame: (cfg: Omit<ActiveGameLaunch, 'instanceId'>) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  palette,
  paletteKey,
  packs,
  onOpenGuidedWorld,
  onJoinPin,
  onCreateParty,
  onLaunchGame,
}) => {
  const de = profile.lang === 'de';
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [spectator, setSpectator] = useState(false);
  const [joining, setJoining] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createMode, setCreateMode] = useState<'party' | 'classic'>('party');
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [classicTimer, setClassicTimer] = useState<number>(profile.defaultTimer || 20);
  const [classicPassword, setClassicPassword] = useState('');
  const [classicApproval, setClassicApproval] = useState(false);
  const [publicRoomsOpen, setPublicRoomsOpen] = useState(false);
  const [publicRooms, setPublicRooms] = useState<
    { kind: string; code: string; players: number; pack: string; phase: string }[]
  >([]);
  const [loadingPublic, setLoadingPublic] = useState(false);

  const dailyPick = useMemo(() => getDailyConquestPick(packs), [packs]);

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim() || joining) return;
    sfx.click();
    setJoining(true);
    try {
      await onJoinPin(pin.trim(), { password: password || undefined, spectator });
    } finally {
      setJoining(false);
    }
  };

  const handleLoadPublicRooms = async () => {
    sfx.click();
    setPublicRoomsOpen(true);
    setLoadingPublic(true);
    try {
      const res = await hubApi.directory();
      setPublicRooms(res.rooms || []);
    } catch {
      setPublicRooms([]);
    } finally {
      setLoadingPublic(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 26 }}>
      {/* ── V62 Illustrated Tabletop 3-Column Hero Stage ── */}
      <section className="v62-tabletop-stage" aria-label={de ? 'Bereit zum Spielen' : 'Ready to play'}>
        {/* Left: Ready to play? PIN + Create Room + Guided Finder */}
        <div className="v62-join-panel">
          <div style={{ display: 'grid', gap: 6 }}>
            <h1>{de ? 'Bereit zum Spielen?' : 'Ready to play?'}</h1>
            <p>
              {de
                ? 'Tritt Freunden per PIN bei oder lass dich Schritt für Schritt ins Spiel führen.'
                : 'Enter a friend’s room PIN or let the Game Night Director set your table.'}
            </p>
          </div>

          <form onSubmit={handleJoinSubmit} style={{ display: 'grid', gap: 10 }}>
            <div className="v62-pin-row">
              <input
                className="v62-pin-input"
                value={pin}
                maxLength={8}
                placeholder="ABC234"
                aria-label={de ? 'Raumcode eingeben' : 'Enter room code'}
                onChange={(e) => setPin(e.target.value.toUpperCase())}
              />
              <button
                type="submit"
                className="btn btn-gold btn-sweep"
                disabled={!pin.trim() || joining}
              >
                <BrandIcon name="play" size={16} />
                <span>{joining ? (de ? 'Lädt…' : 'Joining…') : de ? 'Beitreten' : 'Join'}</span>
              </button>
            </div>

            <details className="v62-disclosure">
              <summary>
                <span>{de ? 'Beitrittsoptionen' : 'Join options'}</span>
                <span aria-hidden="true">⌄</span>
              </summary>
              <div style={{ display: 'grid', gap: 10, paddingBottom: 12, paddingTop: 4 }}>
                <input
                  type="password"
                  className="field"
                  style={{
                    minHeight: 38,
                    background: 'rgba(255,255,255,0.92)',
                    color: '#261b18',
                    fontSize: '0.85rem',
                  }}
                  placeholder={de ? 'Optionales Raumpasswort' : 'Optional room password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.83rem', fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={spectator}
                      onChange={(e) => setSpectator(e.target.checked)}
                    />
                    <span>{de ? 'Als Zuschauer beitreten' : 'Join as spectator'}</span>
                  </label>
                  <button
                    type="button"
                    className="btn btn-stage-ghost btn-sm"
                    style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.78rem' }}
                    onClick={handleLoadPublicRooms}
                  >
                    <BrandIcon name="globe" size={14} />
                    <span>{de ? 'Offene Räume' : 'Public rooms'}</span>
                  </button>
                </div>
              </div>
            </details>
          </form>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button
              type="button"
              className="btn btn-gold btn-sweep"
              onClick={() => {
                sfx.click();
                setCreateOpen(true);
              }}
            >
              <BrandIcon name="plus" size={16} />
              <span>{de ? 'Raum erstellen' : 'Create room'}</span>
            </button>

            <button
              type="button"
              className="btn btn-stage-ghost btn-sweep"
              onClick={() => {
                sfx.click();
                onOpenGuidedWorld(null);
              }}
            >
              <BrandIcon name="compass" size={16} />
              <span>{de ? 'Spiel-Finder' : 'Guide Me'}</span>
            </button>
          </div>
        </div>

        {/* Center: Live-Recoloured Isometric Hex Tabletop Illustration */}
        <div className="v62-board-center">
          <ThemedArt
            kind="tabletop"
            palette={palette}
            paletteKey={paletteKey}
            alt="Illustrated Hex Kingdom game board"
            className="v62-board-img"
          />
        </div>

        {/* Right: Floating Daily Conquest Hex-Map Card */}
        <aside className="v62-daily-card" aria-label={de ? 'Tages-Eroberung' : 'Daily Conquest'}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="kicker" style={{ fontSize: '0.67rem' }}>
              {de ? 'HEUTIGE MISSION' : 'TODAY’S MAP'}
            </span>
            <span className="voter-chip" style={{ fontSize: '0.7rem', padding: '2px 7px' }}>
              {de ? '1gg2 KI' : '1v2 AI'}
            </span>
          </div>
          <div
            style={{
              borderRadius: 14,
              background: 'var(--soft)',
              padding: '10px 8px',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <HexMapPreviewSvg mapId={dailyPick.map.id} scale="2" height={124} />
          </div>
          <div style={{ display: 'grid', gap: 2 }}>
            <h3 style={{ fontSize: '1.12rem' }}>{de ? 'Tages-Eroberung' : 'Daily Conquest'}</h3>
            <p className="muted" style={{ fontSize: '0.82rem', fontWeight: 650 }}>
              {de ? dailyPick.map.deName : dailyPick.map.name} ·{' '}
              {de ? dailyPick.pack.deTitle : dailyPick.pack.title}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-accent btn-sweep"
            onClick={() => {
              sfx.launch();
              onLaunchGame({
                mode: 'conquest',
                packId: dailyPick.pack.id,
                mapId: dailyPick.map.id,
                solo: true,
                conquestScale: 3,
                conquestMode: 'classic',
                conquestTempo: 'round',
                conquestBots: 2,
                conquestWorldRules: true,
                conquestPowers: true,
              });
            }}
          >
            <BrandIcon name="play" size={15} />
            <span>{de ? 'Karte spielen' : 'Play map'}</span>
          </button>
        </aside>
      </section>

      {/* ── Bottom Row: Choose your game world (4 Colour-Crested Spotlights + Guided Setup) ── */}
      <section style={{ display: 'grid', gap: 14 }} aria-label={de ? 'Wähle dein Spiel' : 'Choose your game'}>
        <div className="section-head">
          <div>
            <div className="kicker">{de ? '4 SPIELWELTEN ENTDECKEN' : '4 DISTINCT GAME WORLDS'}</div>
            <h2 style={{ fontSize: '1.52rem' }}>{de ? 'Wähle dein Spiel' : 'Choose your game'}</h2>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              sfx.click();
              onOpenGuidedWorld(null);
            }}
          >
            <BrandIcon name="compass" size={15} />
            <span>{de ? 'Geführte Spielauswahl (3 Schritte) →' : 'Guided 3-Step Game Finder →'}</span>
          </button>
        </div>

        <div className="grid-4">
          {/* 1. Hex Conquest */}
          <article
            className="journey-choice-card"
            style={{ '--crest': '#ba5941', cursor: 'default' } as React.CSSProperties}
          >
            <div className="journey-crest-top" style={{ padding: '10px 14px' }}>
              <span className="journey-crest-badge">
                <BrandIcon name="conquest" size={12} />
                <span>{de ? 'STRATEGIE' : 'STRATEGY'}</span>
              </span>
              <span className="muted" style={{ fontSize: '0.73rem', fontWeight: 800 }}>
                {de ? '22 Karten' : '22 Maps'}
              </span>
            </div>
            <div className="journey-card-body" style={{ padding: 15 }}>
              <div className="journey-art-stage" style={{ height: 136 }}>
                <ThemedArt kind="conquest" palette={palette} paletteKey={paletteKey} alt="Hex Conquest" />
              </div>
              <div style={{ flex: 1, display: 'grid', gap: 4 }}>
                <h3 style={{ fontSize: '1.18rem' }}>{de ? 'Hex-Eroberung' : 'Hex Conquest'}</h3>
                <p className="muted" style={{ fontSize: '0.84rem' }}>
                  {de
                    ? 'Erobere Gebiete auf 22 echten Länder- oder Königreichskarten.'
                    : 'Capture territory across real geographic or kingdom hex maps.'}
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-accent btn-sm btn-sweep"
                  onClick={() => {
                    sfx.launch();
                    onLaunchGame({
                      mode: 'conquest',
                      packId: 'mixed',
                      mapId: 'kingdom',
                      solo: true,
                      conquestScale: 3,
                      conquestMode: 'classic',
                      conquestTempo: 'round',
                      conquestBots: 2,
                      conquestWorldRules: true,
                      conquestPowers: true,
                    });
                  }}
                >
                  <BrandIcon name="play" size={14} />
                  <span>{de ? 'Start' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    sfx.click();
                    onOpenGuidedWorld('conquest');
                  }}
                  title="Choose map, campaign or custom world"
                >
                  <span>{de ? 'Karten →' : 'Setup →'}</span>
                </button>
              </div>
            </div>
          </article>

          {/* 2. Party Arcade */}
          <article
            className="journey-choice-card"
            style={{ '--crest': '#d89e00', cursor: 'default' } as React.CSSProperties}
          >
            <div className="journey-crest-top" style={{ padding: '10px 14px' }}>
              <span className="journey-crest-badge">
                <BrandIcon name="bolt" size={12} />
                <span>{de ? 'GAME-SHOW' : 'GAME SHOW'}</span>
              </span>
              <span className="muted" style={{ fontSize: '0.73rem', fontWeight: 800 }}>
                {de ? '8 Modi' : '8 Modes'}
              </span>
            </div>
            <div className="journey-card-body" style={{ padding: 15 }}>
              <div className="journey-art-stage" style={{ height: 136 }}>
                <ThemedArt kind="shop" palette={palette} paletteKey={paletteKey} alt="Party Arcade" />
              </div>
              <div style={{ flex: 1, display: 'grid', gap: 4 }}>
                <h3 style={{ fontSize: '1.18rem' }}>{de ? 'Party-Arcade' : 'Party Arcade'}</h3>
                <p className="muted" style={{ fontSize: '0.84rem' }}>
                  {de
                    ? 'Auktions-Gebote, 3-Herzen-Royale, Party-Mix & K.-o.-Turnierbäume.'
                    : 'Secret point auctions, 3-heart Royale, Party Mix & Knockout Brackets.'}
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-accent btn-sm btn-sweep"
                  onClick={() => {
                    sfx.launch();
                    onLaunchGame({
                      mode: 'mix',
                      packId: 'mixed',
                      solo: true,
                      arcadeRounds: 5,
                      arcadeBots: 3,
                    });
                  }}
                >
                  <BrandIcon name="play" size={14} />
                  <span>{de ? 'Start' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    sfx.click();
                    onOpenGuidedWorld('arcade');
                  }}
                >
                  <span>{de ? 'Modi →' : 'Setup →'}</span>
                </button>
              </div>
            </div>
          </article>

          {/* 3. Interactive Arena */}
          <article
            className="journey-choice-card"
            style={{ '--crest': '#26890c', cursor: 'default' } as React.CSSProperties}
          >
            <div className="journey-crest-top" style={{ padding: '10px 14px' }}>
              <span className="journey-crest-badge">
                <BrandIcon name="target" size={12} />
                <span>{de ? 'VISUELL' : 'PUZZLES'}</span>
              </span>
              <span className="muted" style={{ fontSize: '0.73rem', fontWeight: 800 }}>
                {de ? '11 Formate' : '11 Formats'}
              </span>
            </div>
            <div className="journey-card-body" style={{ padding: 15 }}>
              <div className="journey-art-stage" style={{ height: 136 }}>
                <ThemedArt kind="interactive" palette={palette} paletteKey={paletteKey} alt="Interactive Arena" />
              </div>
              <div style={{ flex: 1, display: 'grid', gap: 4 }}>
                <h3 style={{ fontSize: '1.18rem' }}>{de ? 'Interaktive Arena' : 'Interactive Arena'}</h3>
                <p className="muted" style={{ fontSize: '0.84rem' }}>
                  {de
                    ? 'Weltkarten-Pins, Schätzregler, F1-Strecken und Routen-Puzzles.'
                    : 'World map pins, estimates, F1 circuits, transit routes & diagrams.'}
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-accent btn-sm btn-sweep"
                  onClick={() => {
                    sfx.launch();
                    onLaunchGame({
                      mode: 'interactive',
                      packId: 'mixed',
                      solo: true,
                      interactivePack: 'mixed',
                      interactiveKind: 'mixed',
                      interactiveCount: 10,
                      interactiveBots: 2,
                    });
                  }}
                >
                  <BrandIcon name="play" size={14} />
                  <span>{de ? 'Start' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    sfx.click();
                    onOpenGuidedWorld('interactive');
                  }}
                >
                  <span>{de ? 'Rätsel →' : 'Setup →'}</span>
                </button>
              </div>
            </div>
          </article>

          {/* 4. Daily & Classic Trivia */}
          <article
            className="journey-choice-card"
            style={{ '--crest': '#1368ce', cursor: 'default' } as React.CSSProperties}
          >
            <div className="journey-crest-top" style={{ padding: '10px 14px' }}>
              <span className="journey-crest-badge">
                <BrandIcon name="trophy" size={12} />
                <span>{de ? 'TAGES-10' : 'DAILY 10'}</span>
              </span>
              <span className="muted" style={{ fontSize: '0.73rem', fontWeight: 800 }}>
                {de ? `${profile.dailyStreak}T Serie` : `${profile.dailyStreak}d Streak`}
              </span>
            </div>
            <div className="journey-card-body" style={{ padding: 15 }}>
              <div className="journey-art-stage" style={{ height: 136 }}>
                <ThemedArt kind="trophy" palette={palette} paletteKey={paletteKey} alt="Daily quiz" />
              </div>
              <div style={{ flex: 1, display: 'grid', gap: 4 }}>
                <h3 style={{ fontSize: '1.18rem' }}>{de ? 'Tagesquiz & Klassisch' : 'Daily & Classic'}</h3>
                <p className="muted" style={{ fontSize: '0.84rem' }}>
                  {de
                    ? 'Die 10 heutigen Weltfragen oder klassisches Quiz mit 50/50-Jokern.'
                    : 'Today’s 10 global questions or Classic trivia with 50/50 & wagers.'}
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-accent btn-sm btn-sweep"
                  onClick={() => {
                    sfx.launch();
                    onLaunchGame({
                      mode: 'daily',
                      packId: 'mixed',
                      solo: true,
                    });
                  }}
                >
                  <BrandIcon name="play" size={14} />
                  <span>{de ? 'Heute' : 'Daily 10'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    sfx.click();
                    onOpenGuidedWorld('classic');
                  }}
                >
                  <span>{de ? 'Mehr →' : 'Setup →'}</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* ── Create Room Modal (Party Showdown Vote vs Direct Classic Host) ── */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCreateOpen(false)}
          >
            <motion.div
              className="modal-card"
              role="dialog"
              aria-label={de ? 'Raum erstellen' : 'Create room'}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="section-head">
                <div>
                  <div className="kicker">{de ? 'NEUER RAUM' : 'HOST WITH FRIENDS'}</div>
                  <h2 style={{ fontSize: '1.5rem' }}>{de ? 'Raum erstellen' : 'Create a Game Room'}</h2>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setCreateOpen(false)}
                >
                  {de ? 'Schließen' : 'Close'}
                </button>
              </div>

              <div className="grid-2">
                <button
                  type="button"
                  className={`vote-card ${createMode === 'party' ? 'selected' : ''}`}
                  onClick={() => setCreateMode('party')}
                >
                  <div className="kicker">
                    <BrandIcon name="users" size={14} />
                    <span>{de ? 'EMPFOHLEN' : 'RECOMMENDED'}</span>
                  </div>
                  <h3 style={{ fontSize: '1.14rem' }}>
                    {de ? 'Party-Showdown-Abstimmung' : 'Party Showdown Vote'}
                  </h3>
                  <p className="muted" style={{ fontSize: '0.84rem' }}>
                    {de
                      ? 'Teile einen PIN, lass alle über 4 Spielkarten & Karten abstimmen (mit Tie-Breaker-Roulette!).'
                      : 'Share one PIN, chat with reactions, and vote on 4 illustrated game cards & Conquest maps!'}
                  </p>
                </button>

                <button
                  type="button"
                  className={`vote-card ${createMode === 'classic' ? 'selected' : ''}`}
                  onClick={() => setCreateMode('classic')}
                >
                  <div className="kicker">
                    <BrandIcon name="controller" size={14} />
                    <span>{de ? 'DIREKT' : 'DIRECT HOST'}</span>
                  </div>
                  <h3 style={{ fontSize: '1.14rem' }}>
                    {de ? 'Klassischen Raum öffnen' : 'Host Classic Directly'}
                  </h3>
                  <p className="muted" style={{ fontSize: '0.84rem' }}>
                    {de
                      ? 'Öffne sofort eine klassische Quiz-Lobby mit Timer-, Passwort- und Freigabeoptionen.'
                      : 'Open a Classic trivia lobby immediately with timer, password, and host approval controls.'}
                  </p>
                </button>
              </div>

              <div className="card" style={{ background: 'var(--soft)', padding: 14, display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 750, fontSize: '0.88rem' }}>
                    {de ? 'Raumsichtbarkeit' : 'Room visibility'}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {(['private', 'public'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        className={`btn btn-sm ${visibility === v ? 'btn-accent' : 'btn-secondary'}`}
                        onClick={() => setVisibility(v)}
                      >
                        {v === 'private' ? (de ? 'Privat (PIN)' : 'Private (PIN)') : de ? 'Öffentlich' : 'Public'}
                      </button>
                    ))}
                  </div>
                </div>

                {createMode === 'classic' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <label style={{ fontSize: '0.83rem', fontWeight: 750, display: 'grid', gap: 5 }}>
                        <span>{de ? 'Fragen-Timer' : 'Question timer'}</span>
                        <select
                          className="field"
                          style={{ background: 'var(--white)' }}
                          value={classicTimer}
                          onChange={(e) => setClassicTimer(Number(e.target.value))}
                        >
                          {[10, 15, 20, 30, 45].map((s) => (
                            <option key={s} value={s}>
                              {s}s
                            </option>
                          ))}
                        </select>
                      </label>
                      <label style={{ fontSize: '0.83rem', fontWeight: 750, display: 'grid', gap: 5 }}>
                        <span>{de ? 'Passwort (optional)' : 'Password (optional)'}</span>
                        <input
                          className="field"
                          style={{ background: 'var(--white)' }}
                          value={classicPassword}
                          maxLength={32}
                          placeholder={de ? 'Kein Passwort' : 'None'}
                          onChange={(e) => setClassicPassword(e.target.value)}
                        />
                      </label>
                    </div>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', fontWeight: 750, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={classicApproval}
                        onChange={(e) => setClassicApproval(e.target.checked)}
                      />
                      <span>{de ? 'Beitrittsanfragen durch Host bestätigen' : 'Require host approval before guests enter'}</span>
                    </label>
                  </>
                )}
              </div>

              <button
                type="button"
                className="btn btn-accent btn-lg btn-sweep"
                onClick={async () => {
                  sfx.launch();
                  setCreateOpen(false);
                  if (createMode === 'party') {
                    await onCreateParty(visibility);
                  } else {
                    onLaunchGame({
                      mode: 'classic',
                      packId: 'mixed',
                      solo: false,
                      classicVisibility: visibility,
                      classicDuration: classicTimer,
                      roomPassword: classicPassword || undefined,
                      classicApproval,
                      classicPowers: true,
                    });
                  }
                }}
              >
                <BrandIcon name="play" size={17} />
                <span>
                  {createMode === 'party'
                    ? de
                      ? 'Party-Lobby starten'
                      : 'Launch Party Voting Lobby'
                    : de
                      ? 'Klassische Lobby öffnen'
                      : 'Open Classic Lobby'}
                </span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Public Rooms Directory Modal ── */}
      <AnimatePresence>
        {publicRoomsOpen && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPublicRoomsOpen(false)}
          >
            <motion.div
              className="modal-card"
              role="dialog"
              aria-label="Public rooms"
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="section-head">
                <div>
                  <div className="kicker">{de ? 'VERZEICHNIS' : 'LIVE DIRECTORY'}</div>
                  <h2 style={{ fontSize: '1.45rem' }}>{de ? 'Öffentliche Räume' : 'Open Public Rooms'}</h2>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPublicRoomsOpen(false)}
                >
                  {de ? 'Schließen' : 'Close'}
                </button>
              </div>

              {loadingPublic ? (
                <p className="muted">{de ? 'Suche offene Lobbys…' : 'Scanning open lobbies…'}</p>
              ) : publicRooms.length === 0 ? (
                <div className="card" style={{ background: 'var(--soft)', textAlign: 'center', display: 'grid', gap: 10 }}>
                  <p className="muted">
                    {de
                      ? 'Gerade sind keine öffentlichen Lobbys offen — erstelle selbst eine!'
                      : 'No public lobbies waiting right now — create one or start the Guided Finder!'}
                  </p>
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    style={{ justifySelf: 'center' }}
                    onClick={async () => {
                      setPublicRoomsOpen(false);
                      await onCreateParty('public');
                    }}
                  >
                    <BrandIcon name="plus" size={15} />
                    <span>{de ? 'Öffentliche Party öffnen' : 'Start Public Party'}</span>
                  </button>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 8 }}>
                  {publicRooms.map((r) => (
                    <div
                      key={`${r.kind}-${r.code}`}
                      className="card"
                      style={{
                        padding: '12px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 800 }}>
                          {r.kind.toUpperCase()} · {r.code}
                        </div>
                        <div className="muted" style={{ fontSize: '0.82rem' }}>
                          {r.players} {de ? 'Spieler' : 'players'} {r.pack ? `· ${r.pack}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-accent btn-sm"
                        onClick={async () => {
                          setPublicRoomsOpen(false);
                          await onJoinPin(r.code, {});
                        }}
                      >
                        {de ? 'Beitreten' : 'Join'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
