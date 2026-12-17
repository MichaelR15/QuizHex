export type ThemeId =
  | 'arcade'
  | 'midnight'
  | 'sunset'
  | 'deepsea'
  | 'candypop'
  | 'daybreak'
  | 'custom';

export type RouteId = 'home' | 'games' | 'party' | 'library' | 'profile';

export type GamePillarId = 'classic' | 'conquest' | 'arcade' | 'interactive' | 'daily';

export type ArcadeSubMode = 'royale' | 'duel' | 'showdown' | 'auction' | 'mix';

export type GameModeId =
  | 'classic'
  | 'conquest'
  | 'royale'
  | 'duel'
  | 'showdown'
  | 'auction'
  | 'mix'
  | 'interactive'
  | 'daily'
  | 'solo';

export interface CosmeticFrame {
  id: string;
  name: string;
  cost: number;
  ring: string;
  glow: string;
}

export interface PlayerProfile {
  name: string;
  avatar: string;
  frameId: string;
  title: string;
  coins: number;
  xp: number;
  gamesPlayed: number;
  wins: number;
  totalCorrect: number;
  totalAnswered: number;
  recentAccuracy: number[];
  unlockedFrames: string[];
  favouritePacks: string[];
  lang: 'en' | 'de';
  theme: ThemeId;
  customBg: string;
  customAccent: string;
  sfxEnabled: boolean;
  reducedMotion: boolean;
  defaultTimer: number;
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
  frameId?: string;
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
  id: string;
  name: string;
  avatar: string;
  frameId: string;
  isMe: boolean;
  host: boolean;
  isBot?: boolean;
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
  mode: GameModeId | null;
  map: string | null;
  lastTie: string[] | null;
  lastWinner: string | null;
  options: BallotOptionView[];
  mine: string | null;
  cast: number;
  total: number;
  canLock: boolean;
}

export interface PartyState {
  code: string;
  visibility: 'private' | 'public';
  host: boolean;
  players: PartyMember[];
  ballot: PartyBallot;
  selectedPack: string;
  chat: ChatMessage[];
  reactions: ReactionBurst[];
  isLocalSim?: boolean;
}

export interface QuizQuestion {
  id: string;
  pack: string;
  category: string;
  text: string;
  flagCode?: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface InteractiveQuestion {
  id: string;
  format: 'pin' | 'estimate' | 'higher-lower' | 'odd-one-out' | 'flag-sprint';
  prompt: string;
  // pin
  targetLat?: number;
  targetLng?: number;
  targetLabel?: string;
  // estimate
  unit?: string;
  min?: number;
  max?: number;
  answerNumber?: number;
  tolerance?: number;
  // choice formats
  flagCode?: string;
  options?: string[];
  correct?: number;
  detail: string;
}

export interface ActiveGameLaunch {
  instanceId: number;
  mode: GameModeId;
  packId: string;
  mapId?: string;
  players: PartyMember[];
  fromParty?: boolean;
  rounds?: number;
  timerSeconds?: number;
}

export interface MatchSummary {
  mode: GameModeId;
  won: boolean;
  score: number;
  correct: number;
  total: number;
  coinsEarned: number;
  xpEarned: number;
  standings: { name: string; avatar: string; frameId: string; score: number; isMe?: boolean; badge?: string }[];
  review: { prompt: string; chosen: string; answer: string; correct: boolean; note?: string }[];
}
