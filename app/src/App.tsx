import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActiveGameLaunch,
  GameModeId,
  MatchSummary,
  OfficialPackMeta,
  PartySession,
  PlayerProfile,
  ReactionBurst,
  RouteId,
  ServerAccountStatus,
  ThemeId,
  ToastItem,
} from './types';
import { isPaletteDark, preloadAllArt, resolvePalette } from './lib/artRecolor';
import { FALLBACK_PACKS } from './data/catalog';
import { accountApi, experienceApi, hubApi } from './lib/apiClient';
import { sfx } from './lib/sfx';
import { AppShell } from './components/AppShell';
import { SettingsDrawer } from './components/SettingsDrawer';
import { FloatingReactions } from './components/FloatingReactions';
import { ToastStack } from './components/ToastStack';
import { HomeView } from './views/HomeView';
import { GamesView, type GuidedWorldId } from './views/GamesView';
import { PartyLobbyView } from './views/PartyLobbyView';
import { LibraryView } from './views/LibraryView';
import { ProfileView } from './views/ProfileView';
import { GameStageView } from './views/GameStageView';

const PROFILE_STORAGE_KEY = 'quizhex-v70-profile';

const DEFAULT_PROFILE: PlayerProfile = {
  name: 'Roller',
  avatar: '😎',
  avatarCosmeticId: 'avatar-hex',
  frameId: 'frame-none',
  victoryId: 'victory-none',
  title: 'Tabletop Explorer',
  country: 'GB',
  bio: '',
  coins: 120,
  xp: 240,
  dailyStreak: 1,
  lastDailyClaimDate: null,
  gamesPlayed: 3,
  wins: 2,
  totalCorrect: 24,
  totalAnswered: 30,
  recentAccuracy: [70, 80, 90],
  ownedCosmetics: ['avatar-hex', 'frame-none', 'victory-none'],
  favouritePacks: ['mixed', 'world-flags', 'british-railways', 'f1'],
  customQuizzes: [],
  lang: 'en',
  theme: 'sunset',
  customBg: '#1e1936',
  customAccent: '#d95b43',
  sfxEnabled: true,
  reducedMotion: false,
  defaultTimer: 20,
};

function loadStoredProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw);
    const validThemes: ThemeId[] = [
      'sunset',
      'midnight',
      'daybreak',
      'forest',
      'deepsea',
      'candypop',
      'custom',
    ];
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      theme: validThemes.includes(parsed.theme) ? parsed.theme : 'sunset',
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export const App: React.FC = () => {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadStoredProfile());
  const [route, setRoute] = useState<RouteId>('home');
  const [guidedWorld, setGuidedWorld] = useState<GuidedWorldId | null>(null);
  const [packs, setPacks] = useState<OfficialPackMeta[]>(FALLBACK_PACKS);
  const [accountStatus, setAccountStatus] = useState<ServerAccountStatus>({
    configured: false,
    signedIn: false,
  });
  const [party, setParty] = useState<PartySession | null>(null);
  const [activeGame, setActiveGame] = useState<ActiveGameLaunch | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [floatingReactions, setFloatingReactions] = useState<ReactionBurst[]>([]);
  const seenReactionIdsRef = useRef<Set<string>>(new Set());
  const lastJoinedPartyGameRef = useRef<string>('');

  const addToast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const updateProfile = useCallback((patch: Partial<PlayerProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  // Sync SFX enable flag
  useEffect(() => {
    sfx.enabled = profile.sfxEnabled;
  }, [profile.sfxEnabled]);

  // Apply V62 Tabletop CSS Custom Properties to document.documentElement
  const palette = useMemo(
    () => resolvePalette(profile.theme, profile.customBg, profile.customAccent),
    [profile.theme, profile.customBg, profile.customAccent]
  );
  const paletteKey = useMemo(
    () =>
      profile.theme === 'custom'
        ? `custom:${profile.customBg}:${profile.customAccent}`
        : profile.theme,
    [profile.theme, profile.customBg, profile.customAccent]
  );

  useEffect(() => {
    preloadAllArt();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('color-scheme', isPaletteDark(palette) ? 'dark' : 'light');
    root.style.setProperty('--paper', palette.bg);
    root.style.setProperty('--white', palette.panel);
    root.style.setProperty('--ink', palette.ink);
    root.style.setProperty('--muted', palette.muted);
    root.style.setProperty('--line', palette.line);
    root.style.setProperty('--green', palette.accent);
    root.style.setProperty('--soft', palette.soft);
    root.style.setProperty('--control', palette.control);
    root.style.setProperty('--button-text', palette.buttonText);
    root.style.setProperty('--stage-a', palette.stage[0]);
    root.style.setProperty('--stage-b', palette.stage[1]);
    root.style.setProperty('--stage-c', palette.stage[2]);
    root.style.setProperty('--edge', palette.edge);
    root.style.setProperty('--halo', palette.halo);
    root.style.setProperty('--spark', palette.spark);
    root.style.setProperty('--map-a', palette.map[0]);
    root.style.setProperty('--map-b', palette.map[1]);
    root.style.setProperty('--map-c', palette.map[2]);
  }, [palette]);

  // Load all 41 official packs + check Discord account status on mount
  useEffect(() => {
    experienceApi
      .packs()
      .then((res) => {
        if (Array.isArray(res.packs) && res.packs.length > 0) {
          setPacks(res.packs);
        }
      })
      .catch(() => {});

    accountApi
      .get()
      .then((res) => {
        if (res.profile) {
          setAccountStatus({
            configured: res.configured,
            signedIn: true,
            displayName: res.profile.displayName,
            discordAvatar: res.profile.discordAvatar,
            publicId: res.profile.publicId,
            isPublic: res.profile.public,
            level: res.profile.stats?.level,
          });
          updateProfile({ name: res.profile.displayName || profile.name });
        } else {
          setAccountStatus({ configured: !!res.configured, signedIn: false });
        }
      })
      .catch(() => {});
  }, []);

  // Launch any game mode with a stable instanceId (prevents Podium remount bug!)
  const launchGame = useCallback((cfg: Omit<ActiveGameLaunch, 'instanceId'>) => {
    setActiveGame({
      ...cfg,
      instanceId: Date.now() + Math.floor(Math.random() * 1000),
    });
  }, []);

  // Poll active Party state when not inside a fullscreen game stage
  useEffect(() => {
    if (!party?.code || !party?.token || activeGame) return;
    const id = setInterval(async () => {
      try {
        const res = await hubApi.partyState(party.code, party.token);
        const st = res.state;
        setParty((prev) =>
          prev ? { ...prev, ...st, token: prev.token, selectedPack: prev.selectedPack } : null
        );

        // Trigger new floating crowd reactions
        if (Array.isArray(st.reactions)) {
          const fresh: ReactionBurst[] = [];
          for (const rx of st.reactions) {
            if (!seenReactionIdsRef.current.has(rx.id)) {
              seenReactionIdsRef.current.add(rx.id);
              fresh.push(rx);
            }
          }
          if (fresh.length) {
            setFloatingReactions((prev) => [...prev, ...fresh]);
            setTimeout(() => {
              const ids = new Set(fresh.map((f) => f.id));
              setFloatingReactions((prev) => prev.filter((x) => !ids.has(x.id)));
            }, 2400);
          }
        }

        // Seamless auto-join for non-host party members when host launches a game!
        if (st.game?.code && !st.host) {
          const gameKey = `${st.game.kind}:${st.game.code}`;
          if (lastJoinedPartyGameRef.current !== gameKey) {
            lastJoinedPartyGameRef.current = gameKey;
            const mode = (st.game.mode || st.game.kind) as GameModeId;
            launchGame({
              mode,
              packId: 'mixed',
              mapId: st.game.map || undefined,
              joinCode: st.game.code,
              fromParty: true,
            });
          }
        }
      } catch {}
    }, 2000);
    return () => clearInterval(id);
  }, [party?.code, party?.token, activeGame, launchGame]);

  const handleCreateParty = async (visibility: 'private' | 'public', withBots = 0) => {
    try {
      const res = await hubApi.partyCreate(profile.name, profile.avatar, visibility, true);
      let latestState = res.state;
      if (withBots > 0) {
        for (let i = 0; i < withBots; i++) {
          const bRes = await hubApi.partyAddBot(res.state.code, res.token);
          latestState = bRes.state;
        }
      }
      setParty({
        ...latestState,
        token: res.token,
        selectedPack: 'mixed',
      });
      setRoute('party');
      addToast(`Party P-${res.state.code} ready!`, 'success');
    } catch (e: any) {
      addToast(e.message || 'Could not create Party room', 'error');
    }
  };

  const handleJoinPartyCode = async (rawCode: string) => {
    const clean = rawCode.replace(/^P-?/i, '').trim().toUpperCase();
    try {
      const res = await hubApi.partyJoin(clean, profile.name, profile.avatar);
      setParty({
        ...res.state,
        token: res.token,
        selectedPack: 'mixed',
      });
      setRoute('party');
      addToast(`Joined Party P-${res.state.code}!`, 'success');
    } catch (e: any) {
      addToast(e.message || 'Could not join Party', 'error');
    }
  };

  const handleJoinAnyPin = async (
    rawPin: string,
    opts: { password?: string; spectator?: boolean }
  ) => {
    try {
      const resolved = await hubApi.resolveCode(rawPin);
      if (resolved.kind === 'party') {
        await handleJoinPartyCode(resolved.code);
        return;
      }
      if (resolved.kind === 'challenge') {
        launchGame({
          mode: 'challenge',
          packId: 'mixed',
          challengeCode: resolved.code,
        });
        return;
      }
      if (resolved.kind === 'conquest') {
        launchGame({
          mode: 'conquest',
          packId: 'mixed',
          joinCode: resolved.code,
        });
        return;
      }
      if (resolved.kind === 'interactive') {
        launchGame({
          mode: 'interactive',
          packId: 'mixed',
          joinCode: resolved.code,
        });
        return;
      }
      if (resolved.kind === 'arcade') {
        launchGame({
          mode: 'royale',
          packId: 'mixed',
          joinCode: resolved.code,
        });
        return;
      }
      launchGame({
        mode: 'classic',
        packId: 'mixed',
        joinCode: resolved.code,
        roomPassword: opts.password,
        asSpectator: opts.spectator,
      });
    } catch (e: any) {
      addToast(e.message || 'Check the 6-character room code', 'error');
    }
  };

  const handleRecordSummary = useCallback((summary: MatchSummary) => {
    const acc =
      summary.total > 0 ? Math.min(100, Math.round((summary.correct / summary.total) * 100)) : 0;
    setProfile((prev) => {
      const next: PlayerProfile = {
        ...prev,
        coins: prev.coins + summary.coinsEarned,
        xp: prev.xp + summary.xpEarned,
        gamesPlayed: prev.gamesPlayed + 1,
        wins: prev.wins + (summary.won ? 1 : 0),
        totalCorrect: prev.totalCorrect + summary.correct,
        totalAnswered: prev.totalAnswered + summary.total,
        recentAccuracy: [...prev.recentAccuracy.slice(-7), acc],
      };
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  return (
    <>
      {activeGame ? (
        <GameStageView
          key={activeGame.instanceId}
          launch={activeGame}
          profile={profile}
          palette={palette}
          paletteKey={paletteKey}
          onExit={() => setActiveGame(null)}
          onReturnToParty={
            party
              ? async () => {
                  if (party.host) {
                    try {
                      const res = await hubApi.partyBallotReset(party.code, party.token);
                      setParty((prev) => (prev ? { ...prev, ...res.state } : null));
                    } catch {}
                  }
                  setActiveGame(null);
                  setRoute('party');
                }
              : undefined
          }
          onRematch={() =>
            launchGame({
              ...activeGame,
              joinCode: undefined,
              existingToken: undefined,
            })
          }
          onRecordSummary={handleRecordSummary}
          onToast={addToast}
        />
      ) : (
        <AppShell
          route={route}
          onNavigate={setRoute}
          profile={profile}
          palette={palette}
          partyCode={party?.code || null}
          partyCount={party?.players.length}
          onSelectTheme={(theme) => updateProfile({ theme })}
          onOpenSettings={() => setSettingsOpen(true)}
        >
          {route === 'home' && (
            <HomeView
              profile={profile}
              palette={palette}
              paletteKey={paletteKey}
              packs={packs}
              onNavigate={setRoute}
              onOpenGuidedWorld={(w) => {
                setGuidedWorld(w);
                setRoute('games');
              }}
              onJoinPin={handleJoinAnyPin}
              onCreateParty={(vis) => handleCreateParty(vis, 0)}
              onLaunchGame={launchGame}
            />
          )}

          {route === 'games' && (
            <GamesView
              profile={profile}
              palette={palette}
              paletteKey={paletteKey}
              packs={packs}
              initialWorld={guidedWorld}
              onClearInitialWorld={() => setGuidedWorld(null)}
              onStartPartyFlow={() => handleCreateParty('private', 0)}
              onLaunchGame={launchGame}
              onToast={addToast}
            />
          )}

          {route === 'party' && (
            <PartyLobbyView
              profile={profile}
              palette={palette}
              paletteKey={paletteKey}
              packs={packs}
              party={party}
              onPartyChange={setParty}
              onCreateParty={handleCreateParty}
              onJoinPartyCode={handleJoinPartyCode}
              onToast={addToast}
              onLaunchGame={launchGame}
            />
          )}

          {route === 'library' && (
            <LibraryView
              profile={profile}
              palette={palette}
              paletteKey={paletteKey}
              packs={packs}
              hasParty={!!party}
              onToggleFavourite={(packId) => {
                const exists = profile.favouritePacks.includes(packId);
                updateProfile({
                  favouritePacks: exists
                    ? profile.favouritePacks.filter((x) => x !== packId)
                    : [...profile.favouritePacks, packId],
                });
              }}
              onSelectPartyPack={(packId) => {
                if (!party) return;
                setParty({ ...party, selectedPack: packId });
                setRoute('party');
                addToast(`Selected ${packId} for Party!`, 'success');
              }}
              onSaveCustomQuizzes={(customQuizzes) => updateProfile({ customQuizzes })}
              onLaunchGame={launchGame}
              onToast={addToast}
            />
          )}

          {route === 'profile' && (
            <ProfileView
              profile={profile}
              accountStatus={accountStatus}
              palette={palette}
              paletteKey={paletteKey}
              onUpdateProfile={updateProfile}
              onToast={addToast}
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

      <FloatingReactions reactions={floatingReactions} />
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
};
