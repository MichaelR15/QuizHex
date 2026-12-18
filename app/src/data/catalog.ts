import type { ArtKind } from '../lib/artRecolor';
import type { BrandIconName } from '../components/BrandIcon';
import type {
  ArcadeSubMode,
  CosmeticItem,
  InteractiveFormatId,
  OfficialPackMeta,
} from '../types';

export interface ConquestMapSpec {
  id: string;
  name: string;
  deName: string;
  region: 'fictional' | 'europe' | 'world';
  recommendedPack: string;
}

export const CONQUEST_MAPS: ConquestMapSpec[] = [
  { id: 'kingdom', name: 'Hex Kingdom', deName: 'Hex-Königreich', region: 'fictional', recommendedPack: 'mixed' },
  { id: 'archipelago', name: 'Shattered Archipelago', deName: 'Inselarchipel', region: 'fictional', recommendedPack: 'maritime' },
  { id: 'world', name: 'World Continents', deName: 'Weltkontinente', region: 'world', recommendedPack: 'world' },
  { id: 'europe', name: 'Europe', deName: 'Europa', region: 'europe', recommendedPack: 'europe' },
  { id: 'uk', name: 'United Kingdom', deName: 'Vereinigtes Königreich', region: 'europe', recommendedPack: 'uk' },
  { id: 'germany', name: 'Germany', deName: 'Deutschland', region: 'europe', recommendedPack: 'german' },
  { id: 'norfolk', name: 'Norfolk & Broads', deName: 'Norfolk & Broads', region: 'europe', recommendedPack: 'norfolk' },
  { id: 'france', name: 'France', deName: 'Frankreich', region: 'europe', recommendedPack: 'culture' },
  { id: 'spain', name: 'Spain', deName: 'Spanien', region: 'europe', recommendedPack: 'europe' },
  { id: 'italy', name: 'Italy', deName: 'Italien', region: 'europe', recommendedPack: 'food-drink' },
  { id: 'ireland', name: 'Ireland', deName: 'Irland', region: 'europe', recommendedPack: 'music' },
  { id: 'netherlands', name: 'Netherlands', deName: 'Niederlande', region: 'europe', recommendedPack: 'transport' },
  { id: 'poland', name: 'Poland', deName: 'Polen', region: 'europe', recommendedPack: 'british-railways' },
  { id: 'japan', name: 'Japan', deName: 'Japan', region: 'world', recommendedPack: 'video-games' },
  { id: 'australia', name: 'Australia', deName: 'Australien', region: 'world', recommendedPack: 'animals-nature' },
  { id: 'brazil', name: 'Brazil', deName: 'Brasilien', region: 'world', recommendedPack: 'football' },
  { id: 'usa', name: 'United States', deName: 'USA', region: 'world', recommendedPack: 'films-television' },
  { id: 'canada', name: 'Canada', deName: 'Kanada', region: 'world', recommendedPack: 'animals-nature' },
  { id: 'africa', name: 'Africa', deName: 'Afrika', region: 'world', recommendedPack: 'world-capitals' },
  { id: 'southamerica', name: 'South America', deName: 'Südamerika', region: 'world', recommendedPack: 'guess-country' },
  { id: 'northamerica', name: 'North America', deName: 'Nordamerika', region: 'world', recommendedPack: 'aviation' },
  { id: 'oceania', name: 'Oceania', deName: 'Ozeanien', region: 'world', recommendedPack: 'maritime' },
];

export const CONQUEST_CAMPAIGNS = [
  {
    id: 'frontier',
    name: '1. Frontier Outpost',
    deName: '1. Grenzaußenposten',
    map: 'kingdom',
    desc: '5-round Warmup vs 1 Easy Bot on Hex Kingdom with Tactical Powers.',
    deDesc: '5 Runden gegen 1 leichten Bot im Hex-Königreich mit Taktik-Kräften.',
  },
  {
    id: 'islands',
    name: '2. Island Domination',
    deName: '2. Inselherrschaft',
    map: 'archipelago',
    desc: 'Capture >50% of the Archipelago against a Medium Bot.',
    deDesc: 'Erobere über 50 % des Archipels gegen einen mittleren Bot.',
  },
  {
    id: 'europe',
    name: '3. European Capitals',
    deName: '3. Europäische Hauptstädte',
    map: 'europe',
    desc: 'Turn-by-turn Capital Siege across Europe vs 2 Rivals.',
    deDesc: 'Rundenbasierte Hauptstadt-Belagerung in Europa gegen 2 Rivalen.',
  },
  {
    id: 'world',
    name: '4. World Blitz Finale',
    deName: '4. Welt-Blitz-Finale',
    map: 'world',
    desc: 'Real-time 5-minute Rush across all continents vs 3 Hard Bots!',
    deDesc: '5-Minuten-Echtzeit-Rush über alle Kontinente gegen 3 schwere Bots!',
  },
];

export interface PartyVoteModeSpec {
  id: string;
  title: string;
  deTitle: string;
  tagline: string;
  deTagline: string;
  art: ArtKind;
  icon: BrandIconName;
  seats: string;
  deSeats: string;
}

export const PARTY_MODE_CARDS: Record<string, PartyVoteModeSpec> = {
  conquest: {
    id: 'conquest',
    title: 'Hex Conquest',
    deTitle: 'Hex-Eroberung',
    tagline: 'Capture territory across 22 geographic & kingdom hex maps!',
    deTagline: 'Erobere Gebiete auf 22 Länder- und Königreichskarten!',
    art: 'conquest',
    icon: 'conquest',
    seats: '2–4 Players',
    deSeats: '2–4 Spieler',
  },
  classic: {
    id: 'classic',
    title: 'Classic Trivia',
    deTitle: 'Klassisches Quiz',
    tagline: 'Fast Kahoot-style rounds, speed bonuses, streaks & double points.',
    deTagline: 'Schnelle Quizrunden, Geschwindigkeitsbonus, Serien & doppelte Punkte.',
    art: 'classic',
    icon: 'play',
    seats: '2–20 Players',
    deSeats: '2–20 Spieler',
  },
  royale: {
    id: 'royale',
    title: 'Survival Royale',
    deTitle: 'Survival Royale',
    tagline: 'Start with 3 Hearts. Miss a question, lose a heart — last standing wins!',
    deTagline: 'Starte mit 3 Herzen. Fehler kosten ein Herz — wer überlebt, gewinnt!',
    art: 'trophy',
    icon: 'shield',
    seats: '2–4 Players',
    deSeats: '2–4 Spieler',
  },
  duel: {
    id: 'duel',
    title: 'Head-to-Head Duel',
    deTitle: '1-gegen-1-Duell',
    tagline: '100 HP health bars! Fast streaks deal bonus combo damage.',
    deTagline: '100-LP-Balken! Schnelle Serien verursachen Kombo-Schaden.',
    art: 'locker',
    icon: 'swords',
    seats: '2 Players',
    deSeats: '2 Spieler',
  },
  jackpot: {
    id: 'jackpot',
    title: 'Jackpot Wheel',
    deTitle: 'Jackpot-Rad',
    tagline: 'Every right answer spins for 2x, 3x Triple Jackpot, or a Shield!',
    deTagline: 'Jede richtige Antwort dreht um 2x, 3x Jackpot oder ein Schutzschild!',
    art: 'shop',
    icon: 'gem',
    seats: '2–4 Players',
    deSeats: '2–4 Spieler',
  },
  showdown: {
    id: 'showdown',
    title: 'Category Showdown',
    deTitle: 'Kategorie-Showdown',
    tagline: 'Players take turns drafting 100 / 200 / 300-point board tiles!',
    deTagline: 'Wählt abwechselnd 100-, 200- oder 300-Punkte-Kategorien!',
    art: 'creator',
    icon: 'layers',
    seats: '2–4 Players',
    deSeats: '2–4 Spieler',
  },
  auction: {
    id: 'auction',
    title: 'Hex Auction',
    deTitle: 'Hex-Auktion',
    tagline: 'Slide your secret point wager BEFORE seeing the question!',
    deTagline: 'Setze dein geheimes Punktegebot VOR der Frage!',
    art: 'shop',
    icon: 'flame',
    seats: '2–4 Players',
    deSeats: '2–4 Spieler',
  },
  mix: {
    id: 'mix',
    title: 'Party Mix Chaos',
    deTitle: 'Party-Mix-Chaos',
    tagline: 'Rules switch every single round — Royale, Duel, Jackpot, Showdown & Auction!',
    deTagline: 'Jede Runde neue Regeln — Royale, Duell, Jackpot, Showdown & Auktion!',
    art: 'social',
    icon: 'bolt',
    seats: '2–4 Players',
    deSeats: '2–4 Spieler',
  },
  interactive: {
    id: 'interactive',
    title: 'Interactive Arena',
    deTitle: 'Interaktive Arena',
    tagline: 'Drop world map pins, trace F1 circuits, dial sliders & connect routes!',
    deTagline: 'Weltkarten-Pins, F1-Strecken, Schätzregler & Routen-Puzzles!',
    art: 'interactive',
    icon: 'target',
    seats: '2–8 Players',
    deSeats: '2–8 Spieler',
  },
  tournament: {
    id: 'tournament',
    title: 'Knockout Bracket',
    deTitle: 'K.-o.-Turnierbaum',
    tagline: '3-question knockout duels advancing through a live tournament tree!',
    deTagline: '3-Fragen-K.-o.-Duelle durch einen Live-Turnierbaum!',
    art: 'trophy',
    icon: 'trophy',
    seats: '4 or 8 Players',
    deSeats: '4 oder 8 Spieler',
  },
};

export const ARCADE_MODES: {
  id: ArcadeSubMode;
  title: string;
  deTitle: string;
  desc: string;
  deDesc: string;
  icon: BrandIconName;
  badge: string;
}[] = [
  {
    id: 'mix',
    title: 'Party Mix',
    deTitle: 'Party-Mix',
    desc: 'Rule-switch banner every round cycling Royale, Duel, Jackpot, Showdown & Auction.',
    deDesc: 'Jede Runde neue Spielregel: Royale, Duell, Jackpot, Showdown & Auktion.',
    icon: 'bolt',
    badge: 'Crowd Favourite',
  },
  {
    id: 'auction',
    title: 'Hex Auction',
    deTitle: 'Hex-Auktion',
    desc: 'Start with 100 pts and slide your secret wager before the question drops.',
    deDesc: 'Starte mit 100 Pkt. und wähle deinen Einsatz am Regler vor der Frage.',
    icon: 'gem',
    badge: 'Bid Slider',
  },
  {
    id: 'royale',
    title: 'Survival Royale',
    deTitle: 'Survival Royale',
    desc: '3 lives per player — wrong answers shatter a heart until one survivor remains.',
    deDesc: '3 Leben pro Spieler — Fehler kosten ein Herz bis zum letzten Überlebenden.',
    icon: 'shield',
    badge: '3 Lives',
  },
  {
    id: 'duel',
    title: '1v1 Health Duel',
    deTitle: '1v1-Duell',
    desc: '100 HP combat bars where streak combos amplify your strike damage.',
    deDesc: '100-LP-Balken, bei denen Serien deinen Schaden erhöhen.',
    icon: 'swords',
    badge: '100 HP',
  },
  {
    id: 'showdown',
    title: 'Category Showdown',
    deTitle: 'Kategorie-Showdown',
    desc: 'Draft 100, 200, or 300-point topics when the spotlight lands on you.',
    deDesc: 'Wähle 100-, 200- oder 300-Punkte-Themen im Rampenlicht.',
    icon: 'layers',
    badge: '100–300 Pts',
  },
  {
    id: 'jackpot',
    title: 'Jackpot Multiplier',
    deTitle: 'Jackpot-Multiplikator',
    desc: 'Correct answers roll for Double (200), Triple (300), or a Block Shield!',
    deDesc: 'Richtige Antworten würfeln um 200, 300 Punkte oder Schutzschild!',
    icon: 'star',
    badge: 'Up to 3x',
  },
  {
    id: 'tournament',
    title: 'Tournament Bracket',
    deTitle: 'Turnierbaum',
    desc: '4 or 8-player knockout bracket — now playable solo against AI rivals!',
    deDesc: '4er- oder 8er-Turnierbaum — jetzt auch solo gegen KI-Rivalen spielbar!',
    icon: 'trophy',
    badge: '4 or 8 Bracket',
  },
  {
    id: 'ghost',
    title: 'Ghost Time Trial',
    deTitle: 'Geister-Zeitrennen',
    desc: 'Record a 10-question benchmark ghost or race the pack record live!',
    deDesc: 'Nimm einen 10-Fragen-Geist auf oder fahre gegen den Paketrekord!',
    icon: 'clock',
    badge: 'Record & Race',
  },
];

export const INTERACTIVE_FORMATS: {
  id: InteractiveFormatId;
  title: string;
  deTitle: string;
  desc: string;
  icon: BrandIconName;
}[] = [
  { id: 'mixed', title: 'All 11 Formats Mix', deTitle: 'Alle 11 Formate', desc: 'Balanced variety across maps, circuits, sliders & schematics.', icon: 'sparkle' },
  { id: 'pin', title: 'Drop the Map Pin', deTitle: 'Karten-Pin setzen', desc: 'Click the world map within tolerance km of the target city.', icon: 'map' },
  { id: 'location', title: 'Marked City', deTitle: 'Markierte Stadt', desc: 'Identify which world city is pulsing on the map.', icon: 'globe' },
  { id: 'circuit', title: 'F1 Circuit Trace', deTitle: 'F1-Streckenlayout', desc: 'Recognize the Grand Prix track from its vector geometry.', icon: 'flag' },
  { id: 'image', title: 'Progressive Reveal', deTitle: 'Stufen-Aufdeckung', desc: 'Answer early as 5 vector segments draw in for bonus points!', icon: 'bolt' },
  { id: 'clues', title: '3-Stage Clues', deTitle: '3-Stufen-Hinweise', desc: 'New clue unlocks every 10s — earlier guesses score up to 1000.', icon: 'search' },
  { id: 'closest', title: 'Precision Slider', deTitle: 'Präzisions-Regler', desc: 'Dial in exact lengths, protons, or metrics on a live number scale.', icon: 'target' },
  { id: 'route', title: 'Transit Route Graph', deTitle: 'Routen-Netzwerk', desc: 'Click connected station/hub nodes from origin to destination.', icon: 'compass' },
  { id: 'diagram', title: 'Visual Schematic', deTitle: 'Schemazeichnung', desc: 'Read orbits, layers, logic gates, and scientific diagrams.', icon: 'layers' },
  { id: 'higher', title: 'Higher or Lower', deTitle: 'Höher oder niedriger', desc: 'Compare atomic numbers and benchmarks against a reference card.', icon: 'flame' },
  { id: 'odd', title: 'Odd One Out', deTitle: 'Was passt nicht?', desc: 'Spot the single intruder among four candidates.', icon: 'shield' },
  { id: 'mistake', title: 'Spot the Mistake', deTitle: 'Finde den Fehler', desc: 'Catch the false equation or statement under time pressure.', icon: 'check' },
];

export const COSMETIC_LOCKER_ITEMS: CosmeticItem[] = [
  { id: 'avatar-hex', slot: 'avatar', name: 'Hex Scout', deName: 'Hex-Späher', cost: 0, badgeIcon: 'hex' },
  { id: 'avatar-fox', slot: 'avatar', name: 'Copper Fox', deName: 'Kupferfuchs', cost: 45, badgeIcon: 'flame' },
  { id: 'avatar-owl', slot: 'avatar', name: 'Night Owl', deName: 'Nachteule', cost: 75, badgeIcon: 'book' },
  { id: 'avatar-rocket', slot: 'avatar', name: 'Orbit Pilot', deName: 'Orbitpilot', cost: 100, badgeIcon: 'bolt' },
  { id: 'avatar-crown', slot: 'avatar', name: 'Hex Monarch', deName: 'Hexmonarch', cost: 150, badgeIcon: 'crown' },
  { id: 'frame-none', slot: 'frame', name: 'Tabletop Classic', deName: 'Klassisch', cost: 0, ring: '2px solid var(--line)' },
  { id: 'frame-aurora', slot: 'frame', name: 'Aurora Mint', deName: 'Aurora', cost: 60, ring: '3px solid #26a67e' },
  { id: 'frame-solar', slot: 'frame', name: 'Solar Gold', deName: 'Sonnengold', cost: 100, ring: '3px solid #e3a018' },
  { id: 'frame-ice', slot: 'frame', name: 'Sapphire Frost', deName: 'Saphirfrost', cost: 120, ring: '3px solid #2980df' },
  { id: 'victory-none', slot: 'victory', name: 'Standard Podium', deName: 'Standard-Podium', cost: 0 },
  { id: 'victory-stars', slot: 'victory', name: 'Starburst Confetti', deName: 'Sternenregen', cost: 70 },
  { id: 'victory-orbit', slot: 'victory', name: 'Golden Hex Orbit', deName: 'Goldener Hex-Orbit', cost: 120 },
];

export const AVATAR_BADGE_MAP: Record<string, { code: string; icon: BrandIconName; serverEmoji: string }> = {
  'avatar-hex': { code: 'HX', icon: 'hex', serverEmoji: '😎' },
  'avatar-fox': { code: 'FX', icon: 'flame', serverEmoji: '🦊' },
  'avatar-owl': { code: 'OW', icon: 'book', serverEmoji: '🦉' },
  'avatar-rocket': { code: 'RK', icon: 'bolt', serverEmoji: '🚀' },
  'avatar-crown': { code: 'CR', icon: 'crown', serverEmoji: '⭐' },
};

export const FALLBACK_PACKS: OfficialPackMeta[] = [
  { id: 'mixed', code: 'MIX', title: 'All-Topics Mix', deTitle: 'Alle Themen gemischt', description: 'Balanced questions across every official QuizHex pack.', deDescription: 'Ausgewogene Fragen aus allen offiziellen QuizHex-Paketen.', group: 'featured' },
  { id: 'general', code: 'GEN', title: 'General Knowledge', deTitle: 'Allgemeinwissen', description: 'Broad everyday trivia across history, culture, and science.', deDescription: 'Breites Quizwissen aus Geschichte, Kultur und Wissenschaft.', group: 'featured' },
  { id: 'world-flags', code: 'FLAG', title: 'Flags of the world', deTitle: 'Flaggen der Welt', description: 'Identify national flags from their appearance.', deDescription: 'Nationalflaggen anhand ihres Aussehens erkennen.', group: 'geography' },
  { id: 'world', code: 'WRLD', title: 'World Geography', deTitle: 'Weltgeografie', description: 'Continents, landmarks, rivers, borders, and nations.', deDescription: 'Kontinente, Wahrzeichen, Flüsse, Grenzen und Staaten.', group: 'geography' },
  { id: 'europe', code: 'EUR', title: 'Europe', deTitle: 'Europa', description: 'European countries, cities, languages, and culture.', deDescription: 'Europäische Länder, Städte, Sprachen und Kultur.', group: 'geography' },
  { id: 'british-railways', code: 'RAIL', title: 'British railways', deTitle: 'Britische Eisenbahnen', description: 'Railway history, engineering and stations.', deDescription: 'Bahngeschichte, Technik und Bahnhöfe.', group: 'transport' },
  { id: 'f1', code: 'F1', title: 'Formula 1', deTitle: 'Formel 1', description: 'Grand Prix circuits, champions, teams, and racing rules.', deDescription: 'Grand-Prix-Strecken, Weltmeister, Teams und Rennregeln.', group: 'sports' },
];

export function getDailyConquestPick(packs: OfficialPackMeta[]): {
  date: string;
  map: ConquestMapSpec;
  pack: OfficialPackMeta;
} {
  const date = new Date().toISOString().slice(0, 10);
  let h = 2166136261;
  for (let i = 0; i < date.length; i++) {
    h ^= date.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const geoMaps = CONQUEST_MAPS.filter((m) => m.region !== 'fictional');
  const map = geoMaps[(h >>> 0) % geoMaps.length] || CONQUEST_MAPS[12];
  const pool = packs.filter((p) => p.id !== 'mixed' && p.id !== map.id);
  const pack = pool[((h >>> 4) >>> 0) % Math.max(1, pool.length)] || FALLBACK_PACKS[5];
  return { date, map, pack };
}
