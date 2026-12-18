import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type {
  ActiveGameLaunch,
  CustomQuizDraft,
  CustomQuizQuestionDraft,
  OfficialPackMeta,
  PlayerProfile,
} from '../types';
import { ThemedArt, type V62PaletteSpec } from '../lib/artRecolor';
import { RichQuizText } from '../lib/twemoji';
import { accountApi, hubApi } from '../lib/apiClient';
import { BrandIcon, type BrandIconName } from '../components/BrandIcon';
import { sfx } from '../lib/sfx';

interface LibraryViewProps {
  profile: PlayerProfile;
  palette: V62PaletteSpec;
  paletteKey: string;
  packs: OfficialPackMeta[];
  hasParty: boolean;
  onToggleFavourite: (packId: string) => void;
  onSelectPartyPack: (packId: string) => void;
  onSaveCustomQuizzes: (next: CustomQuizDraft[]) => void;
  onLaunchGame: (cfg: Omit<ActiveGameLaunch, 'instanceId'>) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

type GroupFilter =
  | 'all'
  | 'favourites'
  | 'featured'
  | 'geography'
  | 'cities'
  | 'sports'
  | 'transport'
  | 'science'
  | 'culture';

const GROUP_STYLE: Record<string, { color: string; icon: BrandIconName; label: string; deLabel: string }> = {
  featured: { color: '#aa4935', icon: 'sparkle', label: 'Spotlight', deLabel: 'Highlight' },
  geography: { color: '#1368ce', icon: 'globe', label: 'World & Flags', deLabel: 'Welt & Flaggen' },
  cities: { color: '#c45d3a', icon: 'map', label: 'City Lore', deLabel: 'Städte' },
  sports: { color: '#e21b3c', icon: 'trophy', label: 'Sports & F1', deLabel: 'Sport & F1' },
  transport: { color: '#d89e00', icon: 'compass', label: 'Rail & Flight', deLabel: 'Bahn & Luftfahrt' },
  science: { color: '#26890c', icon: 'bolt', label: 'Science & Tech', deLabel: 'Wissenschaft & IT' },
  culture: { color: '#8d4ba4', icon: 'star', label: 'Culture & Games', deLabel: 'Kultur & Gaming' },
};

const CURATED_JOURNEYS: {
  id: GroupFilter;
  title: string;
  deTitle: string;
  sub: string;
  deSub: string;
  color: string;
  icon: BrandIconName;
}[] = [
  {
    id: 'geography',
    title: 'Atlas, Capitals & Flags',
    deTitle: 'Atlas, Hauptstädte & Flaggen',
    sub: 'World flags, capitals, Europe & country clues',
    deSub: 'Flaggen der Welt, Hauptstädte & Länderhinweise',
    color: '#1368ce',
    icon: 'globe',
  },
  {
    id: 'transport',
    title: 'Railways, Tube & Flight',
    deTitle: 'Eisenbahn, U-Bahn & Luftfahrt',
    sub: 'British & German railways, Tube lines, aviation & sea',
    deSub: 'Britische & deutsche Bahnen, Tube & Luftfahrt',
    color: '#d89e00',
    icon: 'compass',
  },
  {
    id: 'culture',
    title: 'Gaming, Film & Music',
    deTitle: 'Gaming, Film & Musik',
    sub: 'Video games, Roblox, cinema, food & internet culture',
    deSub: 'Videospiele, Kino, Musik & Internetkultur',
    color: '#8d4ba4',
    icon: 'controller',
  },
  {
    id: 'science',
    title: 'Science, Space & Cyber',
    deTitle: 'Wissenschaft, Weltraum & IT',
    sub: 'Space, cybersecurity, biology, nature & computing',
    deSub: 'Astronomie, Cybersicherheit, Medizin & Natur',
    color: '#26890c',
    icon: 'bolt',
  },
];

function makeStarterQuestions(): CustomQuizQuestionDraft[] {
  const topics = [
    ['Which planet is known as the Red Planet?', 'Welcher Planet ist als Roter Planet bekannt?', ['Mars', 'Venus', 'Jupiter', 'Saturn'], ['Mars', 'Venus', 'Jupiter', 'Saturn']],
    ['What is the capital city of Japan?', 'Was ist die Hauptstadt von Japan?', ['Tokyo', 'Osaka', 'Kyoto', 'Sapporo'], ['Tokio', 'Osaka', 'Kyoto', 'Sapporo']],
    ['How many sides does a hexagon have?', 'Wie viele Seiten hat ein Sechseck?', ['Six', 'Five', 'Seven', 'Eight'], ['Sechs', 'Fünf', 'Sieben', 'Acht']],
    ['Which ocean lies between Europe and North America?', 'Welcher Ozean liegt zwischen Europa und Nordamerika?', ['Atlantic Ocean', 'Pacific Ocean', 'Indian Ocean', 'Arctic Ocean'], ['Atlantik', 'Pazifik', 'Indischer Ozean', 'Arktischer Ozean']],
    ['Which chemical element has the symbol Au?', 'Welches chemische Element hat das Symbol Au?', ['Gold', 'Silver', 'Copper', 'Iron'], ['Gold', 'Silber', 'Kupfer', 'Eisen']],
    ['In which city is the Brandenburg Gate located?', 'In welcher Stadt steht das Brandenburger Tor?', ['Berlin', 'Munich', 'Hamburg', 'Cologne'], ['Berlin', 'München', 'Hamburg', 'Köln']],
    ['What is the fastest land animal?', 'Was ist das schnellste Landtier?', ['Cheetah', 'Lion', 'Greyhound', 'Antelope'], ['Gepard', 'Löwe', 'Windhund', 'Antilope']],
    ['Which instrument has 88 keys as standard?', 'Welches Instrument hat standardmäßig 88 Tasten?', ['Piano', 'Violin', 'Flute', 'Trumpet'], ['Klavier', 'Violine', 'Flöte', 'Trompete']],
    ['How many players are on the pitch for one football team?', 'Wie viele Spieler stehen beim Fußball pro Team auf dem Platz?', ['11 players', '9 players', '10 players', '12 players'], ['11 Spieler', '9 Spieler', '10 Spieler', '12 Spieler']],
    ['Which gas makes up most of Earth’s atmosphere?', 'Welches Gas macht den größten Teil der Erdatmosphäre aus?', ['Nitrogen', 'Oxygen', 'Argon', 'Carbon dioxide'], ['Stickstoff', 'Sauerstoff', 'Argon', 'Kohlendioxid']],
  ] as const;

  return topics.map(([en, de, opts, deOpts]) => ({
    text: en,
    deText: de,
    options: [...opts] as [string, string, string, string],
    deOptions: [...deOpts] as [string, string, string, string],
  }));
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  profile,
  palette,
  paletteKey,
  packs,
  hasParty,
  onToggleFavourite,
  onSelectPartyPack,
  onSaveCustomQuizzes,
  onLaunchGame,
  onToast,
}) => {
  const de = profile.lang === 'de';
  const [tab, setTab] = useState<'packs' | 'studio' | 'community'>('packs');
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState<GroupFilter>('all');
  const [createdChallenge, setCreatedChallenge] = useState<{ code: string; pack: string } | null>(null);
  const [launchPackModal, setLaunchPackModal] = useState<OfficialPackMeta | null>(null);

  // Studio editor state (persisted in localStorage so switching tabs/views never loses your draft!)
  const STUDIO_DRAFT_KEY = 'quizhex-v70-studio-draft';
  const initialDraft = useMemo(() => {
    try {
      const raw = localStorage.getItem(STUDIO_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= 10) {
          return parsed as { id?: string; title: string; description: string; questions: CustomQuizQuestionDraft[] };
        }
      }
    } catch {}
    return null;
  }, []);

  const [editingDraftId, setEditingDraftId] = useState<string | null>(initialDraft?.id || null);
  const [quizTitle, setQuizTitle] = useState(initialDraft?.title || 'Tabletop Night Custom Pack');
  const [quizDesc, setQuizDesc] = useState(
    initialDraft?.description || 'Ten custom bilingual trivia questions for game night.'
  );
  const [questions, setQuestions] = useState<CustomQuizQuestionDraft[]>(
    () => initialDraft?.questions || makeStarterQuestions()
  );
  const [editIdx, setEditIdx] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(
        STUDIO_DRAFT_KEY,
        JSON.stringify({ id: editingDraftId, title: quizTitle, description: quizDesc, questions })
      );
    } catch {}
  }, [editingDraftId, quizTitle, quizDesc, questions]);

  // Community catalog
  const [communityQuizzes, setCommunityQuizzes] = useState<any[]>([]);
  const [communityLoading, setCommunityLoading] = useState(false);

  useEffect(() => {
    if (tab !== 'community') return;
    setCommunityLoading(true);
    accountApi
      .communityCatalog()
      .then((res) => setCommunityQuizzes(res.quizzes || []))
      .catch(() => setCommunityQuizzes([]))
      .finally(() => setCommunityLoading(false));
  }, [tab]);

  const filteredPacks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packs.filter((p) => {
      if (group === 'favourites' && !profile.favouritePacks.includes(p.id)) return false;
      if (group !== 'all' && group !== 'favourites' && p.group !== group) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.deTitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q)
      );
    });
  }, [packs, search, group, profile.favouritePacks]);

  const activeQ = questions[editIdx] || questions[0];

  const updateActiveQ = (patch: Partial<CustomQuizQuestionDraft>) => {
    setQuestions((prev) => prev.map((q, i) => (i === editIdx ? { ...q, ...patch } : q)));
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* Guided Banner Header & Sub-Tabs */}
      <section className="journey-banner">
        <div className="section-head">
          <div style={{ display: 'grid', gap: 4 }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.12em', color: 'var(--spark)', textTransform: 'uppercase' }}>
              {de
                ? `${packs.length} ZWEISPRACHIGE PAKETE · QUIZ-EDITOR · FREUNDES-DUELLE`
                : `${packs.length} BILINGUAL PACKS · CREATOR STUDIO · FRIEND CHALLENGES`}
            </div>
            <h1 style={{ fontSize: 'clamp(1.65rem, 2.5vw, 2.15rem)', color: '#fff' }}>
              {de ? 'Themenwelten & Quiz-Studio' : 'Explore Topic Collections & Build Your Own'}
            </h1>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {(
              [
                ['packs', de ? `Themenpakete (${packs.length})` : `Topic Shelves (${packs.length})`, 'book'],
                ['studio', de ? 'Quiz-Editor' : 'Creator Studio', 'plus'],
                ['community', de ? 'Community' : 'Community', 'globe'],
              ] as const
            ).map(([id, lbl, icon]) => (
              <button
                key={id}
                type="button"
                className={`btn btn-sm ${tab === id ? 'btn-gold' : 'btn-stage-ghost'}`}
                onClick={() => {
                  sfx.click();
                  setTab(id);
                }}
              >
                <BrandIcon name={icon} size={15} />
                <span>{lbl}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Shareable Friend Challenge Banner */}
        {createdChallenge && (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 14,
              background: '#fffdf8',
              color: '#2c1e1a',
              border: '2px solid var(--spark)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div className="kicker">
                {de ? '7-TAGE FREUNDES-DUELL BEREIT' : '7-DAY ASYNC FRIEND CHALLENGE READY'}
              </div>
              <strong>
                Code: Q-{createdChallenge.code} (
                {packs.find((p) => p.id === createdChallenge.pack)?.[de ? 'deTitle' : 'title'] ||
                  createdChallenge.pack}
                )
              </strong>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  navigator.clipboard?.writeText(`Q-${createdChallenge.code}`).catch(() => {});
                  onToast(`Copied Q-${createdChallenge.code}!`, 'success');
                }}
              >
                {de ? 'Code kopieren' : 'Copy Code'}
              </button>
              <button
                type="button"
                className="btn btn-accent btn-sm btn-sweep"
                onClick={() =>
                  onLaunchGame({
                    mode: 'challenge',
                    packId: createdChallenge.pack,
                    challengeCode: createdChallenge.code,
                  })
                }
              >
                {de ? 'Jetzt vorlegen!' : 'Play Your Attempt'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ── TAB 1: CURATED TOPIC SHELVES + COLOUR-CRESTED PACKS ── */}
      {tab === 'packs' && (
        <div style={{ display: 'grid', gap: 18 }}>
          {/* 4 Guided Collection Shelves */}
          <div className="grid-4">
            {CURATED_JOURNEYS.map((cj) => {
              const active = group === cj.id;
              return (
                <button
                  key={cj.id}
                  type="button"
                  className={`journey-choice-card ${active ? 'selected' : ''}`}
                  style={{ '--crest': cj.color } as React.CSSProperties}
                  onClick={() => {
                    sfx.click();
                    setGroup(active ? 'all' : cj.id);
                  }}
                >
                  <div className="journey-crest-top" style={{ padding: '11px 14px' }}>
                    <span className="journey-crest-badge">
                      <BrandIcon name={cj.icon} size={13} />
                      <span>{de ? 'SAMMLUNG' : 'COLLECTION'}</span>
                    </span>
                    {active && <span style={{ fontSize: '0.75rem', fontWeight: 800 }}>{de ? 'AKTIV ✓' : 'ACTIVE ✓'}</span>}
                  </div>
                  <div style={{ padding: '13px 15px 15px', display: 'grid', gap: 4 }}>
                    <strong style={{ fontSize: '1.04rem' }}>{de ? cj.deTitle : cj.title}</strong>
                    <span className="muted" style={{ fontSize: '0.8rem' }}>
                      {de ? cj.deSub : cj.sub}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Search, Filter Pills & Surprise Me */}
          <section className="card" style={{ padding: 14, display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ flex: '1 1 240px' }}>
                <input
                  className="field"
                  value={search}
                  placeholder={de ? 'Suche in 41 Paketen (z. B. Flaggen, F1, Bahn)…' : 'Search 41 topics (e.g. Flags, F1, Railways, Space)…'}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="btn btn-gold btn-sm btn-sweep"
                onClick={() => {
                  sfx.click();
                  const pick = packs[Math.floor(Math.random() * packs.length)];
                  if (pick) setLaunchPackModal(pick);
                }}
              >
                <BrandIcon name="sparkle" size={15} />
                <span>{de ? 'Überrasch mich!' : 'Surprise Pack'}</span>
              </button>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(
                [
                  ['all', de ? 'Alle (41)' : 'All (41)'],
                  ['favourites', de ? 'Gemerkt' : 'Saved'],
                  ['featured', de ? 'Highlights' : 'Spotlight'],
                  ['geography', de ? 'Welt & Flaggen' : 'World & Flags'],
                  ['cities', de ? 'Städte' : 'Cities'],
                  ['sports', de ? 'Sport & F1' : 'Sports & F1'],
                  ['transport', de ? 'Bahn & Flug' : 'Transport'],
                  ['science', de ? 'Wissenschaft & IT' : 'Science & Tech'],
                  ['culture', de ? 'Kultur & Gaming' : 'Culture & Games'],
                ] as const
              ).map(([gId, gLbl]) => (
                <button
                  key={gId}
                  type="button"
                  className={`v62-chip ${group === gId ? 'party-live' : ''}`}
                  style={{ minHeight: 33, padding: '4px 10px' }}
                  onClick={() => setGroup(gId)}
                >
                  {gLbl}
                </button>
              ))}
            </div>
          </section>

          {/* Colour-Crested Pack Cards */}
          <div className="grid-3">
            {filteredPacks.map((pk) => {
              const fav = profile.favouritePacks.includes(pk.id);
              const sample = pk.sample?.[0];
              const gStyle = GROUP_STYLE[pk.group] || GROUP_STYLE.culture;
              return (
                <article
                  key={pk.id}
                  className="pack-crest-card"
                  style={{ '--pack-color': gStyle.color } as React.CSSProperties}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: `color-mix(in srgb, ${gStyle.color} 14%, var(--soft))`,
                        color: gStyle.color,
                        fontSize: '0.73rem',
                        fontWeight: 800,
                      }}
                    >
                      <BrandIcon name={gStyle.icon} size={13} />
                      <span>
                        {pk.code} · {de ? gStyle.deLabel : gStyle.label}
                      </span>
                    </span>

                    <button
                      type="button"
                      className="v62-chip"
                      style={{
                        minHeight: 28,
                        padding: '2px 8px',
                        color: fav ? '#d89e00' : 'var(--muted)',
                        borderColor: fav ? '#d89e00' : 'var(--line)',
                      }}
                      onClick={() => {
                        sfx.click();
                        onToggleFavourite(pk.id);
                      }}
                      aria-label={`Favourite ${pk.title}`}
                    >
                      <BrandIcon name="star" size={13} />
                      <span>{fav ? (de ? 'Gemerkt' : 'Saved') : de ? 'Merken' : 'Save'}</span>
                    </button>
                  </div>

                  <div style={{ flex: 1, display: 'grid', gap: 5 }}>
                    <h3 style={{ fontSize: '1.16rem' }}>{de ? pk.deTitle : pk.title}</h3>
                    <p className="muted" style={{ fontSize: '0.84rem' }}>
                      {de ? pk.deDescription : pk.description}
                    </p>
                    {sample && (
                      <div
                        style={{
                          marginTop: 4,
                          padding: '8px 10px',
                          borderRadius: 11,
                          background: 'var(--soft)',
                          border: '1px solid var(--line)',
                          fontSize: '0.79rem',
                          color: 'var(--ink)',
                        }}
                      >
                        <span className="muted" style={{ fontWeight: 800 }}>
                          {de ? 'Vorschau: ' : 'Preview: '}
                        </span>
                        <RichQuizText text={de ? sample.de : sample.en} flagSize={18} />
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-accent btn-sm btn-sweep"
                      style={{ flex: 1 }}
                      onClick={() => {
                        sfx.click();
                        setLaunchPackModal(pk);
                      }}
                    >
                      <BrandIcon name="play" size={13} />
                      <span>{de ? 'Spielen…' : 'Play…'}</span>
                    </button>

                    {hasParty && (
                      <button
                        type="button"
                        className="btn btn-gold btn-sm"
                        onClick={() => {
                          sfx.vote();
                          onSelectPartyPack(pk.id);
                        }}
                      >
                        Party
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={async () => {
                        sfx.click();
                        try {
                          const res = await hubApi.challengeCreate(profile.name, pk.id);
                          setCreatedChallenge({ code: res.state.code, pack: pk.id });
                          onToast(`Friend Challenge Q-${res.state.code} created!`, 'success');
                        } catch (e: any) {
                          onToast(e.message || 'Challenge unavailable for this pack', 'error');
                        }
                      }}
                      title="Create 7-day async Friend Challenge link"
                    >
                      {de ? 'Duell-Link' : 'Challenge'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ── GUIDED PACK LAUNCHER MODAL ("How do you want to play [Pack]?") ── */}
      <AnimatePresence>
        {launchPackModal && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLaunchPackModal(null)}
          >
            <motion.div
              className="modal-card"
              style={{ width: 'min(620px, 100%)' }}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="section-head">
                <div>
                  <div className="kicker">[{launchPackModal.code}] GUIDED LAUNCHER</div>
                  <h2 style={{ fontSize: '1.48rem' }}>
                    {de
                      ? `Wie möchtest du „${launchPackModal.deTitle}“ spielen?`
                      : `How do you want to play "${launchPackModal.title}"?`}
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setLaunchPackModal(null)}
                >
                  {de ? 'Schließen' : 'Close'}
                </button>
              </div>

              <div className="grid-2">
                <button
                  type="button"
                  className="vote-card"
                  onClick={() => {
                    const p = launchPackModal;
                    setLaunchPackModal(null);
                    sfx.launch();
                    onLaunchGame({
                      mode: 'conquest',
                      packId: p.id,
                      mapId: 'kingdom',
                      solo: true,
                      conquestScale: 3,
                      conquestBots: 2,
                      conquestWorldRules: true,
                      conquestPowers: true,
                    });
                  }}
                >
                  <span className="kicker">
                    <BrandIcon name="conquest" size={13} />
                    <span>TERRITORY STRATEGY</span>
                  </span>
                  <h3 style={{ fontSize: '1.12rem' }}>{de ? 'Hex-Eroberung (vs Bots)' : 'Hex Conquest Battle'}</h3>
                  <p className="muted" style={{ fontSize: '0.82rem' }}>
                    {de
                      ? 'Beantworte Fragen aus diesem Paket, um Gebiete auf dem Hex-Brett zu erobern!'
                      : 'Answer questions from this pack to claim hex territory against 2 AI rivals!'}
                  </p>
                </button>

                <button
                  type="button"
                  className="vote-card"
                  onClick={() => {
                    const p = launchPackModal;
                    setLaunchPackModal(null);
                    sfx.launch();
                    onLaunchGame({
                      mode: 'mix',
                      packId: p.id,
                      solo: true,
                      arcadeRounds: 5,
                      arcadeBots: 3,
                    });
                  }}
                >
                  <span className="kicker">
                    <BrandIcon name="bolt" size={13} />
                    <span>PARTY ARCADE</span>
                  </span>
                  <h3 style={{ fontSize: '1.12rem' }}>{de ? 'Party-Mix Game-Show' : 'Party Mix Game Show'}</h3>
                  <p className="muted" style={{ fontSize: '0.82rem' }}>
                    {de
                      ? '5 abwechslungsreiche Runden: Royale, Duell, Jackpot, Showdown & Auktion!'
                      : '5 fast rounds rotating Royale, Duel, Jackpot, Showdown & Hex Auction!'}
                  </p>
                </button>

                <button
                  type="button"
                  className="vote-card"
                  onClick={() => {
                    const p = launchPackModal;
                    setLaunchPackModal(null);
                    sfx.launch();
                    onLaunchGame({
                      mode: 'classic',
                      packId: p.id,
                      solo: true,
                      classicPowers: true,
                      classicWager: true,
                    });
                  }}
                >
                  <span className="kicker">
                    <BrandIcon name="controller" size={13} />
                    <span>CLASSIC + JOKERS</span>
                  </span>
                  <h3 style={{ fontSize: '1.12rem' }}>{de ? 'Klassisch mit 50/50 & Wetten' : 'Classic + Power-Ups'}</h3>
                  <p className="muted" style={{ fontSize: '0.82rem' }}>
                    {de
                      ? '10 Fragen mit 50/50, 2x-Boost, +5s Zeit und Wettrunden.'
                      : '10 timed rounds with 50/50, 2x Boost, +5s Time & Wager rounds.'}
                  </p>
                </button>

                <button
                  type="button"
                  className="vote-card"
                  onClick={() => {
                    const p = launchPackModal;
                    setLaunchPackModal(null);
                    sfx.launch();
                    onLaunchGame({
                      mode: 'practice',
                      packId: p.id,
                      practiceCount: 10,
                    });
                  }}
                >
                  <span className="kicker">
                    <BrandIcon name="book" size={13} />
                    <span>SOLO MASTERY</span>
                  </span>
                  <h3 style={{ fontSize: '1.12rem' }}>{de ? 'Solo-Training (mit Erklärung)' : 'Focused Solo Practice'}</h3>
                  <p className="muted" style={{ fontSize: '0.82rem' }}>
                    {de
                      ? 'Trainiere allein mit direkter Auflösung nach jeder Frage.'
                      : 'Master this topic solo with instant explanations after each prompt.'}
                  </p>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── TAB 2: BILINGUAL CREATOR STUDIO ── */}
      {tab === 'studio' && (
        <div className="party-grid">
          <section className="card" style={{ display: 'grid', gap: 16 }}>
            <div className="section-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="v62-art-box" style={{ width: 64, height: 64, padding: 6 }}>
                  <ThemedArt kind="creator" palette={palette} paletteKey={paletteKey} alt="Creator Studio" />
                </div>
                <div>
                  <div className="kicker">{de ? 'EIGENES QUIZ BAUEN' : 'CUSTOM BILINGUAL QUIZ BUILDER'}</div>
                  <h2 style={{ fontSize: '1.38rem' }}>
                    {questions.length} {de ? 'Fragen (10–40 erforderlich)' : 'Questions (10–40 required)'}
                  </h2>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const blob = new Blob(
                      [JSON.stringify({ title: quizTitle, description: quizDesc, questions }, null, 2)],
                      { type: 'application/json' }
                    );
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${quizTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'quizhex'}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  {de ? 'JSON Export' : 'Export JSON'}
                </button>

                <button
                  type="button"
                  className="btn btn-accent btn-sm btn-sweep"
                  onClick={() => {
                    if (!quizTitle.trim() || questions.length < 10) {
                      onToast('Add a title and at least 10 questions first', 'error');
                      return;
                    }
                    const existingMatch = profile.customQuizzes.find(
                      (x) =>
                        x.id === editingDraftId ||
                        x.title.trim().toLowerCase() === quizTitle.trim().toLowerCase()
                    );
                    const draft: CustomQuizDraft = {
                      id: existingMatch?.id || `custom-${Date.now()}`,
                      title: quizTitle.trim(),
                      description: quizDesc.trim(),
                      questions,
                      updatedAt: Date.now(),
                    };
                    setEditingDraftId(draft.id);
                    const withoutDup = profile.customQuizzes.filter((x) => x.id !== draft.id);
                    onSaveCustomQuizzes([draft, ...withoutDup.slice(0, 9)]);
                    sfx.launch();
                    onLaunchGame({
                      mode: 'classic',
                      packId: 'custom',
                      solo: true,
                      customQuiz: draft,
                    });
                  }}
                >
                  <BrandIcon name="play" size={14} />
                  <span>{de ? 'Im Raum hosten & testen!' : 'Host & Play Custom Quiz!'}</span>
                </button>
              </div>
            </div>

            <div className="grid-2" style={{ minWidth: 0 }}>
              <label style={{ fontSize: '0.84rem', fontWeight: 750, display: 'grid', gap: 5, minWidth: 0 }}>
                <span>{de ? 'Quiz-Titel' : 'Quiz Title'}</span>
                <input className="field" value={quizTitle} maxLength={40} onChange={(e) => setQuizTitle(e.target.value)} />
              </label>
              <label style={{ fontSize: '0.84rem', fontWeight: 750, display: 'grid', gap: 5, minWidth: 0 }}>
                <span>{de ? 'Kurzbeschreibung' : 'Description'}</span>
                <input className="field" value={quizDesc} maxLength={120} onChange={(e) => setQuizDesc(e.target.value)} />
              </label>
            </div>

            {/* Question Selector Pills */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              {questions.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className={`v62-chip ${editIdx === i ? 'party-live' : ''}`}
                  style={{ minHeight: 32, padding: '4px 10px' }}
                  onClick={() => setEditIdx(i)}
                >
                  Q{i + 1}
                </button>
              ))}
              {questions.length < 40 && (
                <button
                  type="button"
                  className="v62-chip"
                  style={{ minHeight: 32, padding: '4px 10px' }}
                  onClick={() => {
                    setQuestions((prev) => [
                      ...prev,
                      {
                        text: `Custom Question ${prev.length + 1}?`,
                        deText: `Eigene Frage ${prev.length + 1}?`,
                        options: ['Correct Answer', 'Distractor B', 'Distractor C', 'Distractor D'],
                        deOptions: ['Richtige Antwort', 'Option B', 'Option C', 'Option D'],
                      },
                    ]);
                    setEditIdx(questions.length);
                  }}
                >
                  {de ? '+ Frage' : '+ Add Q'}
                </button>
              )}
              {questions.length > 10 && (
                <button
                  type="button"
                  className="v62-chip"
                  style={{ minHeight: 32, padding: '4px 10px', color: '#d92342', borderColor: 'rgba(226,27,60,0.35)' }}
                  onClick={() => {
                    sfx.click();
                    setQuestions((prev) => prev.filter((_, idx) => idx !== editIdx));
                    setEditIdx((prev) => Math.max(0, Math.min(prev, questions.length - 2)));
                  }}
                >
                  {de ? `F${editIdx + 1} löschen` : `Delete Q${editIdx + 1}`}
                </button>
              )}
            </div>

            {/* Active Question Editor */}
            {activeQ && (
              <div className="card" style={{ background: 'var(--soft)', display: 'grid', gap: 12 }}>
                <div className="grid-2">
                  <label style={{ fontSize: '0.83rem', fontWeight: 750, display: 'grid', gap: 5 }}>
                    <span>Question Prompt (EN)</span>
                    <input
                      className="field"
                      style={{ background: 'var(--white)' }}
                      value={activeQ.text}
                      onChange={(e) => updateActiveQ({ text: e.target.value })}
                    />
                  </label>
                  <label style={{ fontSize: '0.83rem', fontWeight: 750, display: 'grid', gap: 5 }}>
                    <span>Fragetext (DE)</span>
                    <input
                      className="field"
                      style={{ background: 'var(--white)' }}
                      value={activeQ.deText}
                      onChange={(e) => updateActiveQ({ deText: e.target.value })}
                    />
                  </label>
                </div>

                <div className="grid-2">
                  {([0, 1, 2, 3] as const).map((oi) => (
                    <label key={oi} style={{ fontSize: '0.8rem', fontWeight: 750, display: 'grid', gap: 4 }}>
                      <span>
                        {oi === 0 ? '✓ Correct Answer (Slot 1)' : `Wrong Option ${oi + 1}`}
                      </span>
                      <input
                        className="field"
                        style={{
                          background: 'var(--white)',
                          borderColor: oi === 0 ? '#26890c' : 'var(--line)',
                        }}
                        value={activeQ.options[oi]}
                        onChange={(e) => {
                          const nextOpts = [...activeQ.options] as [string, string, string, string];
                          const nextDe = [...activeQ.deOptions] as [string, string, string, string];
                          nextOpts[oi] = e.target.value;
                          nextDe[oi] = e.target.value;
                          updateActiveQ({ options: nextOpts, deOptions: nextDe });
                        }}
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Saved Custom Packs Rail */}
          <aside className="card" style={{ display: 'grid', gap: 12 }}>
            <div className="kicker">{de ? 'GESPEICHERTE QUIZZE' : 'SAVED CUSTOM PACKS'}</div>
            {profile.customQuizzes.length === 0 ? (
              <p className="muted" style={{ fontSize: '0.86rem' }}>
                {de
                  ? 'Klicke auf „Im Raum hosten & testen“, um dein erstes eigenes Paket zu speichern und live zu spielen!'
                  : 'Click "Host & Play Custom Quiz!" to save your pack locally and launch a playable Classic room!'}
              </p>
            ) : (
              profile.customQuizzes.map((cq) => (
                <div
                  key={cq.id}
                  style={{
                    padding: 12,
                    borderRadius: 13,
                    background: 'var(--soft)',
                    border: '1px solid var(--line)',
                    display: 'grid',
                    gap: 8,
                  }}
                >
                  <div>
                    <strong>{cq.title}</strong>
                    <div className="muted" style={{ fontSize: '0.78rem' }}>
                      {cq.questions.length} {de ? 'Fragen' : 'questions'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-accent btn-sm"
                      style={{ flex: 1 }}
                      onClick={() =>
                        onLaunchGame({
                          mode: 'classic',
                          packId: 'custom',
                          solo: true,
                          customQuiz: cq,
                        })
                      }
                    >
                      {de ? 'Spielen' : 'Host & Play'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        sfx.click();
                        setEditingDraftId(cq.id);
                        setQuizTitle(cq.title);
                        setQuizDesc(cq.description);
                        setQuestions(cq.questions);
                        setEditIdx(0);
                        onToast(de ? `„${cq.title}“ in den Editor geladen` : `Loaded "${cq.title}" into editor`, 'info');
                      }}
                    >
                      {de ? 'Bearbeiten' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        sfx.click();
                        onSaveCustomQuizzes(profile.customQuizzes.filter((x) => x.id !== cq.id));
                        if (editingDraftId === cq.id) setEditingDraftId(null);
                      }}
                    >
                      {de ? '×' : 'Delete'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </aside>
        </div>
      )}

      {/* ── TAB 3: COMMUNITY CATALOG ── */}
      {tab === 'community' && (
        <section className="card" style={{ display: 'grid', gap: 14 }}>
          <div className="kicker">{de ? 'VERÖFFENTLICHTE COMMUNITY-PAKETE' : 'COMMUNITY QUIZ CATALOG'}</div>
          {communityLoading ? (
            <p className="muted">{de ? 'Lade Community-Quizze…' : 'Loading community catalog…'}</p>
          ) : communityQuizzes.length === 0 ? (
            <div className="card" style={{ background: 'var(--soft)', display: 'grid', gap: 10 }}>
              <p className="muted">
                {de
                  ? 'Noch keine öffentlichen Community-Quizze auf diesem Server — baue im Quiz-Editor dein eigenes Paket und starte sofort!'
                  : 'No community quizzes published on this instance yet — build and launch a custom pack right away in Creator Studio!'}
              </p>
              <button
                type="button"
                className="btn btn-accent btn-sm"
                style={{ justifySelf: 'start' }}
                onClick={() => setTab('studio')}
              >
                {de ? 'Zum Quiz-Editor' : 'Open Creator Studio'}
              </button>
            </div>
          ) : (
            <div className="grid-3">
              {communityQuizzes.map((cq) => (
                <article key={cq.id} className="v62-game-card">
                  <h3>{cq.title}</h3>
                  <p className="muted" style={{ fontSize: '0.84rem', flex: 1 }}>
                    {cq.description}
                  </p>
                  <div className="muted" style={{ fontSize: '0.78rem' }}>
                    {cq.count} Q · by {cq.authorName}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
