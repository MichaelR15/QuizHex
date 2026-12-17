import type {
  CosmeticFrame,
  GameModeId,
  GamePillarId,
  InteractiveQuestion,
  QuizQuestion,
  ThemeId,
} from '../types';

export const REACTIONS = ['🔥', '😂', '😱', '👏', '🎉', '💀', '👑', '⚡'] as const;

export const AVATARS = [
  '🦊', '😎', '👾', '🐙', '🦄', '🦉', '🤖', '🦁', '🐼', '🐸', '⚡', '👑',
];

export const THEMES: { id: ThemeId; name: string; bg: string; accent: string; gold: string }[] = [
  { id: 'arcade', name: 'Arcade', bg: '#110b24', accent: '#a855f7', gold: '#fbbf24' },
  { id: 'midnight', name: 'Midnight', bg: '#090d1a', accent: '#38bdf8', gold: '#facc15' },
  { id: 'sunset', name: 'Solar Flare', bg: '#1d0c18', accent: '#f97316', gold: '#fde047' },
  { id: 'deepsea', name: 'Deep Sea', bg: '#061822', accent: '#14b8a6', gold: '#fcd34d' },
  { id: 'candypop', name: 'Candy Pop', bg: '#1f0d2b', accent: '#f472b6', gold: '#fde047' },
  { id: 'daybreak', name: 'Daybreak', bg: '#f4f2fb', accent: '#7c3aed', gold: '#f59e0b' },
  { id: 'custom', name: 'Custom', bg: '#16112d', accent: '#ec4899', gold: '#fbbf24' },
];

export const FRAMES: CosmeticFrame[] = [
  { id: 'arcade-violet', name: 'Arcade Violet', cost: 0, ring: '#a855f7', glow: 'rgba(168,85,247,0.45)' },
  { id: 'gold-crown', name: 'Champion Gold', cost: 150, ring: '#fbbf24', glow: 'rgba(251,191,36,0.5)' },
  { id: 'cyber-cyan', name: 'Cyber Cyan', cost: 200, ring: '#38bdf8', glow: 'rgba(56,189,248,0.5)' },
  { id: 'crimson-blaze', name: 'Crimson Blaze', cost: 250, ring: '#fb7185', glow: 'rgba(251,113,133,0.5)' },
  { id: 'emerald-hex', name: 'Emerald Hex', cost: 300, ring: '#34d399', glow: 'rgba(52,211,153,0.5)' },
  { id: 'prism-legend', name: 'Prism Legend', cost: 500, ring: '#f472b6', glow: 'rgba(244,114,182,0.55)' },
];

export const TITLES = [
  'Quiz Rookie',
  'Fastest Buzzer',
  'Hex Strategist',
  'Party Legend',
  'Trivia Grandmaster',
];

export interface ModeMeta {
  id: GameModeId;
  pillar: GamePillarId;
  name: string;
  tagline: string;
  players: string;
  gradient: string;
  accent: string;
  icon: string;
  votable: boolean;
}

export const CURATED_MODES: ModeMeta[] = [
  {
    id: 'classic',
    pillar: 'classic',
    name: 'Classic Quiz',
    tagline: 'Fast-paced timed trivia with streaks, suspense reveals, and live reactions.',
    players: '1–20 players',
    gradient: 'linear-gradient(135deg, rgba(168,85,247,0.28), rgba(236,72,153,0.16))',
    accent: '#a855f7',
    icon: '⚡',
    votable: true,
  },
  {
    id: 'conquest',
    pillar: 'conquest',
    name: 'Hex Conquest',
    tagline: 'Answer fast to capture territory across real and fictional hex battlefields.',
    players: '1–4 players',
    gradient: 'linear-gradient(135deg, rgba(251,191,36,0.28), rgba(249,115,22,0.16))',
    accent: '#fbbf24',
    icon: '⬡',
    votable: true,
  },
  {
    id: 'interactive',
    pillar: 'interactive',
    name: 'Interactive Arena',
    tagline: 'Pin the map, closest-answer sliders, flag sprints, and visual puzzles.',
    players: '1–8 players',
    gradient: 'linear-gradient(135deg, rgba(56,189,248,0.28), rgba(20,184,166,0.16))',
    accent: '#38bdf8',
    icon: '🎯',
    votable: true,
  },
  {
    id: 'royale',
    pillar: 'arcade',
    name: 'Hex Royale',
    tagline: 'Three lives. Miss a question, lose a heart. Last player standing wins.',
    players: '2–8 players',
    gradient: 'linear-gradient(135deg, rgba(251,113,133,0.28), rgba(168,85,247,0.16))',
    accent: '#fb7185',
    icon: '❤️',
    votable: true,
  },
  {
    id: 'showdown',
    pillar: 'arcade',
    name: 'Hex Showdown',
    tagline: 'Pick categories and point tiles on a live multi-row trivia board.',
    players: '2–4 players',
    gradient: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(56,189,248,0.16))',
    accent: '#818cf8',
    icon: '🎲',
    votable: true,
  },
  {
    id: 'auction',
    pillar: 'arcade',
    name: 'Hex Auction',
    tagline: 'Wager your match points with the bid slider before the question drops.',
    players: '2–4 players',
    gradient: 'linear-gradient(135deg, rgba(245,158,11,0.28), rgba(234,179,8,0.14))',
    accent: '#f59e0b',
    icon: '👑',
    votable: true,
  },
  {
    id: 'mix',
    pillar: 'arcade',
    name: 'Party Mix',
    tagline: 'Every round switches rules with a live splash card — Royale, Duel, Auction & more!',
    players: '2–6 players',
    gradient: 'linear-gradient(135deg, rgba(236,72,153,0.28), rgba(251,191,36,0.16))',
    accent: '#ec4899',
    icon: '🎪',
    votable: true,
  },
  {
    id: 'duel',
    pillar: 'arcade',
    name: 'Hex Duel',
    tagline: 'Head-to-head 100 HP showdown — deal damage with every right answer.',
    players: '1v1',
    gradient: 'linear-gradient(135deg, rgba(244,63,94,0.28), rgba(249,115,22,0.16))',
    accent: '#f43f5e',
    icon: '⚔️',
    votable: true,
  },
  {
    id: 'daily',
    pillar: 'daily',
    name: 'Daily Challenge',
    tagline: 'Ten fresh questions every day with timers, flags, and full answer review.',
    players: 'Solo',
    gradient: 'linear-gradient(135deg, rgba(52,211,153,0.28), rgba(56,189,248,0.16))',
    accent: '#34d399',
    icon: '🌟',
    votable: false,
  },
];

export interface PackMeta {
  id: string;
  title: string;
  category: 'geo' | 'culture' | 'tech' | 'sport' | 'general';
  desc: string;
  icon: string;
  accent: string;
}

export const PACKS: PackMeta[] = [
  { id: 'mixed', title: 'Mixed Party Mix', category: 'general', desc: 'A crowd-pleasing mix of trivia, flags, pop culture, and science.', icon: '🎉', accent: '#a855f7' },
  { id: 'world-flags', title: 'World Flags', category: 'geo', desc: 'Identify national flags rendered crisp and clear every round.', icon: '🚩', accent: '#38bdf8' },
  { id: 'world-capitals', title: 'World Capitals', category: 'geo', desc: 'From Reykjavik to Wellington — test your global capital speed.', icon: '🌍', accent: '#14b8a6' },
  { id: 'berlin', title: 'Berlin & Neukölln', category: 'geo', desc: 'U-Bahn lines, Spätis, landmarks, and local Berlin legends.', icon: '🐻', accent: '#f59e0b' },
  { id: 'uk', title: 'United Kingdom', category: 'geo', desc: 'Cities, counties, railways, and British trivia classics.', icon: '🇬🇧', accent: '#6366f1' },
  { id: 'science-technology', title: 'Science & Tech', category: 'tech', desc: 'Space, physics, computing, and wild discoveries.', icon: '🔬', accent: '#22d3ee' },
  { id: 'films-television', title: 'Films & TV', category: 'culture', desc: 'Iconic quotes, directors, soundtracks, and cult classics.', icon: '🎬', accent: '#ec4899' },
  { id: 'music', title: 'Music & Anthems', category: 'culture', desc: 'Chart-toppers, albums, festivals, and legendary bands.', icon: '🎵', accent: '#f472b6' },
  { id: 'f1', title: 'Formula 1 & Motorsport', category: 'sport', desc: 'Circuits, champions, team history, and race strategy.', icon: '🏎️', accent: '#ef4444' },
  { id: 'football', title: 'World Football', category: 'sport', desc: 'World Cups, iconic clubs, derbies, and records.', icon: '⚽', accent: '#10b981' },
  { id: 'video-games', title: 'Video Games', category: 'sport', desc: 'Retro classics, indie hits, and modern gaming worlds.', icon: '🎮', accent: '#8b5cf6' },
  { id: 'food-drink', title: 'Food & Drink', category: 'culture', desc: 'Street food, cuisines, spices, and culinary origins.', icon: '🍜', accent: '#fb923c' },
];

export const CONQUEST_MAPS: { id: string; name: string; region: string; tiles: [number, number][] }[] = [
  {
    id: 'kingdom',
    name: 'The Green Kingdom',
    region: 'Fictional',
    tiles: [
      [0, -2], [1, -2], [2, -2],
      [-1, -1], [0, -1], [1, -1], [2, -1],
      [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0],
      [-2, 1], [-1, 1], [0, 1], [1, 1],
      [-2, 2], [-1, 2], [0, 2],
    ],
  },
  {
    id: 'archipelago',
    name: 'Starlight Archipelago',
    region: 'Fictional',
    tiles: [
      [-1, -2], [0, -2], [2, -2],
      [-2, -1], [-1, -1], [1, -1], [2, -1],
      [-1, 0], [0, 0], [1, 0],
      [-2, 1], [-1, 1], [1, 1], [2, 1],
      [-2, 2], [0, 2], [1, 2],
    ],
  },
  {
    id: 'europe',
    name: 'Europe',
    region: 'Continent',
    tiles: [
      [0, -2], [1, -2],
      [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1],
      [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0],
      [-1, 1], [0, 1], [1, 1],
      [-1, 2], [1, 2],
    ],
  },
  {
    id: 'world',
    name: 'World Map',
    region: 'Global',
    tiles: [
      [-2, -1], [-1, -1], [1, -1], [2, -1],
      [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0],
      [-1, 1], [0, 1], [1, 1], [2, 1],
      [-1, 2], [2, 2],
    ],
  },
];

// High-craft bilingual-ready question bank with guaranteed crisp flag visuals (fixing the Daily Quiz missing-flag bug!)
export const QUESTION_BANK: QuizQuestion[] = [
  {
    id: 'q1', pack: 'world-capitals', category: 'Geography',
    text: 'Which city is the capital of Australia?',
    options: ['Sydney', 'Canberra', 'Melbourne', 'Brisbane'],
    correct: 1,
    explanation: 'Canberra was chosen in 1908 as a compromise between rivals Sydney and Melbourne.',
  },
  {
    id: 'q2', pack: 'world-flags', category: 'Flags',
    text: 'Which country uses this flag?',
    flagCode: 'jp',
    options: ['South Korea', 'Japan', 'Palau', 'Bangladesh'],
    correct: 1,
    explanation: 'Japan’s Nisshōki features a crimson sun disc on a white field.',
  },
  {
    id: 'q3', pack: 'science-technology', category: 'Science',
    text: 'Which planet in our solar system rotates on its side at roughly 98 degrees?',
    options: ['Neptune', 'Venus', 'Uranus', 'Saturn'],
    correct: 2,
    explanation: 'Uranus has an extreme axial tilt of 97.77°, making it roll around the Sun.',
  },
  {
    id: 'q4', pack: 'films-television', category: 'Cinema',
    text: 'Which 2019 South Korean thriller became the first non-English film to win Best Picture at the Oscars?',
    options: ['Oldboy', 'Parasite', 'Train to Busan', 'Memories of Murder'],
    correct: 1,
    explanation: 'Bong Joon-ho’s Parasite won four Academy Awards including Best Picture.',
  },
  {
    id: 'q5', pack: 'world-flags', category: 'Flags',
    text: 'Which country uses this flag?',
    flagCode: 'br',
    options: ['Argentina', 'Colombia', 'Brazil', 'Portugal'],
    correct: 2,
    explanation: 'Brazil’s flag shows a yellow diamond and starry blue globe on a green field.',
  },
  {
    id: 'q6', pack: 'f1', category: 'Motorsport',
    text: 'Which historic circuit hosts the Formula 1 Italian Grand Prix?',
    options: ['Imola', 'Monza', 'Mugello', 'Spa-Francorchamps'],
    correct: 1,
    explanation: 'Autodromo Nazionale Monza, the "Temple of Speed", has hosted almost every Italian GP.',
  },
  {
    id: 'q7', pack: 'berlin', category: 'Berlin',
    text: 'Which Berlin U-Bahn line is famous for running through Neukölln from Wittenau to Hermannstraße?',
    options: ['U1', 'U6', 'U8', 'U9'],
    correct: 2,
    explanation: 'The U8 runs north-south right through Alexanderplatz, Kottbusser Tor, and Neukölln.',
  },
  {
    id: 'q8', pack: 'music', category: 'Music',
    text: 'Which band released the landmark 1973 album "The Dark Side of the Moon"?',
    options: ['Led Zeppelin', 'Pink Floyd', 'Queen', 'Fleetwood Mac'],
    correct: 1,
    explanation: 'Pink Floyd’s eighth studio album spent over 900 weeks on the Billboard 200.',
  },
  {
    id: 'q9', pack: 'world-flags', category: 'Flags',
    text: 'Which country uses this flag?',
    flagCode: 'ch',
    options: ['Denmark', 'Austria', 'Switzerland', 'Norway'],
    correct: 2,
    explanation: 'Switzerland’s flag is one of only two square sovereign-state flags in the world.',
  },
  {
    id: 'q10', pack: 'video-games', category: 'Gaming',
    text: 'In The Legend of Zelda series, what is the name of the kingdom most games take place in?',
    options: ['Tamriel', 'Hyrule', 'Kanto', 'Azeroth'],
    correct: 1,
    explanation: 'Hyrule is the recurring fantasy kingdom protected by Link and Princess Zelda.',
  },
  {
    id: 'q11', pack: 'food-drink', category: 'Food',
    text: 'Which spice gives traditional Spanish paella its vibrant golden-yellow colour?',
    options: ['Cardamom', 'Saffron', 'Star anise', 'Sumac'],
    correct: 1,
    explanation: 'Saffron threads infuse Valencian paella with both aroma and golden colour.',
  },
  {
    id: 'q12', pack: 'football', category: 'Football',
    text: 'Which country won the first-ever FIFA World Cup in 1930?',
    options: ['Brazil', 'Italy', 'Uruguay', 'Argentina'],
    correct: 2,
    explanation: 'Host nation Uruguay defeated Argentina 4–2 in the 1930 final in Montevideo.',
  },
  {
    id: 'q13', pack: 'world-capitals', category: 'Geography',
    text: 'What is the capital city of Iceland?',
    options: ['Oslo', 'Reykjavík', 'Helsinki', 'Tórshavn'],
    correct: 1,
    explanation: 'Reykjavík is the world’s northernmost capital of a sovereign state.',
  },
  {
    id: 'q14', pack: 'science-technology', category: 'Science',
    text: 'What does HTTP status code 418 humorously stand for?',
    options: ['Too Many Pings', 'I’m a teapot', 'Server Asleep', 'Coffee Required'],
    correct: 1,
    explanation: 'RFC 2324 defined 418 "I’m a teapot" as an April Fools’ joke in 1998.',
  },
  {
    id: 'q15', pack: 'uk', category: 'UK',
    text: 'Which London Underground line is shown in bright yellow on the Tube map?',
    options: ['Victoria', 'Circle', 'Central', 'Piccadilly'],
    correct: 1,
    explanation: 'The Circle line is the signature yellow loop around central London.',
  },
];

export const INTERACTIVE_QUESTIONS: InteractiveQuestion[] = [
  {
    id: 'iq1',
    format: 'pin',
    prompt: 'Pin the map: Where is Tokyo?',
    targetLat: 35.68,
    targetLng: 139.69,
    targetLabel: 'Tokyo, Japan',
    detail: 'Tokyo sits on the eastern coast of Honshu, Japan (35.7°N, 139.7°E).',
  },
  {
    id: 'iq2',
    format: 'estimate',
    prompt: 'Closest answer wins: How tall is the Eiffel Tower (including antenna)?',
    unit: 'metres',
    min: 100,
    max: 600,
    answerNumber: 330,
    tolerance: 45,
    detail: 'With its modern broadcast antenna, the Eiffel Tower stands 330 metres tall.',
  },
  {
    id: 'iq3',
    format: 'flag-sprint',
    prompt: 'Flag Sprint: Which nation flies this banner?',
    flagCode: 'ca',
    options: ['Canada', 'Peru', 'Austria', 'Lebanon'],
    correct: 0,
    detail: 'Canada adopted the iconic 11-pointed red maple leaf flag in 1965.',
  },
  {
    id: 'iq4',
    format: 'higher-lower',
    prompt: 'Higher or Lower: Does Mount Kilimanjaro stand higher than 5,500 metres?',
    options: ['Higher (> 5,500 m)', 'Lower (< 5,500 m)'],
    correct: 0,
    detail: 'Uhuru Peak on Mount Kilimanjaro reaches 5,895 metres — Africa’s highest point.',
  },
  {
    id: 'iq5',
    format: 'odd-one-out',
    prompt: 'Odd One Out: Which of these cities is NOT on the Danube River?',
    options: ['Vienna', 'Budapest', 'Belgrade', 'Prague'],
    correct: 3,
    detail: 'Prague sits on the Vltava River, whereas Vienna, Budapest, and Belgrade are on the Danube.',
  },
  {
    id: 'iq6',
    format: 'estimate',
    prompt: 'Closest answer wins: In what year did humans first land on the Moon?',
    unit: 'year',
    min: 1950,
    max: 1990,
    answerNumber: 1969,
    tolerance: 4,
    detail: 'Apollo 11 landed on the Sea of Tranquility on 20 July 1969.',
  },
];

export function getFlagSvgUrl(code: string): string {
  // Crisp inline-safe flagcdn SVG with fallback emoji
  return `https://flagcdn.com/${code.toLowerCase()}.svg`;
}

export function getQuestionsForPack(packId: string, count = 6): QuizQuestion[] {
  const exact = packId === 'mixed' ? QUESTION_BANK : QUESTION_BANK.filter((q) => q.pack === packId);
  const pool = exact.length >= count ? exact : [...exact, ...QUESTION_BANK.filter((q) => !exact.includes(q))];
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
