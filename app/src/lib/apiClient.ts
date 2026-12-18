import type { OfficialPackMeta } from '../types';

async function requestJson<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || 'Unexpected response' };
  }
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

function postJson<T = any>(url: string, body: Record<string, any>): Promise<T> {
  return requestJson<T>(url, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── Experience API (41 Packs, Daily Quiz, Solo Practice, Leaderboards) ──
export const experienceApi = {
  packs: () => requestJson<{ packs: OfficialPackMeta[] }>('/api/experience?mode=packs'),
  daily: () =>
    requestJson<{
      date: string;
      questions: {
        kind: string;
        category: string;
        text: string;
        options: string[];
        de: { text: string; options: string[] };
      }[];
      completed: {
        date: string;
        correct: number;
        total: number;
        review: {
          text: string;
          deText: string;
          answer: string;
          chosen: string;
          correct: boolean;
          explanation?: string | null;
        }[];
      } | null;
      ranked: boolean;
      public: boolean;
    }>('/api/experience?mode=daily'),
  checkDaily: (date: string, index: number, choice: number) =>
    postJson<{
      index: number;
      correct: number;
      ok: boolean;
      explanation: string | null;
    }>('/api/experience', { action: 'dailyCheck', date, index, choice }),
  submitDaily: (date: string, answers: (number | null)[]) =>
    postJson<{
      result: {
        date: string;
        correct: number;
        total: number;
        review: {
          text: string;
          deText: string;
          answer: string;
          chosen: string;
          correct: boolean;
          explanation?: string | null;
        }[];
      };
      ranked: boolean;
    }>('/api/experience', { action: 'dailySubmit', date, answers }),
  practice: (pack: string, count: 10 | 20 | 30 | 40 = 10, difficulty = 'mixed') =>
    requestJson<{
      pack: string;
      questions: {
        kind: string;
        category: string;
        text: string;
        options: string[];
        de: { text: string; options: string[] };
        correct: number | number[];
        explanation?: string | null;
        deExplanation?: string | null;
      }[];
    }>(`/api/experience?mode=practice&pack=${encodeURIComponent(pack)}&count=${count}&difficulty=${difficulty}`),
  leaderboard: (period: 'all' | 'daily' | 'rated' | 'season' = 'all', country = '') =>
    requestJson<{
      rows: {
        id: string;
        name: string;
        country: string;
        avatar: string;
        score: number;
        games: number;
        wins: number;
      }[];
      period: string;
      date: string;
    }>(`/api/experience?mode=leaderboard&period=${period}${country ? `&country=${country}` : ''}`),
};

// ── Party, Voting, Room Code Resolver, Directory & Friend Challenges ───
export const hubApi = {
  call: <T = any>(body: Record<string, any>) => postJson<T>('/api/health?hub=1', body),
  resolveCode: (code: string) =>
    postJson<{
      kind: 'classic' | 'conquest' | 'party' | 'challenge' | 'arcade' | 'interactive';
      code: string;
    }>('/api/health?hub=1', { action: 'resolve', code }),
  directory: () =>
    requestJson<{
      rooms: {
        kind: 'classic' | 'conquest' | 'party';
        code: string;
        players: number;
        pack: string;
        phase: string;
        approval: boolean;
        passwordRequired: boolean;
        locked: boolean;
      }[];
    }>('/api/health?hub=1&action=directory'),
  partyCreate: (name: string, avatar = '😎', visibility: 'private' | 'public' = 'private', voting = true) =>
    postJson<{ token: string; state: any }>('/api/health?hub=1', {
      action: 'partyCreate',
      name,
      avatar,
      visibility,
      voting,
    }),
  partyJoin: (code: string, name: string, avatar = '😎') =>
    postJson<{ token: string; state: any }>('/api/health?hub=1', {
      action: 'partyJoin',
      code,
      name,
      avatar,
    }),
  partyState: (code: string, token: string) =>
    postJson<{ state: any }>('/api/health?hub=1', { action: 'partyState', code, token }),
  partyAddBot: (code: string, token: string) =>
    postJson<{ state: any }>('/api/health?hub=1', { action: 'partyAddBot', code, token }),
  partyEnableVoting: (code: string, token: string) =>
    postJson<{ state: any }>('/api/health?hub=1', { action: 'partyEnableVoting', code, token }),
  partyVote: (code: string, token: string, round: number, choice: string) =>
    postJson<{ state: any }>('/api/health?hub=1', { action: 'partyVote', code, token, round, choice }),
  partyBallotLock: (code: string, token: string, round: number) =>
    postJson<{ state: any }>('/api/health?hub=1', { action: 'partyBallotLock', code, token, round }),
  partyBallotReset: (code: string, token: string) =>
    postJson<{ state: any }>('/api/health?hub=1', { action: 'partyBallotReset', code, token }),
  partyChat: (code: string, token: string, text: string) =>
    postJson<{ state: any }>('/api/health?hub=1', { action: 'partyChat', code, token, text }),
  partyReact: (code: string, token: string, emoji: string) =>
    postJson<{ state: any }>('/api/health?hub=1', { action: 'partyReact', code, token, emoji }),
  partyGame: (
    code: string,
    token: string,
    round: number | undefined,
    game: { kind: string; mode?: string; map?: string; code: string } | null,
    gameToken?: string
  ) =>
    postJson<{ state: any }>('/api/health?hub=1', {
      action: 'partyGame',
      code,
      token,
      round,
      game,
      gameToken,
    }),
  partyLeave: (code: string, token: string) =>
    postJson<{ left: boolean }>('/api/health?hub=1', { action: 'partyLeave', code, token }),
  challengeCreate: (name: string, pack: string) =>
    postJson<{ state: any }>('/api/health?hub=1', { action: 'challengeCreate', name, pack }),
  challengeInfo: (code: string) =>
    postJson<{ state: any }>('/api/health?hub=1', { action: 'challengeInfo', code }),
  challengeJoin: (code: string, name: string) =>
    postJson<{ token: string; state: any }>('/api/health?hub=1', { action: 'challengeJoin', code, name }),
  challengeAnswer: (code: string, token: string, index: number, choice: number) =>
    postJson<{ state: any }>('/api/health?hub=1', { action: 'challengeAnswer', code, token, index, choice }),
};

// ── Classic Multiplayer Rooms (/api/game) ───────────────────────────────
export const classicApi = {
  call: <T = any>(body: Record<string, any>) => postJson<T>('/api/game', body),
};

// ── Hex Conquest (/api/conquest-v33) ────────────────────────────────────
export const conquestApi = {
  listPublic: () => requestJson<{ rooms: any[] }>('/api/conquest-v33'),
  call: <T = any>(body: Record<string, any>) => postJson<T>('/api/conquest-v33', body),
};

// ── Arcade Modes (/api/health?arcade=1) ─────────────────────────────────
export const arcadeApi = {
  call: <T = any>(body: Record<string, any>) => postJson<T>('/api/health?arcade=1', body),
};

// ── Interactive Arena (/api/health?interactive=1) ───────────────────────
export const interactiveApi = {
  call: <T = any>(body: Record<string, any>) => postJson<T>('/api/health?interactive=1', body),
};

// ── Account, Progression, Career & Community ────────────────────────────
export const accountApi = {
  get: () => requestJson<{ configured: boolean; profile: any | null }>('/api/account'),
  save: (body: Record<string, any>) => postJson<{ profile: any }>('/api/account', { action: 'save', ...body }),
  logout: () => postJson<{ ok: boolean }>('/api/account', { action: 'logout' }),
  progression: (body: Record<string, any>) => postJson<{ progress: any; reward?: any }>('/api/health?progression=1', body),
  career: (body: Record<string, any>) => postJson<{ career: any; reward?: any }>('/api/health?career=1', body),
  communityCatalog: (q = '', sort = 'recent') =>
    requestJson<{ quizzes: any[] }>(`/api/community?mode=catalog&q=${encodeURIComponent(q)}&sort=${sort}`),
  communityQuiz: (id: string) => requestJson<{ quiz: any }>(`/api/community?mode=quiz&id=${encodeURIComponent(id)}`),
  publishQuiz: (body: Record<string, any>) => postJson<{ ok: boolean; id: string }>('/api/community', { action: 'publish', ...body }),
};
