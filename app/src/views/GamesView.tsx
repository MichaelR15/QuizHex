import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type {
  ActiveGameLaunch,
  ArcadeSubMode,
  InteractiveFormatId,
  InteractivePackId,
  OfficialPackMeta,
  PlayerProfile,
} from '../types';
import { ThemedArt, type ArtKind, type V62PaletteSpec } from '../lib/artRecolor';
import { HexMapPreviewSvg, axialToPixel, computeHexViewBox, hexPolygonPoints } from '../lib/twemoji';
import {
  ARCADE_MODES,
  CONQUEST_CAMPAIGNS,
  CONQUEST_MAPS,
  INTERACTIVE_FORMATS,
} from '../data/catalog';
import { arcadeApi } from '../lib/apiClient';
import { BrandIcon, type BrandIconName } from '../components/BrandIcon';
import { sfx } from '../lib/sfx';

export type GuidedWorldId = 'conquest' | 'arcade' | 'interactive' | 'classic';
export type TablePlayersMode = 'bots' | 'friends' | 'solo';

interface GamesViewProps {
  profile: PlayerProfile;
  palette: V62PaletteSpec;
  paletteKey: string;
  packs: OfficialPackMeta[];
  initialWorld?: GuidedWorldId | null;
  onClearInitialWorld?: () => void;
  onStartPartyFlow: () => void;
  onLaunchGame: (cfg: Omit<ActiveGameLaunch, 'instanceId'>) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

function defaultCustomRing(): [number, number][] {
  const out: [number, number][] = [];
  for (let r = -2; r <= 2; r++) {
    for (let q = -2; q <= 2; q++) {
      if (Math.abs(q + r) <= 2) out.push([q, r]);
    }
  }
  return out;
}

const FEATURED_MAP_IDS = ['kingdom', 'europe', 'world', 'uk', 'japan', 'usa'];
const QUICK_PACK_IDS = ['mixed', 'general', 'world-flags', 'world', 'f1', 'video-games'];

export const GamesView: React.FC<GamesViewProps> = ({
  profile,
  palette,
  paletteKey,
  packs,
  initialWorld,
  onClearInitialWorld,
  onStartPartyFlow,
  onLaunchGame,
  onToast,
}) => {
  const de = profile.lang === 'de';

  // ── 3-Step Guided Journey State ──────────────────────────────────────
  const [step, setStep] = useState<1 | 2 | 3>(initialWorld ? 3 : 1);
  const [tableMode, setTableMode] = useState<TablePlayersMode>('bots');
  const [world, setWorld] = useState<GuidedWorldId>(initialWorld || 'conquest');
  const [worldPicked, setWorldPicked] = useState<boolean>(!!initialWorld);
  const [selectedPack, setSelectedPack] = useState<string>('mixed');
  const [showAllPacksModal, setShowAllPacksModal] = useState(false);
  const [packSearch, setPackSearch] = useState('');

  useEffect(() => {
    if (initialWorld) {
      setWorld(initialWorld);
      setWorldPicked(true);
      setStep(3);
      onClearInitialWorld?.();
    }
  }, [initialWorld]);

  // ── World 1: Conquest Setup State ────────────────────────────────────
  const [conquestPath, setConquestPath] = useState<'featured' | 'campaigns' | 'all-maps' | 'editor'>('featured');
  const [mapRegion, setMapRegion] = useState<'europe' | 'world' | 'fictional'>('europe');
  const [mapId, setMapId] = useState<string>('kingdom');
  const [campaignId, setCampaignId] = useState<string>('frontier');
  const [conquestStyle, setConquestStyle] = useState<'classic' | 'capital' | 'blitz' | 'domination' | 'survival'>('classic');
  const [conquestScale, setConquestScale] = useState<2 | 3 | 4 | 5>(3);
  const [conquestBots, setConquestBots] = useState<number>(2);
  const [conquestSkill, setConquestSkill] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [customTiles, setCustomTiles] = useState<[number, number][]>(() => defaultCustomRing());

  // ── World 2: Arcade Setup State ──────────────────────────────────────
  const [arcadeVibe, setArcadeVibe] = useState<'chaos' | 'stakes' | 'combat' | 'speed'>('chaos');
  const [arcadeMode, setArcadeMode] = useState<ArcadeSubMode>('mix');
  const [arcadeRounds, setArcadeRounds] = useState<5 | 8 | 10>(5);
  const [tournamentSize, setTournamentSize] = useState<4 | 8>(4);
  const [ghostVariant, setGhostVariant] = useState<'record' | 'fixed' | 'fresh'>('record');

  // ── World 3: Interactive Arena Setup State ───────────────────────────
  const [arenaPlaylist, setArenaPlaylist] = useState<'surprise' | 'geo' | 'f1' | 'brain' | 'custom'>('surprise');
  const [arenaCustomFormat, setArenaCustomFormat] = useState<InteractiveFormatId>('pin');
  const [arenaCount, setArenaCount] = useState<5 | 10 | 15>(10);

  // ── World 4: Classic & Daily Setup State ─────────────────────────────
  const [classicVariant, setClassicVariant] = useState<'daily' | 'powerups' | 'blitz' | 'practice'>('powerups');

  // Switch default arcadeMode cleanly when vibe tab changes
  const selectArcadeVibe = (v: 'chaos' | 'stakes' | 'combat' | 'speed') => {
    sfx.click();
    setArcadeVibe(v);
    if (v === 'chaos') setArcadeMode('mix');
    else if (v === 'stakes') setArcadeMode('auction');
    else if (v === 'combat') setArcadeMode('royale');
    else setArcadeMode('ghost');
  };

  // Custom Hex World Painter geometry
  const editorGrid = useMemo(() => {
    const cells: { q: number; r: number }[] = [];
    for (let r = -4; r <= 4; r++) {
      for (let q = -4; q <= 4; q++) {
        if (Math.abs(q + r) <= 4) cells.push({ q, r });
      }
    }
    return cells;
  }, []);
  const editorViewBox = useMemo(() => computeHexViewBox(editorGrid, 11, 15), [editorGrid]);

  const toggleEditorHex = (q: number, r: number) => {
    sfx.click();
    setCustomTiles((prev) => {
      const exists = prev.some(([pq, pr]) => pq === q && pr === r);
      if (exists) {
        if (prev.length <= 12) {
          onToast(de ? 'Mindestens 12 verbundene Felder nötig' : 'Need at least 12 connected hexes', 'info');
          return prev;
        }
        return prev.filter(([pq, pr]) => !(pq === q && pr === r));
      }
      if (prev.length >= 150) return prev;
      return [...prev, [q, r]];
    });
  };

  const quickPacks = useMemo(() => {
    const list = QUICK_PACK_IDS.map((id) => packs.find((p) => p.id === id)).filter(Boolean) as OfficialPackMeta[];
    const current = packs.find((p) => p.id === selectedPack);
    if (current && !list.some((p) => p.id === current.id)) {
      return [current, ...list.slice(0, 5)];
    }
    return list;
  }, [packs, selectedPack]);

  const currentPackMeta = packs.find((p) => p.id === selectedPack) || packs[0];

  // Labels for Stepper & Ticket
  const tableModeLabel =
    tableMode === 'friends'
      ? de
        ? 'Mit Freunden (Raum-PIN)'
        : 'With Friends (Host PIN)'
      : tableMode === 'solo'
        ? de
          ? 'Solo-Run'
          : 'Solo Brain Run'
        : de
          ? 'Gegen KI-Rivalen'
          : 'Vs AI Rivals';

  const worldMeta: Record<
    GuidedWorldId,
    { title: string; deTitle: string; crest: string; badge: string; art: ArtKind; icon: BrandIconName; desc: string; deDesc: string }
  > = {
    conquest: {
      title: 'Hex Conquest',
      deTitle: 'Hex-Eroberung',
      crest: '#ba5941',
      badge: de ? 'STRATEGIE & GEBIETE' : 'TERRITORY STRATEGY',
      art: 'conquest',
      icon: 'conquest',
      desc: 'Answer trivia to claim adjacent territories across 22 geographic & kingdom hex maps, deploy Scout & Airlift powers, or conquer 4 solo campaigns.',
      deDesc: 'Erobere Nachbarfelder auf 22 Länder- und Königreichskarten, nutze Späher & Luftbrücke oder meistere 4 Kampagnen.',
    },
    arcade: {
      title: 'Party Arcade',
      deTitle: 'Party-Arcade',
      crest: '#d89e00',
      badge: de ? '8 GAME-SHOW-MODI' : '8 GAME-SHOW RULESETS',
      art: 'shop',
      icon: 'bolt',
      desc: 'High-stakes game-show twists: slide secret wagers in Hex Auction, survive on 3 Hearts in Royale, clash in 100-HP Duels, or advance up a Knockout Bracket.',
      deDesc: 'Geheime Gebote in der Hex-Auktion, 3 Herzen in Royale, 100-LP-Duelle, Party-Mix-Regelwechsel & Turnierbäume.',
    },
    interactive: {
      title: 'Interactive Arena',
      deTitle: 'Interaktive Arena',
      crest: '#26890c',
      badge: de ? '11 VISUELLE RÄTSEL' : 'HANDS-ON VISUAL PUZZLES',
      art: 'interactive',
      icon: 'target',
      desc: 'No standard multiple-choice walls! Drop pins on the world map, trace Formula 1 circuits, connect transit station graphs, and dial precision sliders.',
      deDesc: 'Weltkarten-Pins setzen, Formel-1-Strecken erkennen, Liniennetze verbinden und Schätzregler einstellen.',
    },
    classic: {
      title: 'Classic & Daily Trivia',
      deTitle: 'Klassisch & Tagesquiz',
      crest: '#1368ce',
      badge: de ? 'QUIZ-KLASSIKER' : 'PURE TRIVIA & DAILY 10',
      art: 'classic',
      icon: 'trophy',
      desc: 'Play today’s global 10-question Daily Challenge, host Kahoot-style speed trivia with 50/50 & Wager rounds, or run a 10-second Blitz sprint.',
      deDesc: 'Das offizielle 10-Fragen-Tagesquiz, klassische Runden mit 50/50-Jokern & Wetten oder 10-Sekunden-Blitz.',
    },
  };

  // Launch handler from Step 3 Table Ticket
  const handleLaunchFromTicket = async () => {
    const hostLobby = tableMode === 'friends';

    if (world === 'conquest') {
      sfx.launch();
      if (conquestPath === 'campaigns') {
        const camp = CONQUEST_CAMPAIGNS.find((c) => c.id === campaignId) || CONQUEST_CAMPAIGNS[0];
        onLaunchGame({
          mode: 'conquest',
          packId: selectedPack,
          mapId: camp.map,
          solo: true,
          conquestCampaign: camp.id,
          conquestWorldRules: true,
          conquestPowers: true,
        });
        return;
      }
      if (conquestPath === 'editor') {
        onLaunchGame({
          mode: 'conquest',
          packId: selectedPack,
          mapId: 'custom',
          solo: !hostLobby,
          conquestBots,
          conquestBotSkill: conquestSkill,
          conquestCustomTiles: customTiles,
          conquestWorldRules: true,
          conquestPowers: true,
        });
        return;
      }
      onLaunchGame({
        mode: 'conquest',
        packId: selectedPack,
        mapId,
        solo: !hostLobby,
        conquestScale,
        conquestMode: conquestStyle,
        conquestTempo: conquestStyle === 'blitz' ? 'rush' : 'round',
        conquestBots,
        conquestBotSkill: conquestSkill,
        conquestWorldRules: true,
        conquestPowers: true,
      });
      return;
    }

    if (world === 'arcade') {
      if (arcadeMode === 'ghost' && ghostVariant !== 'record') {
        try {
          const info = await arcadeApi.call({ action: 'ghostInfo', pack: selectedPack });
          if (!info.available) {
            onToast(
              de
                ? 'Noch kein Geist für dieses Paket aufgenommen — starte zuerst „Geist aufnehmen“!'
                : 'No ghost recorded for this topic yet — switch to "Record Benchmark" first!',
              'info'
            );
            return;
          }
        } catch (e: any) {
          onToast(e.message || 'Could not check ghost record', 'error');
          return;
        }
      }
      sfx.launch();
      onLaunchGame({
        mode: arcadeMode,
        packId: selectedPack,
        solo: arcadeMode === 'ghost' ? true : !hostLobby,
        arcadeRounds,
        arcadeSize: arcadeMode === 'tournament' ? tournamentSize : arcadeMode === 'duel' ? 2 : 4,
        arcadeBots: arcadeMode === 'tournament' ? tournamentSize - 1 : arcadeMode === 'duel' ? 1 : 3,
        arcadeGhostRace: arcadeMode === 'ghost' ? ghostVariant !== 'record' : false,
        arcadeGhostFreshSeed: arcadeMode === 'ghost' && ghostVariant === 'fresh',
      });
      return;
    }

    if (world === 'interactive') {
      sfx.launch();
      let iPack: InteractivePackId = 'mixed';
      let iKind: InteractiveFormatId = 'mixed';
      if (arenaPlaylist === 'geo') {
        iPack = 'geography';
        iKind = 'mixed';
      } else if (arenaPlaylist === 'f1') {
        iPack = 'f1';
        iKind = 'mixed';
      } else if (arenaPlaylist === 'brain') {
        iPack = 'mixed';
        iKind = 'closest';
      } else if (arenaPlaylist === 'custom') {
        iKind = arenaCustomFormat;
        iPack = ['pin', 'location'].includes(iKind)
          ? 'geography'
          : ['circuit', 'image'].includes(iKind)
            ? 'f1'
            : iKind === 'route'
              ? 'transport'
              : iKind === 'diagram' || iKind === 'higher'
                ? 'science'
                : 'mixed';
      }
      onLaunchGame({
        mode: 'interactive',
        packId: 'mixed',
        solo: !hostLobby,
        interactivePack: iPack,
        interactiveKind: iKind,
        interactiveCount: iKind === 'diagram' && arenaCount > 10 ? 10 : arenaCount,
        interactiveBots: !hostLobby && tableMode === 'bots' ? 2 : 0,
      });
      return;
    }

    // World 4: Classic & Daily
    sfx.launch();
    if (classicVariant === 'daily') {
      onLaunchGame({ mode: 'daily', packId: 'mixed', solo: true });
    } else if (classicVariant === 'blitz') {
      onLaunchGame({
        mode: 'practice',
        packId: selectedPack,
        practiceCount: 10,
        practiceBlitz: true,
      });
    } else if (classicVariant === 'practice') {
      onLaunchGame({
        mode: 'practice',
        packId: selectedPack,
        practiceCount: 10,
        practiceBlitz: false,
      });
    } else {
      onLaunchGame({
        mode: 'classic',
        packId: selectedPack,
        solo: !hostLobby,
        classicDuration: profile.defaultTimer || 20,
        classicPowers: true,
        classicWager: true,
      });
    }
  };

  // Ticket summary string
  const ticketDetail = useMemo(() => {
    if (world === 'conquest') {
      if (conquestPath === 'campaigns') {
        const c = CONQUEST_CAMPAIGNS.find((x) => x.id === campaignId);
        return `${c ? (de ? c.deName : c.name) : campaignId} · ${de ? currentPackMeta?.deTitle : currentPackMeta?.title}`;
      }
      if (conquestPath === 'editor') {
        return `${customTiles.length} Custom Hexes · ${de ? currentPackMeta?.deTitle : currentPackMeta?.title}`;
      }
      const m = CONQUEST_MAPS.find((x) => x.id === mapId);
      return `${m ? (de ? m.deName : m.name) : mapId} · ${conquestStyle.toUpperCase()} · ${de ? currentPackMeta?.deTitle : currentPackMeta?.title}`;
    }
    if (world === 'arcade') {
      const m = ARCADE_MODES.find((x) => x.id === arcadeMode);
      const lenStr =
        arcadeMode === 'tournament'
          ? `${tournamentSize}-${de ? 'Spieler-Baum' : 'Player Bracket'}`
          : arcadeMode === 'ghost'
            ? ghostVariant === 'record'
              ? de
                ? '10 Fragen · Geist aufnehmen'
                : '10 Qs · Record Benchmark'
              : ghostVariant === 'fresh'
                ? de
                  ? 'Neue Fragen gg. Geister-Tempo'
                  : 'Fresh Qs vs. Ghost Pace'
                : de
                  ? 'Fester 10-Fragen-Seed'
                  : 'Fixed 10-Q Speedrun Seed'
            : `${arcadeRounds} ${de ? 'Runden' : 'Rounds'}`;
      return `${m ? (de ? m.deTitle : m.title) : arcadeMode} · ${lenStr} · ${
        de ? currentPackMeta?.deTitle : currentPackMeta?.title
      }`;
    }
    if (world === 'interactive') {
      return `${arenaPlaylist.toUpperCase()} · ${arenaCount} ${de ? 'Rätsel' : 'Puzzles'}`;
    }
    if (classicVariant === 'daily') return de ? '10 Fragen · Offizielles Tagesquiz' : '10 Questions · Global Daily Challenge';
    return `${classicVariant.toUpperCase()} · ${de ? currentPackMeta?.deTitle : currentPackMeta?.title}`;
  }, [
    world,
    conquestPath,
    campaignId,
    customTiles.length,
    mapId,
    conquestStyle,
    arcadeMode,
    tournamentSize,
    arcadeRounds,
    ghostVariant,
    arenaPlaylist,
    arenaCount,
    classicVariant,
    currentPackMeta,
    de,
  ]);

  const effectiveTicketCrowd =
    (world === 'arcade' && arcadeMode === 'ghost') ||
    (world === 'classic' && classicVariant !== 'powerups')
      ? de
        ? 'Solo-Run'
        : 'Solo Run'
      : tableModeLabel;

  //Reusable Topic Picker Block for Step 3
  const renderTopicBlock = (stepNum: number) => (
    <div className="guided-step-block">
      <div className="section-head">
        <div className="guided-step-header">
          <span className="guided-step-circle">{stepNum}</span>
          <div>
            <strong style={{ fontSize: '1.02rem' }}>
              {de ? 'Welches Thema soll gefragt werden?' : 'Choose your quiz topic'}
            </strong>
          </div>
        </div>
        <button
          type="button"
          className="v62-chip"
          onClick={() => {
            sfx.click();
            setShowAllPacksModal(true);
          }}
        >
          <BrandIcon name="search" size={14} />
          <span>{de ? `Alle ${packs.length} Themen…` : `Browse all ${packs.length} packs…`}</span>
        </button>
      </div>

      <div className="option-tile-grid">
        {quickPacks.map((pk) => (
          <button
            key={pk.id}
            type="button"
            className={`option-tile ${selectedPack === pk.id ? 'selected' : ''}`}
            onClick={() => {
              sfx.click();
              setSelectedPack(pk.id);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="kicker" style={{ fontSize: '0.68rem' }}>
                {pk.code}
              </span>
              {selectedPack === pk.id && <BrandIcon name="check" size={14} />}
            </div>
            <strong style={{ fontSize: '0.92rem' }}>{de ? pk.deTitle : pk.title}</strong>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* ── GUIDED JOURNEY HEADER & 3-STEP PROGRESS BAR ── */}
      <section className="journey-banner" aria-label={de ? 'Spielabend-Einrichtung' : 'Game Night Setup Journey'}>
        <div className="section-head">
          <div style={{ display: 'grid', gap: 4 }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.12em', color: 'var(--spark)', textTransform: 'uppercase' }}>
              {de ? 'GEFÜHRTER SPIELABEND · SCHRITT ' : 'GAME NIGHT DIRECTOR · STEP '} {step} / 3
            </div>
            <h1 style={{ fontSize: 'clamp(1.65rem, 2.6vw, 2.2rem)', color: '#fff' }}>
              {step === 1
                ? de
                  ? 'Wie möchtest du heute spielen?'
                  : 'Who is sitting at the table tonight?'
                : step === 2
                  ? de
                    ? 'Welche Spielwelt wollt ihr betreten?'
                    : 'Choose your game world'
                  : de
                    ? `${worldMeta[world].deTitle} — Tisch einrichten`
                    : `${worldMeta[world].title} — Set the table & play`}
            </h1>
          </div>

          {step > 1 && (
            <button
              type="button"
              className="btn btn-stage-ghost btn-sm"
              onClick={() => {
                sfx.click();
                setStep((s) => (s === 3 ? 2 : 1));
              }}
            >
              <span>{de ? '← Schritt zurück' : '← Previous Step'}</span>
            </button>
          )}
        </div>

        <div className="journey-stepper" role="navigation" aria-label={de ? 'Einrichtungsschritte' : 'Setup steps'}>
          <button
            type="button"
            className={`journey-step-pill ${step === 1 ? 'active' : 'done'}`}
            onClick={() => {
              sfx.click();
              setStep(1);
            }}
          >
            <span className="journey-step-num">{step > 1 ? '✓' : '1'}</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', opacity: 0.78 }}>
                {de ? 'Schritt 1 · Runde' : 'Step 1 · Players'}
              </div>
              <strong style={{ fontSize: '0.92rem' }}>
                {step === 1 ? (de ? 'Spielrunde wählen' : 'Pick Your Crowd') : tableModeLabel}
              </strong>
            </div>
          </button>

          <button
            type="button"
            className={`journey-step-pill ${step === 2 ? 'active' : step > 2 ? 'done' : ''}`}
            onClick={() => {
              sfx.click();
              setStep(2);
            }}
          >
            <span className="journey-step-num">{step > 2 ? '✓' : '2'}</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', opacity: 0.78 }}>
                {de ? 'Schritt 2 · Welt' : 'Step 2 · Experience'}
              </div>
              <strong style={{ fontSize: '0.92rem' }}>
                {!worldPicked && step <= 2
                  ? de
                    ? '4 Spielwelten'
                    : 'Choose Game World'
                  : de
                    ? worldMeta[world].deTitle
                    : worldMeta[world].title}
              </strong>
            </div>
          </button>

          <button
            type="button"
            className={`journey-step-pill ${step === 3 ? 'active' : ''}`}
            onClick={() => {
              sfx.click();
              setStep(3);
            }}
          >
            <span className="journey-step-num">3</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', opacity: 0.78 }}>
                {de ? 'Schritt 3 · Start' : 'Step 3 · Tabletop Setup'}
              </div>
              <strong style={{ fontSize: '0.92rem' }}>
                {de ? 'Anpassen & Starten' : 'Briefing & Launch'}
              </strong>
            </div>
          </button>
        </div>
      </section>

      <AnimatePresence mode="wait">
        {/* ====================================================================
            STEP 1: WHO IS AT THE TABLE TONIGHT? (3 Guided Path Spotlights)
            ==================================================================== */}
        {step === 1 && (
          <motion.section
            key="step-1"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid-3"
          >
            {/* Path 1: Battle AI Rivals */}
            <div
              role="button"
              tabIndex={0}
              className="journey-choice-card"
              style={{ '--crest': '#ba5941' } as React.CSSProperties}
              onClick={() => {
                sfx.click();
                setTableMode('bots');
                setStep(2);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  sfx.click();
                  setTableMode('bots');
                  setStep(2);
                }
              }}
            >
              <div className="journey-crest-top">
                <span className="journey-crest-badge">
                  <BrandIcon name="bot" size={13} />
                  <span>{de ? 'SOFORT SPIELBEREIT' : 'INSTANT ACTION'}</span>
                </span>
                <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 800 }}>
                  {de ? '1 Spieler + KI' : '1 Player + Smart AI'}
                </span>
              </div>
              <div className="journey-card-body">
                <div className="journey-art-stage">
                  <ThemedArt kind="conquest" palette={palette} paletteKey={paletteKey} alt="Battle AI Rivals" />
                </div>
                <h2 style={{ fontSize: '1.42rem' }}>
                  {de ? 'Gegen KI-Rivalen antreten' : 'Battle Smart AI Rivals'}
                </h2>
                <p className="muted" style={{ fontSize: '0.9rem', flex: 1 }}>
                  {de
                    ? 'Kein Warten auf Mitspieler: Erobere Länderkarten, biete in Auktionen oder kämpfe dich durch einen Turnierbaum gegen clevere Bots.'
                    : 'Zero waiting for a lobby. Conquer territory maps, bluff in point auctions, or climb an 8-player knockout bracket against lively bots.'}
                </p>
                <span className="btn btn-accent btn-sweep" style={{ marginTop: 4 }}>
                  <span>{de ? 'Weiter zur Spielwahl →' : 'Pick Your Game World →'}</span>
                </span>
              </div>
            </div>

            {/* Path 2: Play With Friends */}
            <div
              role="button"
              tabIndex={0}
              className="journey-choice-card"
              style={{ '--crest': '#1368ce' } as React.CSSProperties}
              onClick={() => {
                sfx.click();
                setTableMode('friends');
                setStep(2);
              }}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  sfx.click();
                  setTableMode('friends');
                  setStep(2);
                }
              }}
            >
              <div className="journey-crest-top">
                <span className="journey-crest-badge">
                  <BrandIcon name="users" size={13} />
                  <span>{de ? 'GRUPPE' : 'GROUP NIGHT'}</span>
                </span>
                <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 800 }}>
                  {de ? '2–20 Spieler · 1 PIN' : '2–20 Players · 1 PIN'}
                </span>
              </div>
              <div className="journey-card-body">
                <div className="journey-art-stage">
                  <ThemedArt kind="social" palette={palette} paletteKey={paletteKey} alt="Play with friends" />
                </div>
                <h2 style={{ fontSize: '1.42rem' }}>
                  {de ? 'Mit Freunden am Tisch' : 'Host Friends with a PIN'}
                </h2>
                <p className="muted" style={{ fontSize: '0.9rem', flex: 1 }}>
                  {de
                    ? 'Lass alle in der Showdown-Lobby über 4 Spielkarten abstimmen — oder wähle selbst ein Spiel aus und teile den Raumcode.'
                    : 'Let everyone vote on 4 illustrated Showdown cards in the Party Lobby, or pick the exact game yourself and share a room PIN.'}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm btn-sweep"
                    onClick={(e) => {
                      e.stopPropagation();
                      sfx.launch();
                      onStartPartyFlow();
                    }}
                  >
                    <BrandIcon name="users" size={14} />
                    <span>{de ? 'Party-Vote' : 'Group Vote'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-accent btn-sm btn-sweep"
                    onClick={(e) => {
                      e.stopPropagation();
                      sfx.click();
                      setTableMode('friends');
                      setStep(2);
                    }}
                  >
                    <span>{de ? 'Spiel wählen →' : 'Pick Game →'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Path 3: Solo Brain Run & Daily */}
            <div
              role="button"
              tabIndex={0}
              className="journey-choice-card"
              style={{ '--crest': '#d89e00' } as React.CSSProperties}
              onClick={() => {
                sfx.click();
                setTableMode('solo');
                setWorld('classic');
                setWorldPicked(true);
                setClassicVariant('daily');
                setStep(3);
              }}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  sfx.click();
                  setTableMode('solo');
                  setWorld('classic');
                  setWorldPicked(true);
                  setClassicVariant('daily');
                  setStep(3);
                }
              }}
            >
              <div className="journey-crest-top">
                <span className="journey-crest-badge">
                  <BrandIcon name="trophy" size={13} />
                  <span>{de ? 'SOLO & TAGESQUIZ' : 'DAILY & SOLO MASTERY'}</span>
                </span>
                <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 800 }}>
                  {de ? '2–5 Min. Runden' : '2–5 Min Runs'}
                </span>
              </div>
              <div className="journey-card-body">
                <div className="journey-art-stage">
                  <ThemedArt kind="trophy" palette={palette} paletteKey={paletteKey} alt="Daily & Solo" />
                </div>
                <h2 style={{ fontSize: '1.42rem' }}>
                  {de ? 'Tagesquiz & Solo-Runs' : 'Daily Challenge & Solo Runs'}
                </h2>
                <p className="muted" style={{ fontSize: '0.9rem', flex: 1 }}>
                  {de
                    ? 'Spiele die 10 heutigen Weltfragen für deine Serie, löse Weltkarten- & F1-Rätsel oder fahre ein Geister-Zeitrennen.'
                    : 'Keep your streak alive on today’s 10 global Daily questions, explore visual map & F1 puzzles, or set a Ghost record.'}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm btn-sweep"
                    onClick={(e) => {
                      e.stopPropagation();
                      sfx.launch();
                      onLaunchGame({ mode: 'daily', packId: 'mixed', solo: true });
                    }}
                  >
                    <BrandIcon name="play" size={14} />
                    <span>{de ? 'Tagesquiz' : 'Play Daily 10'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      sfx.click();
                      setTableMode('solo');
                      setStep(2);
                    }}
                  >
                    <span>{de ? 'Solo-Welten →' : 'Solo Modes →'}</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.section>
        )}

        {/* ====================================================================
            STEP 2: CHOOSE YOUR GAME WORLD (4 Distinct Illustrated Worlds)
            ==================================================================== */}
        {step === 2 && (
          <motion.section
            key="step-2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid-2"
          >
            {(['conquest', 'arcade', 'interactive', 'classic'] as GuidedWorldId[]).map((wId) => {
              const w = worldMeta[wId];
              return (
                <button
                  key={wId}
                  type="button"
                  className={`journey-choice-card ${world === wId ? 'selected' : ''}`}
                  style={{ '--crest': w.crest } as React.CSSProperties}
                  onClick={() => {
                    sfx.click();
                    setWorld(wId);
                    setWorldPicked(true);
                    setStep(3);
                  }}
                >
                  <div className="journey-crest-top">
                    <span className="journey-crest-badge">
                      <BrandIcon name={w.icon} size={13} />
                      <span>{w.badge}</span>
                    </span>
                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--muted)' }}>
                      {tableModeLabel}
                    </span>
                  </div>

                  <div
                    className="journey-card-body"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '140px minmax(0, 1fr)',
                      gap: 18,
                      alignItems: 'center',
                    }}
                  >
                    <div className="journey-art-stage" style={{ height: 136 }}>
                      <ThemedArt kind={w.art} palette={palette} paletteKey={paletteKey} alt={w.title} />
                    </div>
                    <div style={{ display: 'grid', gap: 8 }}>
                      <h2 style={{ fontSize: '1.45rem' }}>{de ? w.deTitle : w.title}</h2>
                      <p className="muted" style={{ fontSize: '0.88rem' }}>
                        {de ? w.deDesc : w.desc}
                      </p>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontWeight: 800,
                          fontSize: '0.88rem',
                          color: w.crest,
                        }}
                      >
                        <span>{de ? 'Diese Welt einrichten →' : 'Configure & Preview →'}</span>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </motion.section>
        )}

        {/* ====================================================================
            STEP 3: FOCUSED VISUAL BRIEFING + PERFORATED TABLE TICKET
            ==================================================================== */}
        {step === 3 && (
          <motion.section
            key={`step-3-${world}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            style={{ display: 'grid', gap: 18 }}
          >
            {/* Quick World Switcher Tabs at Top of Step 3 */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(['conquest', 'arcade', 'interactive', 'classic'] as GuidedWorldId[]).map((wId) => (
                <button
                  key={wId}
                  type="button"
                  className={`v62-chip ${world === wId ? 'party-live' : ''}`}
                  onClick={() => {
                    sfx.click();
                    setWorld(wId);
                  }}
                >
                  <BrandIcon name={worldMeta[wId].icon} size={14} />
                  <span>{de ? worldMeta[wId].deTitle : worldMeta[wId].title}</span>
                </button>
              ))}
            </div>

            {/* ── WORLD A: HEX CONQUEST GUIDED BRIEFING ── */}
            {world === 'conquest' && (
              <div className="briefing-layout">
                {/* Left Live Battlefield Stage Preview */}
                <aside className="briefing-preview-card">
                  <div className="kicker">
                    <BrandIcon name="conquest" size={14} />
                    <span>{de ? 'LIVE-SCHLACHTFELD-VORSCHAU' : 'BATTLEFIELD PREVIEW'}</span>
                  </div>

                  {conquestPath === 'editor' ? (
                    <div style={{ borderRadius: 16, background: 'var(--white)', border: '1px solid var(--line)', padding: 10 }}>
                      <svg viewBox={editorViewBox} style={{ width: '100%', height: 235, display: 'block' }}>
                        {editorGrid.map(({ q, r }) => {
                          const active = customTiles.some(([pq, pr]) => pq === q && pr === r);
                          const [cx, cy] = axialToPixel(q, r, 11);
                          return (
                            <polygon
                              key={`${q},${r}`}
                              points={hexPolygonPoints(cx, cy, 10.1)}
                              fill={active ? 'var(--map-a)' : 'var(--soft)'}
                              stroke={active ? 'var(--white)' : 'var(--line)'}
                              strokeWidth={1.1}
                              style={{ cursor: 'pointer' }}
                              onClick={() => toggleEditorHex(q, r)}
                            />
                          );
                        })}
                      </svg>
                    </div>
                  ) : (
                    <div style={{ borderRadius: 16, background: 'var(--white)', border: '1px solid var(--line)', padding: 14 }}>
                      <HexMapPreviewSvg
                        mapId={
                          conquestPath === 'campaigns'
                            ? CONQUEST_CAMPAIGNS.find((c) => c.id === campaignId)?.map || 'kingdom'
                            : mapId
                        }
                        scale={String(conquestScale) as any}
                        height={215}
                      />
                    </div>
                  )}

                  <div>
                    <h2 style={{ fontSize: '1.38rem' }}>
                      {conquestPath === 'campaigns'
                        ? CONQUEST_CAMPAIGNS.find((c) => c.id === campaignId)?.[de ? 'deName' : 'name']
                        : conquestPath === 'editor'
                          ? `${customTiles.length} ${de ? 'Eigene Hex-Felder' : 'Painted Hex Tiles'}`
                          : CONQUEST_MAPS.find((m) => m.id === mapId)?.[de ? 'deName' : 'name']}
                    </h2>
                    <p className="muted" style={{ fontSize: '0.86rem', marginTop: 4 }}>
                      {conquestPath === 'editor'
                        ? de
                          ? 'Klicke direkt auf die Waben oben, um deine eigene Insel- oder Festungskarte zu zeichnen!'
                          : 'Click hex cells right on the preview board above to sculpt your own connected island or fortress!'
                        : de
                          ? 'Inklusive Hauptstädten, +3 Bonusfeldern sowie Späher- und Luftbrücken-Kräften.'
                          : 'Includes faction Capitals, +3 resource hexes, Scout 50/50 hints, and Airlift neutral drops.'}
                    </p>
                  </div>

                  {conquestPath === 'editor' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setCustomTiles(defaultCustomRing())}
                    >
                      {de ? 'Auf 19er-Ring zurücksetzen' : 'Reset to 19-Hex Ring'}
                    </button>
                  )}
                </aside>

                {/* Right Guided Numbered Steps */}
                <div style={{ display: 'grid', gap: 14 }}>
                  <div className="guided-step-block">
                    <div className="guided-step-header">
                      <span className="guided-step-circle">1</span>
                      <strong style={{ fontSize: '1.02rem' }}>
                        {de ? 'Wo wollt ihr kämpfen?' : 'Pick your battlefield'}
                      </strong>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(
                        [
                          ['featured', de ? 'Beliebte Karten' : 'Featured Maps'],
                          ['campaigns', de ? '4 Story-Missionen' : '4 Story Campaigns'],
                          ['all-maps', de ? 'Alle 22 Regionen' : 'Browse All 22 Maps'],
                          ['editor', de ? 'Karte selbst malen' : 'Paint Custom World'],
                        ] as const
                      ).map(([pId, lbl]) => (
                        <button
                          key={pId}
                          type="button"
                          className={`v62-chip ${conquestPath === pId ? 'party-live' : ''}`}
                          onClick={() => {
                            sfx.click();
                            setConquestPath(pId);
                          }}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>

                    {conquestPath === 'featured' && (
                      <div className="option-tile-grid">
                        {FEATURED_MAP_IDS.map((id) => {
                          const m = CONQUEST_MAPS.find((x) => x.id === id)!;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              className={`option-tile ${mapId === m.id ? 'selected' : ''}`}
                              onClick={() => {
                                sfx.click();
                                setMapId(m.id);
                              }}
                            >
                              <span className="kicker" style={{ fontSize: '0.66rem' }}>
                                {m.region}
                              </span>
                              <strong style={{ fontSize: '0.94rem' }}>{de ? m.deName : m.name}</strong>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {conquestPath === 'campaigns' && (
                      <div className="grid-2">
                        {CONQUEST_CAMPAIGNS.map((camp) => (
                          <button
                            key={camp.id}
                            type="button"
                            className={`option-tile ${campaignId === camp.id ? 'selected' : ''}`}
                            onClick={() => {
                              sfx.click();
                              setCampaignId(camp.id);
                            }}
                          >
                            <strong style={{ fontSize: '0.94rem' }}>{de ? camp.deName : camp.name}</strong>
                            <span className="muted" style={{ fontSize: '0.79rem' }}>
                              {de ? camp.deDesc : camp.desc}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {conquestPath === 'all-maps' && (
                      <div style={{ display: 'grid', gap: 10 }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {(
                            [
                              ['europe', de ? 'Europa (10)' : 'Europe (10)'],
                              ['world', de ? 'Weltweit (10)' : 'World (10)'],
                              ['fictional', de ? 'Königreiche (2)' : 'Kingdoms (2)'],
                            ] as const
                          ).map(([reg, lbl]) => (
                            <button
                              key={reg}
                              type="button"
                              className={`btn btn-sm ${mapRegion === reg ? 'btn-accent' : 'btn-secondary'}`}
                              onClick={() => setMapRegion(reg)}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                        <div className="option-tile-grid">
                          {CONQUEST_MAPS.filter((m) => m.region === mapRegion).map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              className={`option-tile ${mapId === m.id ? 'selected' : ''}`}
                              onClick={() => {
                                sfx.click();
                                setMapId(m.id);
                              }}
                            >
                              <strong style={{ fontSize: '0.9rem' }}>{de ? m.deName : m.name}</strong>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {conquestPath !== 'campaigns' && (
                    <div className="guided-step-block">
                      <div className="guided-step-header">
                        <span className="guided-step-circle">2</span>
                        <strong style={{ fontSize: '1.02rem' }}>
                          {de ? 'Wähle die Siegbedingung' : 'Choose your battle style'}
                        </strong>
                      </div>

                      <div className="grid-3">
                        {(
                          [
                            ['classic', de ? 'Gebietspunkte' : 'Territory Points', de ? '10 Runden um die meisten Felder & Boni.' : '10 shared rounds for top territory & +3 hubs.'],
                            ['capital', de ? 'Hauptstadt-Sturm' : 'Capital Siege', de ? 'Erobere die feindliche ★ Hauptstadt für Sofortsieg!' : 'Capture an enemy ★ Capital for an instant win!'],
                            ['blitz', de ? '5-Minuten-Rush' : '5-Min Real-Time Rush', de ? 'Alle antworten & erobern gleichzeitig ohne Pause!' : 'Everyone answers & claims simultaneously in real time!'],
                          ] as const
                        ).map(([stId, title, desc]) => (
                          <button
                            key={stId}
                            type="button"
                            className={`option-tile ${conquestStyle === stId ? 'selected' : ''}`}
                            onClick={() => {
                              sfx.click();
                              setConquestStyle(stId);
                            }}
                          >
                            <strong style={{ fontSize: '0.92rem' }}>{title}</strong>
                            <span className="muted" style={{ fontSize: '0.77rem' }}>
                              {desc}
                            </span>
                          </button>
                        ))}
                      </div>

                      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', paddingTop: 2 }}>
                        {conquestPath !== 'editor' && (
                          <>
                            <span className="muted" style={{ fontSize: '0.8rem', fontWeight: 750 }}>
                              {de ? 'Kartengröße:' : 'Map Size:'}
                            </span>
                            {([2, 3, 4] as const).map((sc) => (
                              <button
                                key={sc}
                                type="button"
                                className={`v62-chip ${conquestScale === sc ? 'party-live' : ''}`}
                                style={{ minHeight: 30, padding: '3px 9px' }}
                                onClick={() => setConquestScale(sc)}
                              >
                                {sc === 2
                                  ? de
                                    ? 'Kompakt'
                                    : 'Compact'
                                  : sc === 3
                                    ? 'Standard'
                                    : de
                                      ? 'Groß'
                                      : 'Large'}
                              </button>
                            ))}
                          </>
                        )}

                        {tableMode !== 'friends' && (
                          <>
                            <span className="muted" style={{ fontSize: '0.8rem', fontWeight: 750, marginLeft: conquestPath !== 'editor' ? 6 : 0 }}>
                              {de ? 'Rivalen:' : 'AI Rivals:'}
                            </span>
                            {[1, 2, 3].map((b) => (
                              <button
                                key={b}
                                type="button"
                                className={`v62-chip ${conquestBots === b ? 'party-live' : ''}`}
                                style={{ minHeight: 30, padding: '3px 9px' }}
                                onClick={() => setConquestBots(b)}
                              >
                                {b} {b === 1 ? 'Bot' : 'Bots'}
                              </button>
                            ))}
                            {(['easy', 'medium', 'hard'] as const).map((sk) => (
                              <button
                                key={sk}
                                type="button"
                                className={`v62-chip ${conquestSkill === sk ? 'party-live' : ''}`}
                                style={{ minHeight: 30, padding: '3px 9px' }}
                                onClick={() => setConquestSkill(sk)}
                              >
                                {sk}
                              </button>
                            ))}
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {renderTopicBlock(conquestPath === 'campaigns' ? 2 : 3)}
                </div>
              </div>
            )}

            {/* ── WORLD B: PARTY ARCADE GUIDED BRIEFING ── */}
            {world === 'arcade' && (
              <div className="briefing-layout">
                <aside className="briefing-preview-card">
                  <div className="kicker">
                    <BrandIcon name="bolt" size={14} />
                    <span>{de ? 'GAME-SHOW-VORSCHAU' : 'GAME-SHOW SPOTLIGHT'}</span>
                  </div>

                  <div className="journey-art-stage" style={{ height: 165 }}>
                    <ThemedArt
                      kind={arcadeMode === 'tournament' || arcadeMode === 'royale' ? 'trophy' : 'shop'}
                      palette={palette}
                      paletteKey={paletteKey}
                      alt={arcadeMode}
                    />
                  </div>

                  {(() => {
                    const activeSpec = ARCADE_MODES.find((m) => m.id === arcadeMode) || ARCADE_MODES[0];
                    return (
                      <div style={{ display: 'grid', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <h2 style={{ fontSize: '1.45rem' }}>{de ? activeSpec.deTitle : activeSpec.title}</h2>
                          <span className="voter-chip">{activeSpec.badge}</span>
                        </div>
                        <p className="muted" style={{ fontSize: '0.88rem' }}>
                          {de ? activeSpec.deDesc : activeSpec.desc}
                        </p>
                      </div>
                    );
                  })()}
                </aside>

                <div style={{ display: 'grid', gap: 14 }}>
                  <div className="guided-step-block">
                    <div className="guided-step-header">
                      <span className="guided-step-circle">1</span>
                      <strong style={{ fontSize: '1.02rem' }}>
                        {de ? 'Welche Show-Stimmung passt zu euch?' : 'Pick your game-show vibe'}
                      </strong>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(
                        [
                          ['chaos', de ? 'Chaos & Abwechslung' : 'Chaos & Variety'],
                          ['stakes', de ? 'Zocken & Gebote' : 'High-Stakes Wagers'],
                          ['combat', de ? 'Überleben & Turnier' : 'Knockout & Survival'],
                          ['speed', de ? 'Geister-Zeitrennen' : 'Solo Ghost Trial'],
                        ] as const
                      ).map(([vId, lbl]) => (
                        <button
                          key={vId}
                          type="button"
                          className={`v62-chip ${arcadeVibe === vId ? 'party-live' : ''}`}
                          onClick={() => selectArcadeVibe(vId)}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>

                    <div className="grid-2">
                      {ARCADE_MODES.filter((m) =>
                        arcadeVibe === 'chaos'
                          ? ['mix', 'jackpot'].includes(m.id)
                          : arcadeVibe === 'stakes'
                            ? ['auction', 'showdown'].includes(m.id)
                            : arcadeVibe === 'combat'
                              ? ['royale', 'duel', 'tournament'].includes(m.id)
                              : m.id === 'ghost'
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          className={`option-tile ${arcadeMode === m.id ? 'selected' : ''}`}
                          onClick={() => {
                            sfx.click();
                            setArcadeMode(m.id);
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong style={{ fontSize: '0.98rem' }}>{de ? m.deTitle : m.title}</strong>
                            <span className="voter-chip">{m.badge}</span>
                          </div>
                          <span className="muted" style={{ fontSize: '0.8rem' }}>
                            {de ? m.deDesc : m.desc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="guided-step-block">
                    <div className="guided-step-header">
                      <span className="guided-step-circle">2</span>
                      <strong style={{ fontSize: '1.02rem' }}>
                        {arcadeMode === 'tournament'
                          ? de
                            ? 'Turnierbaum-Größe'
                            : 'Choose bracket size'
                          : arcadeMode === 'ghost'
                            ? de
                              ? 'Geister-Modus'
                              : 'Choose Ghost Trial mode'
                            : de
                              ? 'Spiellänge wählen'
                              : 'Choose match length'}
                      </strong>
                    </div>

                    {arcadeMode === 'tournament' ? (
                      <div className="grid-2">
                        {([4, 8] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            className={`option-tile ${tournamentSize === sz ? 'selected' : ''}`}
                            onClick={() => setTournamentSize(sz)}
                          >
                            <strong>{`${sz}-${de ? 'Spieler K.-o.-Turnierbaum' : 'Player Knockout Bracket'}`}</strong>
                            <span className="muted" style={{ fontSize: '0.78rem' }}>
                              {sz === 4 ? 'Semifinals → Grand Final (6 Qs)' : 'Quarterfinals → Semis → Final (9 Qs)'}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : arcadeMode === 'ghost' ? (
                      <div className="grid-3">
                        <button
                          type="button"
                          className={`option-tile ${ghostVariant === 'record' ? 'selected' : ''}`}
                          onClick={() => setGhostVariant('record')}
                        >
                          <strong>{de ? 'Neuen Geist aufnehmen' : 'Record New Benchmark Ghost'}</strong>
                          <span className="muted" style={{ fontSize: '0.78rem' }}>
                            {de
                              ? '10 Fragen sprinten & Rekord-Seed speichern.'
                              : 'Run 10 sprint questions & publish the pace to beat.'}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`option-tile ${ghostVariant === 'fixed' ? 'selected' : ''}`}
                          onClick={() => setGhostVariant('fixed')}
                        >
                          <strong>{de ? 'Fester 10-Fragen-Speedrun' : 'Fixed 10-Q Speedrun Seed'}</strong>
                          <span className="muted" style={{ fontSize: '0.78rem' }}>
                            {de
                              ? 'Exakt dieselben 10 Rekord-Fragen im 1:1-Vergleich.'
                              : '1:1 split comparison on the exact 10 recorded questions.'}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`option-tile ${ghostVariant === 'fresh' ? 'selected' : ''}`}
                          onClick={() => setGhostVariant('fresh')}
                        >
                          <strong>{de ? 'Neue Fragen gg. Geister-Tempo' : 'Beat Ghost Pace on Fresh Qs'}</strong>
                          <span className="muted" style={{ fontSize: '0.78rem' }}>
                            {de
                              ? 'Schlage das Durchschnittstempo des Geistes mit 10 frischen Fragen!'
                              : '10 brand-new shuffled questions racing the Ghost’s average pace!'}
                          </span>
                        </button>
                      </div>
                    ) : (
                      <div className="grid-3">
                        {(
                          [
                            [5, de ? 'Schnell (5 Runden)' : 'Quick (5 Rounds)', '~2 min'],
                            [8, de ? 'Standard (8 Runden)' : 'Standard (8 Rounds)', '~4 min'],
                            [10, de ? 'Showdown (10 Runden)' : 'Full Show (10 Rounds)', '~5 min'],
                          ] as const
                        ).map(([r, lbl, sub]) => (
                          <button
                            key={r}
                            type="button"
                            className={`option-tile ${arcadeRounds === r ? 'selected' : ''}`}
                            onClick={() => setArcadeRounds(r)}
                          >
                            <strong>{lbl}</strong>
                            <span className="muted" style={{ fontSize: '0.78rem' }}>
                              {sub}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {renderTopicBlock(3)}
                </div>
              </div>
            )}

            {/* ── WORLD C: INTERACTIVE ARENA GUIDED BRIEFING ── */}
            {world === 'interactive' && (
              <div className="briefing-layout">
                <aside className="briefing-preview-card">
                  <div className="kicker">
                    <BrandIcon name="target" size={14} />
                    <span>{de ? '438 VISUELLE RÄTSEL · 11 MECHANIKEN' : '438 VISUAL PUZZLES · 11 MECHANICS'}</span>
                  </div>
                  <div className="journey-art-stage" style={{ height: 175 }}>
                    <ThemedArt kind="interactive" palette={palette} paletteKey={paletteKey} alt="Interactive Arena" />
                  </div>
                  <h2 style={{ fontSize: '1.4rem' }}>
                    {de ? 'Anfassen statt nur A/B/C/D tippen' : 'Hands-On Tactile Puzzles'}
                  </h2>
                  <p className="muted" style={{ fontSize: '0.87rem' }}>
                    {de
                      ? 'Setze Pins direkt auf die Weltkarte, erkenne Formel-1-Kurven während sie gezeichnet werden, verbinde Bahnhöfe im Netzplan und triff exakte Werte am Schätzregler.'
                      : 'Drop pins straight onto the world map, recognize F1 tracks as segments draw in, click connected transit stations, and dial precision number sliders.'}
                  </p>
                </aside>

                <div style={{ display: 'grid', gap: 14 }}>
                  <div className="guided-step-block">
                    <div className="guided-step-header">
                      <span className="guided-step-circle">1</span>
                      <strong style={{ fontSize: '1.02rem' }}>
                        {de ? 'Wähle deine Rätsel-Reise' : 'Choose your puzzle playlist'}
                      </strong>
                    </div>

                    <div className="grid-2">
                      {(
                        [
                          ['surprise', de ? 'Überraschungs-Mix (Alle 11 Formate)' : 'Surprise Mix (All 11 Formats)', de ? 'Beste Abwechslung aus Karten, Strecken, Routen & Reglern.' : 'Recommended! Balanced rotation across every visual mechanic.'],
                          ['geo', de ? 'Weltentdecker: Karten & Städte' : 'World Explorer: Map Pins & Cities', de ? 'Pins setzen, markierte Metropolen & 3-Stufen-Hinweise.' : 'Drop world map pins, identify marked cities & 3-stage clues.'],
                          ['f1', de ? 'Grand Prix: Formel-1-Strecken' : 'Grand Prix: F1 Circuits & Lengths', de ? 'Streckenlayouts, Stufen-Aufdeckung & Streckenlängen.' : 'Track silhouettes, 5-stage progressive draw & circuit lengths.'],
                          ['custom', de ? 'Einzelnes Format gezielt üben' : 'Focus on One Specific Format', de ? 'Wähle exakt eine der 11 Mechaniken aus.' : 'Pick any single puzzle mechanic to play directly.'],
                        ] as const
                      ).map(([pId, title, desc]) => (
                        <button
                          key={pId}
                          type="button"
                          className={`option-tile ${arenaPlaylist === pId ? 'selected' : ''}`}
                          onClick={() => {
                            sfx.click();
                            setArenaPlaylist(pId);
                          }}
                        >
                          <strong style={{ fontSize: '0.95rem' }}>{title}</strong>
                          <span className="muted" style={{ fontSize: '0.79rem' }}>
                            {desc}
                          </span>
                        </button>
                      ))}
                    </div>

                    {arenaPlaylist === 'custom' && (
                      <div className="option-tile-grid" style={{ paddingTop: 4 }}>
                        {INTERACTIVE_FORMATS.filter((f) => f.id !== 'mixed').map((fmt) => (
                          <button
                            key={fmt.id}
                            type="button"
                            className={`option-tile ${arenaCustomFormat === fmt.id ? 'selected' : ''}`}
                            onClick={() => {
                              sfx.click();
                              setArenaCustomFormat(fmt.id);
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <BrandIcon name={fmt.icon} size={14} />
                              <strong style={{ fontSize: '0.86rem' }}>{de ? fmt.deTitle : fmt.title}</strong>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="guided-step-block">
                    <div className="guided-step-header">
                      <span className="guided-step-circle">2</span>
                      <strong style={{ fontSize: '1.02rem' }}>
                        {de ? 'Wie viele Rätsel?' : 'How many puzzles?'}
                      </strong>
                    </div>
                    <div className="grid-3">
                      {([5, 10, 15] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          className={`option-tile ${arenaCount === cnt ? 'selected' : ''}`}
                          onClick={() => setArenaCount(cnt)}
                        >
                          <strong>
                            {cnt} {de ? 'Rätsel' : 'Puzzles'}
                          </strong>
                          <span className="muted" style={{ fontSize: '0.77rem' }}>
                            {cnt === 5
                              ? de
                                ? '~2 Min. Sprint'
                                : '~2 min sprint'
                              : cnt === 10
                                ? de
                                  ? 'Standard-Runde'
                                  : 'Standard run'
                                : de
                                  ? 'Volles Programm'
                                  : 'Full gauntlet'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── WORLD D: CLASSIC & DAILY GUIDED BRIEFING ── */}
            {world === 'classic' && (
              <div className="briefing-layout">
                <aside className="briefing-preview-card">
                  <div className="kicker">
                    <BrandIcon name="trophy" size={14} />
                    <span>CLASSIC & DAILY TRIVIA</span>
                  </div>
                  <div className="journey-art-stage" style={{ height: 175 }}>
                    <ThemedArt
                      kind={classicVariant === 'daily' ? 'trophy' : 'classic'}
                      palette={palette}
                      paletteKey={paletteKey}
                      alt="Classic & Daily"
                    />
                  </div>
                  <h2 style={{ fontSize: '1.4rem' }}>
                    {classicVariant === 'daily'
                      ? de
                        ? 'Die heutigen 10 Weltfragen'
                        : 'Today’s Official Daily 10'
                      : classicVariant === 'blitz'
                        ? de
                          ? '10-Sekunden-Blitzsprint'
                          : '10-Second Blitz Sprint'
                        : de
                          ? 'Klassisches Quiz mit Jokern'
                          : 'Classic Showdown with Jokers & Wagers'}
                  </h2>
                  <p className="muted" style={{ fontSize: '0.87rem' }}>
                    {classicVariant === 'daily'
                      ? de
                        ? 'Alle Spieler erhalten heute exakt dieselben 10 Fragen inklusive Flaggen-Grafiken und ausführlichem Rückblick.'
                        : 'Every player gets the exact same 10 verified questions today, complete with vector flags and a full answer breakdown.'
                      : de
                        ? 'Nutze 50/50, 2x-Punkte-Boost, +5s Zeit und Schutzschild-Joker sowie Wettrunden alle 5 Fragen.'
                        : 'Includes 50/50, 2x Boost, +5s Time, and Shield power-ups plus high-risk Wager rounds every 5th question.'}
                  </p>
                </aside>

                <div style={{ display: 'grid', gap: 14 }}>
                  <div className="guided-step-block">
                    <div className="guided-step-header">
                      <span className="guided-step-circle">1</span>
                      <strong style={{ fontSize: '1.02rem' }}>
                        {de ? 'Wähle dein Quiz-Format' : 'Pick your trivia mode'}
                      </strong>
                    </div>
                    <div className="grid-2">
                      {(
                        [
                          ['powerups', de ? 'Klassisch + Joker & Wetten' : 'Classic + Power-Ups & Wagers', de ? 'Gegen Bots oder Freunde mit 50/50, 2x Boost & Raum-Chat.' : 'Full show with 50/50, 2x Boost, Wager rounds & live scoreboard.'],
                          ['daily', de ? 'Offizielles Tagesquiz (10 Fragen)' : 'Official Daily Quiz (10 Qs)', de ? 'Ein Versuch pro Tag für deine Serie & Tages-Bestenliste.' : 'Today’s 10 global questions to build your daily streak.'],
                          ['blitz', de ? '10s Blitz-Sprint (Solo)' : '10-Second Blitz Sprint (Solo)', de ? 'Reiner Solo-Adrenalin-Test mit 10 Sekunden pro Frage.' : 'Solo speed sprint with a 10-second timer per question.'],
                          ['practice', de ? 'Entspanntes Themen-Training (Solo)' : 'Focused Topic Practice (Solo)', de ? 'Sofortige Erklärungen nach jeder einzelnen Frage.' : 'Immediate answer explanations after every single question.'],
                        ] as const
                      ).map(([vId, title, desc]) => (
                        <button
                          key={vId}
                          type="button"
                          className={`option-tile ${classicVariant === vId ? 'selected' : ''}`}
                          onClick={() => {
                            sfx.click();
                            setClassicVariant(vId);
                          }}
                        >
                          <strong style={{ fontSize: '0.95rem' }}>{title}</strong>
                          <span className="muted" style={{ fontSize: '0.79rem' }}>
                            {desc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {classicVariant !== 'daily' && renderTopicBlock(2)}
                </div>
              </div>
            )}

            {/* ── PERFORATED TABLE TICKET SUMMARY & LAUNCH BAR ── */}
            <div className="table-ticket" role="region" aria-label="Your Table Ticket">
              <div style={{ display: 'grid', gap: 3 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.12em', color: 'var(--spark)', textTransform: 'uppercase' }}>
                  {de ? 'DEIN TISCH-TICKET · BEREIT ZUM START' : 'YOUR TABLE TICKET · READY TO LAUNCH'}
                </span>
                <strong style={{ fontSize: '1.14rem', fontFamily: 'Fredoka, sans-serif' }}>
                  {effectiveTicketCrowd} · {de ? worldMeta[world].deTitle : worldMeta[world].title} · {ticketDetail}
                </strong>
              </div>

              <button
                type="button"
                className="btn btn-gold btn-lg btn-sweep"
                onClick={handleLaunchFromTicket}
              >
                <BrandIcon name="play" size={18} />
                <span>
                  {tableMode === 'friends' && !(world === 'classic' && classicVariant !== 'powerups')
                    ? de
                      ? 'Raum-PIN öffnen →'
                      : 'Open Room Lobby →'
                    : de
                      ? 'Jetzt losspielen! →'
                      : 'Start Game Now →'}
                </span>
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── All 41 Topics Modal Picker ── */}
      <AnimatePresence>
        {showAllPacksModal && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAllPacksModal(false)}
          >
            <motion.div
              className="modal-card"
              style={{ width: 'min(680px, 100%)' }}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="section-head">
                <div>
                  <div className="kicker">41 BILINGUAL PACKS</div>
                  <h2 style={{ fontSize: '1.4rem' }}>{de ? 'Themenpaket wählen' : 'Choose Quiz Topic'}</h2>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowAllPacksModal(false)}
                >
                  {de ? 'Schließen' : 'Close'}
                </button>
              </div>

              <input
                className="field"
                value={packSearch}
                placeholder={de ? 'Thema suchen (z. B. Flaggen, Bahn, Musik)…' : 'Search topics (e.g. Flags, Railways, Space, Music)…'}
                onChange={(e) => setPackSearch(e.target.value)}
              />

              <div className="option-tile-grid" style={{ maxHeight: 380, overflowY: 'auto', paddingRight: 4 }}>
                {packs
                  .filter((p) => {
                    const q = packSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      p.title.toLowerCase().includes(q) ||
                      p.deTitle.toLowerCase().includes(q) ||
                      p.code.toLowerCase().includes(q)
                    );
                  })
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`option-tile ${selectedPack === p.id ? 'selected' : ''}`}
                      onClick={() => {
                        sfx.click();
                        setSelectedPack(p.id);
                        setShowAllPacksModal(false);
                      }}
                    >
                      <span className="kicker" style={{ fontSize: '0.66rem' }}>
                        {p.code}
                      </span>
                      <strong style={{ fontSize: '0.9rem' }}>{de ? p.deTitle : p.title}</strong>
                    </button>
                  ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
