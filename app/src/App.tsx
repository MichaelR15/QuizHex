import React, { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import type {
  ActiveGameLaunch,
  ChatMessage,
  GameModeId,
  MatchSummary,
  PartyMember,
  PartyState,
  PlayerProfile,
  ReactionBurst,
  RouteId,
  ToastItem,
} from './types';
import { CONQUEST_MAPS, CURATED_MODES, FRAMES, REACTIONS } from './data/catalog';
import { AppShell } from './components/AppShell';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ToastStack } from './components/ToastStack';
import { FloatingReactions } from './components/FloatingReactions';
import { AmbientHexStage } from './components/AmbientHexStage';
import { HomeView } from './views/HomeView';
import { GamesView } from './views/GamesView';
import { PartyLobbyView } from './views/PartyLobbyView';
import { LibraryView } from './views/LibraryView';
import { ProfileView } from './views/ProfileView';
import { GameStageView } from './views/GameStageView';
import { sfx } from './lib/sfx';

const PROFILE_KEY = 'qh:v70:profile';
const VOTABLE_IDS = CURATED_MODES.filter((m) => m.votable).map((m) => m.id);
const BOT_POOL: { name: string; avatar: string; frameId: string; quips: string[] }[] = [
  { name: 'Nova Bot', avatar: '👾', frameId: 'cyber-cyan', quips: ['Let’s play Hex Conquest!', 'Party Mix is chaos, I’m in 🔥', 'Lock it in!'] },
  { name: 'Blitz Bot', avatar: '⚡', frameId: 'gold-crown', quips: ['Ready to roll!', 'Auction time? 👑', 'Good luck everyone!'] },
  { name: 'Cleo Bot', avatar: '🦉', frameId: 'prism-legend', quips: ['Interactive Arena please 🎯', 'No mercy on the flags!', 'Who’s winning this round?'] },
  { name: 'Rune Bot', avatar: '🦊', frameId: 'crimson-blaze', quips: ['Let the roulette decide!', 'Bring on Hex Royale ❤️', 'Let’s gooo!'] },
];

const DEFAULT_PROFILE: PlayerProfile = {
  name: 'Player',
  avatar: '🦊',
  frameId: 'arcade-violet',
  title: 'Party Legend',
  coins: 250,
  xp: 120,
  gamesPlayed: 0,
  wins: 0,
  totalCorrect: 0,
  totalAnswered: 0,
  recentAccuracy: [],
  unlockedFrames: ['arcade-violet'],
  favouritePacks: ['mixed', 'world-flags'],
  lang: 'en',
  theme: 'arcade',
  customBg: '#16112d',
  customAccent: '#ec4899',
  sfxEnabled: true,
  reducedMotion: false,
  defaultTimer: 20,
};

function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function randomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function buildBallot(
  stage: 'mode' | 'map',
  votes: Record<string, string>,
  players: PartyMember[],
  meId: string,
  round: number,
  mode: GameModeId | null = null,
  lastTie: string[] | null = null
) {
  const ids = stage === 'mode' ? VOTABLE_IDS : CONQUEST_MAPS.map((m) => m.id);
  const options = ids.map((id) => {
    const voters = players
      .filter((p) => votes[p.id] === id)
      .map((p) => ({ name: p.name, avatar: p.avatar }));
    return { id, count: voters.length, voters };
  });
  const cast = players.filter((p) => ids.includes(votes[p.id])).length;
  return {
    stage,
    round,
    mode,
    map: null,
    lastTie,
    lastWinner: null,
    options,
    mine: ids.includes(votes[meId]) ? votes[meId] : null,
    cast,
    total: players.length,
    canLock: players.length >= 2 && cast === players.length,
  };
}

export const App: React.FC = () => {
  const [profile, setProfile] = useState<PlayerProfile>(loadProfile);
  const [route, setRoute] = useState<RouteId>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [reactions, setReactions] = useState<ReactionBurst[]>([]);
  const [party, setParty] = useState<PartyState | null>(null);
  const [partyVotes, setPartyVotes] = useState<Record<string, string>>({});
  const [activeGame, setActiveGame] = useState<ActiveGameLaunch | null>(null);
  const [soloChat, setSoloChat] = useState<ChatMessage[]>([]);

  // Persist profile & sync theme + audio
  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {}
    sfx.enabled = profile.sfxEnabled;
    const root = document.documentElement;
    root.dataset.theme = profile.theme;
    if (profile.theme === 'custom') {
      root.style.setProperty('--bg-0', profile.customBg);
      root.style.setProperty('--accent', profile.customAccent);
    } else {
      root.style.removeProperty('--bg-0');
      root.style.removeProperty('--accent');
    }
  }, [profile]);

  const toast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const triggerReaction = useCallback((name: string, emoji: string) => {
    const burst: ReactionBurst = {
      id: Math.random().toString(36).slice(2, 10),
      name,
      emoji,
      at: Date.now(),
      x: 16 + Math.random() * 68,
    };
    setReactions((prev) => [...prev.slice(-14), burst]);
    setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== burst.id));
    }, 2200);
  }, []);

  const updateProfile = (patch: Partial<PlayerProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  // Party Creation & Live Bot Interaction
  const createParty = (initialPack = 'mixed') => {
    const me: PartyMember = {
      id: 'me',
      name: profile.name,
      avatar: profile.avatar,
      frameId: profile.frameId,
      isMe: true,
      host: true,
      connected: true,
    };
    const votes: Record<string, string> = {};
    const newParty: PartyState = {
      code: randomCode(),
      visibility: 'private',
      host: true,
      players: [me],
      selectedPack: initialPack,
      ballot: buildBallot('mode', votes, [me], 'me', 0),
      chat: [
        {
          id: 'sys-1',
          name: 'QuizHex',
          avatar: '⬡',
          text: 'Party room created! Add a Bot Friend or share the code to start voting.',
          at: Date.now(),
          isMe: false,
          system: true,
        },
      ],
      reactions: [],
      isLocalSim: true,
    };
    setPartyVotes(votes);
    setParty(newParty);
    setRoute('party');
    toast(`Party room ${newParty.code} is live!`, 'success');
  };

  const addBotToParty = () => {
    if (!party) return;
    const nextBot = BOT_POOL.find((b) => !party.players.some((p) => p.name === b.name));
    if (!nextBot) {
      toast('All bot friends are already in the room!');
      return;
    }
    const botMember: PartyMember = {
      id: `bot-${Date.now()}`,
      name: nextBot.name,
      avatar: nextBot.avatar,
      frameId: nextBot.frameId,
      isMe: false,
      host: false,
      isBot: true,
      connected: true,
    };
    const nextPlayers = [...party.players, botMember];
    const nextVotes = { ...partyVotes };

    // Bot casts a vote right away on the active stage!
    if (party.ballot.stage === 'mode' || party.ballot.stage === 'map') {
      const pool = party.ballot.stage === 'mode' ? VOTABLE_IDS : CONQUEST_MAPS.map((m) => m.id);
      nextVotes[botMember.id] = pool[Math.floor(Math.random() * pool.length)];
    }

    const quip = nextBot.quips[Math.floor(Math.random() * nextBot.quips.length)];
    setPartyVotes(nextVotes);
    setParty((prev) =>
      prev
        ? {
            ...prev,
            players: nextPlayers,
            ballot:
              prev.ballot.stage === 'mode' || prev.ballot.stage === 'map'
                ? buildBallot(prev.ballot.stage, nextVotes, nextPlayers, 'me', prev.ballot.round, prev.ballot.mode)
                : prev.ballot,
            chat: [
              ...prev.chat,
              {
                id: Math.random().toString(36).slice(2),
                name: botMember.name,
                avatar: botMember.avatar,
                frameId: botMember.frameId,
                text: quip,
                at: Date.now(),
                isMe: false,
              },
            ],
          }
        : null
    );
    triggerReaction(botMember.name, REACTIONS[Math.floor(Math.random() * REACTIONS.length)]);
  };

  const castVote = (choiceId: string) => {
    if (!party || (party.ballot.stage !== 'mode' && party.ballot.stage !== 'map')) return;
    const nextVotes: Record<string, string> = { ...partyVotes, me: choiceId };
    // Ensure all bots also have a vote on this stage
    const pool = party.ballot.stage === 'mode' ? VOTABLE_IDS : CONQUEST_MAPS.map((m) => m.id);
    party.players.forEach((p) => {
      if (p.isBot && !nextVotes[p.id]) {
        nextVotes[p.id] = pool[Math.floor(Math.random() * pool.length)];
      }
    });
    setPartyVotes(nextVotes);
    setParty((prev) =>
      prev
        ? {
            ...prev,
            ballot: buildBallot(
              prev.ballot.stage as 'mode' | 'map',
              nextVotes,
              prev.players,
              'me',
              prev.ballot.round,
              prev.ballot.mode
            ),
          }
        : null
    );
  };

  const lockVote = async (): Promise<string | null> => {
    if (!party) return null;
    const opts = party.ballot.options;
    const max = Math.max(...opts.map((o) => o.count));
    const tied = opts.filter((o) => o.count === max).map((o) => o.id);
    const winner = tied[Math.floor(Math.random() * tied.length)];

    const clearedVotes: Record<string, string> = {};
    if (party.ballot.stage === 'mode') {
      if (winner === 'conquest') {
        // Auto-vote bots on the map stage
        party.players.forEach((p) => {
          if (p.isBot) {
            clearedVotes[p.id] = CONQUEST_MAPS[Math.floor(Math.random() * CONQUEST_MAPS.length)].id;
          }
        });
        setPartyVotes(clearedVotes);
        setParty((prev) =>
          prev
            ? {
                ...prev,
                ballot: buildBallot(
                  'map',
                  clearedVotes,
                  prev.players,
                  'me',
                  prev.ballot.round + 1,
                  'conquest',
                  tied.length > 1 ? tied : null
                ),
              }
            : null
        );
      } else {
        setPartyVotes({});
        setParty((prev) =>
          prev
            ? {
                ...prev,
                ballot: {
                  ...prev.ballot,
                  stage: 'ready',
                  mode: winner as GameModeId,
                  lastTie: tied.length > 1 ? tied : null,
                  lastWinner: winner,
                },
              }
            : null
        );
      }
    } else if (party.ballot.stage === 'map') {
      setPartyVotes({});
      setParty((prev) =>
        prev
          ? {
              ...prev,
              ballot: {
                ...prev.ballot,
                stage: 'ready',
                map: winner,
                lastTie: tied.length > 1 ? tied : null,
                lastWinner: winner,
              },
            }
          : null
      );
    }
    return winner;
  };

  const resetVote = () => {
    if (!party) return;
    const nextVotes: Record<string, string> = {};
    party.players.forEach((p) => {
      if (p.isBot) nextVotes[p.id] = VOTABLE_IDS[Math.floor(Math.random() * VOTABLE_IDS.length)];
    });
    setPartyVotes(nextVotes);
    setParty((prev) =>
      prev
        ? {
            ...prev,
            ballot: buildBallot('mode', nextVotes, prev.players, 'me', prev.ballot.round + 1),
          }
        : null
    );
    toast('Started a fresh vote!');
  };

  const sendChat = (text: string) => {
    const msg: ChatMessage = {
      id: Math.random().toString(36).slice(2),
      name: profile.name,
      avatar: profile.avatar,
      frameId: profile.frameId,
      text,
      at: Date.now(),
      isMe: true,
    };
    if (party) {
      setParty((prev) => (prev ? { ...prev, chat: [...prev.chat.slice(-59), msg] } : null));
    } else {
      setSoloChat((prev) => [...prev.slice(-59), msg]);
    }
  };

  const launchMode = (mode: GameModeId, packId = 'mixed', fromParty = false, mapId?: string) => {
    const players: PartyMember[] = fromParty && party
      ? party.players
      : [
          {
            id: 'me',
            name: profile.name,
            avatar: profile.avatar,
            frameId: profile.frameId,
            isMe: true,
            host: true,
            connected: true,
          },
        ];
    setActiveGame({
      instanceId: Date.now(),
      mode,
      packId,
      mapId: mapId || 'kingdom',
      players,
      fromParty,
      rounds: mode === 'daily' ? 6 : 5,
      timerSeconds: profile.defaultTimer,
    });
  };

  const handleFinishMatch = (summary: MatchSummary) => {
    const acc = summary.total > 0 ? Math.round((summary.correct / summary.total) * 100) : 0;
    setProfile((prev) => ({
      ...prev,
      coins: prev.coins + summary.coinsEarned,
      xp: prev.xp + summary.xpEarned,
      gamesPlayed: prev.gamesPlayed + 1,
      wins: prev.wins + (summary.won ? 1 : 0),
      totalCorrect: prev.totalCorrect + summary.correct,
      totalAnswered: prev.totalAnswered + summary.total,
      recentAccuracy: [...prev.recentAccuracy, acc].slice(-8),
    }));
  };

  const handleBuyOrEquipFrame = (frameId: string) => {
    const frame = FRAMES.find((f) => f.id === frameId);
    if (!frame) return;
    if (profile.unlockedFrames.includes(frameId)) {
      sfx.click();
      updateProfile({ frameId });
      toast(`Equipped ${frame.name}!`, 'success');
      return;
    }
    if (profile.coins < frame.cost) {
      sfx.wrong();
      toast('Not enough Hex Coins yet — play a match to earn more!', 'error');
      return;
    }
    sfx.winnerFanfare();
    updateProfile({
      coins: profile.coins - frame.cost,
      unlockedFrames: [...profile.unlockedFrames, frameId],
      frameId,
    });
    toast(`Unlocked & equipped ${frame.name}!`, 'success');
  };

  return (
    <MotionConfig reducedMotion={profile.reducedMotion ? 'always' : 'user'}>
      <AmbientHexStage />
      <FloatingReactions reactions={reactions} />
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      {activeGame ? (
        <GameStageView
          key={activeGame.instanceId}
          launch={activeGame}
          chatMessages={party ? party.chat : soloChat}
          onSendChat={sendChat}
          onReact={(emoji) => triggerReaction(profile.name, emoji)}
          onFinishMatch={handleFinishMatch}
          onExitToParty={() => {
            setActiveGame(null);
            setRoute('party');
            if (party) resetVote();
          }}
          onExitHome={() => {
            setActiveGame(null);
            setRoute('home');
          }}
          onPlayAgain={() => setActiveGame({ ...activeGame, instanceId: Date.now() })}
        />
      ) : (
        <AppShell
          route={route}
          onNavigate={setRoute}
          profile={profile}
          partyCode={party?.code}
          partyCount={party?.players.length}
          onToggleSfx={() => updateProfile({ sfxEnabled: !profile.sfxEnabled })}
          onOpenSettings={() => setSettingsOpen(true)}
        >
          {route === 'home' && (
            <HomeView
              profile={profile}
              onStartParty={() => createParty('mixed')}
              onJoinCode={(code) => {
                if (party && party.code === code) {
                  setRoute('party');
                } else {
                  toast(`Room ${code} not found — hosting a fresh party instead!`, 'info');
                  createParty('mixed');
                }
              }}
              onQuickLaunch={(m) => launchMode(m, 'mixed', false)}
              onNavigate={setRoute}
            />
          )}

          {route === 'games' && (
            <GamesView
              onLaunchMode={(m) => launchMode(m, 'mixed', false)}
              onStartPartyVote={() => (party ? setRoute('party') : createParty('mixed'))}
            />
          )}

          {route === 'party' && (
            <PartyLobbyView
              party={party}
              onCreateParty={() => createParty('mixed')}
              onLeaveParty={() => {
                setParty(null);
                toast('Left the party room.');
              }}
              onAddBot={addBotToParty}
              onToggleVisibility={() =>
                setParty((prev) =>
                  prev
                    ? { ...prev, visibility: prev.visibility === 'public' ? 'private' : 'public' }
                    : null
                )
              }
              onVote={castVote}
              onLockVote={lockVote}
              onResetVote={resetVote}
              onSelectPack={(packId) =>
                setParty((prev) => (prev ? { ...prev, selectedPack: packId } : null))
              }
              onLaunchVotedGame={() => {
                if (!party?.ballot.mode) return;
                launchMode(
                  party.ballot.mode,
                  party.selectedPack,
                  true,
                  party.ballot.map || 'kingdom'
                );
              }}
              onSendChat={sendChat}
              onReact={(emoji) => triggerReaction(profile.name, emoji)}
              onCopyInvite={() => {
                if (!party) return;
                navigator.clipboard?.writeText(`${window.location.origin}/app/?join=${party.code}`).catch(() => {});
                toast(`Copied invite link for room ${party.code}!`, 'success');
              }}
            />
          )}

          {route === 'library' && (
            <LibraryView
              profile={profile}
              onToggleFavourite={(packId) => {
                const exists = profile.favouritePacks.includes(packId);
                updateProfile({
                  favouritePacks: exists
                    ? profile.favouritePacks.filter((x) => x !== packId)
                    : [...profile.favouritePacks, packId],
                });
              }}
              onPlayPack={(packId) => launchMode('classic', packId, false)}
              onHostPackInParty={(packId) => {
                if (party) {
                  setParty((prev) => (prev ? { ...prev, selectedPack: packId } : null));
                  setRoute('party');
                  toast('Loaded pack into your party!', 'success');
                } else {
                  createParty(packId);
                }
              }}
            />
          )}

          {route === 'profile' && (
            <ProfileView
              profile={profile}
              onUpdate={updateProfile}
              onBuyOrEquipFrame={handleBuyOrEquipFrame}
            />
          )}
        </AppShell>
      )}

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        profile={profile}
        onUpdate={updateProfile}
      />
    </MotionConfig>
  );
};
