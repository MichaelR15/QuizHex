export type ThemeId =
  | 'sunset'
  | 'midnight'
  | 'daybreak'
  | 'forest'
  | 'deepsea'
  | 'candypop'
  | 'custom';

export type RouteId = 'home' | 'games' | 'library' | 'party' | 'profile';

export type GameModeId =
  | 'classic'
  | 'conquest'
  | 'royale'
  | 'duel'
  | 'jackpot'
  | 'showdown'
  | 'auction'
  | 'mix'
  | 'ghost'
  | 'tournament'
  | 'interactive'
  | 'daily'
  | 'practice'
  | 'challenge';

export type ArcadeSubMode =
  | 'royale'
  | 'duel'
  | 'jackpot'
  | 'showdown'
  | 'auction'
  | 'mix'
  | 'ghost'
  | 'tournament';

export type InteractiveFormatId =
  | 'mixed'
  | 'pin'
  | 'location'
  | 'circuit'
  | 'image'
  | 'clues'
  | 'higher'
  | 'odd'
  | 'mistake'
  | 'closest'
  | 'route'
  | 'diagram';

export type InteractivePackId = 'mixed' | 'geography' | 'f1' | 'science' | 'logic' | 'transport';

export interface CosmeticItem {
  id: string;
  slot: 'avatar' | 'frame' | 'victory';
  name: string;
  deName: string;
  cost: number | null;
  ring?: string;
  badgeIcon?: string;
}

export interface OfficialPackMeta {
  id: string;
  code: string;
  title: string;
  deTitle: string;
  description: string;
  deDescription: string;
  group: 'featured' | 'geography' | 'cities' | 'sports' | 'transport' | 'science' | 'culture';
  sample?: { en: string; de: string; options: number }[];
}

export interface CustomQuizQuestionDraft {
  text: string;
  deText: string;
  options: [string, string, string, string];
  deOptions: [string, string, string, string];
  explanation?: string;
}

export interface CustomQuizDraft {
  id: string;
  title: string;
  description: string;
  questions: CustomQuizQuestionDraft[];
  updatedAt: number;
}

export interface PlayerProfile {
  name: string;
  avatar: string;
  avatarCosmeticId: string;
  frameId: string;
  victoryId: string;
  title: string;
  country: string;
  bio: string;
  coins: number;
  xp: number;
  dailyStreak: number;
  lastDailyClaimDate: string | null;
  gamesPlayed: number;
  wins: number;
  totalCorrect: number;
  totalAnswered: number;
  recentAccuracy: number[];
  ownedCosmetics: string[];
  favouritePacks: string[];
  customQuizzes: CustomQuizDraft[];
  lang: 'en' | 'de';
  theme: ThemeId;
  customBg: string;
  customAccent: string;
  sfxEnabled: boolean;
  reducedMotion: boolean;
  defaultTimer: number;
}

export interface ServerAccountStatus {
  configured: boolean;
  signedIn: boolean;
  displayName?: string;
  discordAvatar?: string | null;
  publicId?: string;
  isPublic?: boolean;
  level?: number;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export interface ChatMessage {
  id: string;
  name: string;
  avatar: string;
  text: string;
  at: number;
  isMe: boolean;
  system?: boolean;
}

export interface ReactionBurst {
  id: string;
  name: string;
  emoji: string;
  at: number;
  x?: number;
}

export interface PartyMember {
  name: string;
  avatar: string;
  bot?: boolean;
  isMe: boolean;
  host: boolean;
  connected: boolean;
}

export interface BallotOptionView {
  id: string;
  count: number;
  voters: { name: string; avatar: string }[];
}

export interface PartyBallot {
  stage: 'mode' | 'map' | 'ready' | 'launched';
  round: number;
  mode: string | null;
  map: string | null;
  lastTie: string[] | null;
  lastWinner: string | null;
  options: BallotOptionView[];
  mine: string | null;
  cast: number;
  total: number;
  canLock: boolean;
}

export interface PartyGameLink {
  kind: 'classic' | 'conquest' | 'arcade' | 'interactive';
  code: string;
  changed: number;
  mode?: string | null;
  map?: string | null;
}

export interface PartySession {
  code: string;
  token: string;
  visibility: 'private' | 'public';
  revision: number;
  host: boolean;
  players: PartyMember[];
  ballot?: PartyBallot | null;
  game?: PartyGameLink | null;
  chat: ChatMessage[];
  reactions: ReactionBurst[];
  selectedPack: string;
}

export interface ActiveGameLaunch {
  instanceId: number;
  mode: GameModeId;
  packId: string;
  // Server room handoff (when joining by PIN or created by Party)
  joinCode?: string;
  existingToken?: string;
  roomPassword?: string;
  asSpectator?: boolean;
  solo?: boolean;
  fromParty?: boolean;
  partyBotCount?: number;
  // Classic options
  classicVisibility?: 'private' | 'public';
  classicApproval?: boolean;
  classicFormat?: 'classic' | 'blitz' | 'marathon' | 'endless';
  classicDuration?: number;
  classicPowers?: boolean;
  classicWager?: boolean;
  classicMystery?: boolean;
  customQuiz?: CustomQuizDraft;
  // Practice options
  practiceCount?: 10 | 20 | 30 | 40;
  practiceDifficulty?: 'mixed' | 'easy' | 'medium' | 'hard';
  practiceBlitz?: boolean;
  practiceEndless?: boolean;
  // Conquest options
  mapId?: string;
  conquestScale?: 2 | 3 | 4 | 5;
  conquestMode?: 'classic' | 'domination' | 'capital' | 'teams' | 'blitz' | 'survival';
  conquestTempo?: 'round' | 'rush' | 'turn';
  conquestBots?: number;
  conquestBotSkill?: 'easy' | 'medium' | 'hard';
  conquestRounds?: 5 | 10 | 15;
  conquestWorldRules?: boolean;
  conquestPowers?: boolean;
  conquestCampaign?: string;
  conquestCustomTiles?: [number, number][];
  // Arcade options
  arcadeRounds?: 5 | 8 | 10;
  arcadeSize?: 2 | 4 | 8;
  arcadeBots?: number;
  arcadeGhostRace?: boolean;
  arcadeGhostFreshSeed?: boolean;
  // Interactive Arena options
  interactivePack?: InteractivePackId;
  interactiveKind?: InteractiveFormatId;
  interactiveCount?: 5 | 10 | 15;
  interactiveBots?: number;
  // Async Friend Challenge
  challengeCode?: string;
}

export interface ConquestReplayPayload {
  initial: { id: string; owner: number | null; capital: number | null; removed: boolean }[];
  events: { type: 'capture' | 'remove'; tile: string; side?: number; previous?: number | null; at: number }[];
  tiles: { id: string; q: number; r: number; bonus?: boolean; special?: string | null }[];
  players: { name: string; side: number }[];
}

export interface MatchSummary {
  mode: GameModeId;
  packId?: string;
  roomCode?: string;
  won: boolean;
  score: number;
  correct: number;
  total: number;
  coinsEarned: number;
  xpEarned: number;
  canPublishGhost?: { code: string; token: string; pack: string };
  conquestReplay?: ConquestReplayPayload;
  standings: {
    name: string;
    avatar: string;
    frameId?: string;
    score: number;
    isMe?: boolean;
    badge?: string;
  }[];
  review: {
    prompt: string;
    chosen: string;
    answer: string;
    correct: boolean;
    note?: string;
  }[];
}
