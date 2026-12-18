import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const PORT = Number(process.env.PORT || 4180);
const REDIS_TOKEN = 'local-dev-quizhex-token';

// ── In-Memory Upstash-Compatible Redis Store ─────────────────────────
const kv = new Map();       // key -> { value: string, expiresAt: number | null }
const lists = new Map();    // key -> string[]
const sets = new Map();     // key -> Set<string>
const zsets = new Map();    // key -> Map<string, number>

function kvGet(key) {
  const entry = kv.get(key);
  if (!entry) return null;
  if (entry.expiresAt && Date.now() >= entry.expiresAt) {
    kv.delete(key);
    return null;
  }
  return entry.value;
}

function kvSet(key, value, ttlSec = null) {
  kv.set(key, {
    value: String(value),
    expiresAt: ttlSec ? Date.now() + Number(ttlSec) * 1000 : null,
  });
}

function parseScoreBound(bound) {
  const s = String(bound);
  if (s === '+inf' || s === 'inf') return { val: Infinity, inclusive: true };
  if (s === '-inf') return { val: -Infinity, inclusive: true };
  if (s.startsWith('(')) return { val: Number(s.slice(1)), inclusive: false };
  return { val: Number(s), inclusive: true };
}

function execEval(script, keys, argv) {
  // 1. Classic room revision CAS
  if (script.includes('current.revision~=ARGV[1]')) {
    const raw = kvGet(keys[0]);
    if (!raw) return 0;
    try {
      const cur = JSON.parse(raw);
      if (cur.revision !== argv[0]) return 0;
    } catch {
      return 0;
    }
    kvSet(keys[0], argv[1], Number(argv[2]) || 86400);
    return 1;
  }
  // 2. Empty-aware CAS (Progression & Career)
  if (script.includes("ARGV[1]~=''")) {
    const v = kvGet(keys[0]);
    if ((!v && argv[0] !== '') || (v && v !== argv[0])) return 0;
    kvSet(keys[0], argv[1]);
    return 1;
  }
  // 3. Exact string CAS (Party, Conquest, Arcade, Interactive)
  if (script.includes('if not v or v~=ARGV[1]') || script.includes('if not raw or raw~=ARGV[1]')) {
    const v = kvGet(keys[0]);
    if (!v || v !== argv[0]) return 0;
    kvSet(keys[0], argv[1], argv[2] ? Number(argv[2]) : null);
    return 1;
  }
  // 4. Rate limiter (generous headroom on local 127.0.0.1 dev server for full multi-track QA)
  if (script.includes("redis.call('INCR',KEYS[1])") && script.includes('tonumber(ARGV[1])')) {
    return 1;
  }
  // 5. Daily submit
  if (script.includes('if prev then return prev end') && script.includes("ZADD")) {
    const prev = kvGet(keys[0]);
    if (prev) return prev;
    kvSet(keys[0], argv[0], 691200);
    if (argv[1] === '1') {
      if (!zsets.has(keys[1])) zsets.set(keys[1], new Map());
      zsets.get(keys[1]).set(String(argv[3]), Number(argv[2]));
    }
    return argv[0];
  }
  // 6. Leaderboard query (experience.js rankLua)
  if (script.includes("'qc:public:v1:'..id")) {
    const z = zsets.get(keys[0]);
    if (!z) return '[]';
    const sorted = [...z.entries()].sort((a, b) => b[1] - a[1]).slice(0, 200);
    const out = [];
    const countryFilter = argv[0] || '';
    for (const [id, score] of sorted) {
      const owner = kvGet('qc:public:v1:' + id);
      if (!owner) continue;
      const raw = kvGet('qc:account:v1:' + owner);
      if (!raw) continue;
      try {
        const p = JSON.parse(raw);
        if (p.public && p.publicId === id && (!countryFilter || p.country === countryFilter)) {
          out.push({
            id,
            name: p.displayName,
            country: p.country || '',
            avatar: p.settings?.avatar || '🙂',
            score: Number(score),
            games: p.stats?.games || 0,
            wins: p.stats?.wins || 0,
          });
          if (out.length >= 50) break;
        }
      } catch {}
    }
    return JSON.stringify(out);
  }
  // 7. Community quiz catalog
  if (script.includes("'qc:quiz:v1:'..id") && script.includes('ZREVRANGE')) {
    const z = zsets.get(keys[0]);
    if (!z) return '[]';
    const ids = [...z.entries()].sort((a, b) => b[1] - a[1]).slice(0, 200).map(([id]) => id);
    const search = String(argv[0] || '').toLowerCase();
    const out = [];
    for (const id of ids) {
      const raw = kvGet('qc:quiz:v1:' + id);
      if (!raw) continue;
      try {
        const q = JSON.parse(raw);
        const owner = kvGet('qc:public:v1:' + q.author);
        const aRaw = owner ? kvGet('qc:account:v1:' + owner) : null;
        const p = aRaw ? JSON.parse(aRaw) : null;
        if (p?.public && p.publicId === q.author) {
          const hay = `${q.title} ${q.description}`.toLowerCase();
          if (!search || hay.includes(search)) {
            const ratings = Object.values(q.ratings || {});
            const total = ratings.reduce((s, r) => s + (r.stars || 0), 0);
            out.push({
              id,
              title: q.title,
              description: q.description,
              count: q.questions?.length || 0,
              author: q.author,
              authorName: p.displayName,
              created: q.created,
              rating: ratings.length ? total / ratings.length : 0,
              ratingCount: ratings.length,
            });
          }
        }
      } catch {}
    }
    return JSON.stringify(out);
  }
  // 8. Elo RANK script
  if (script.includes('1/(1+10^((b-a)/400))')) {
    const seen = kvGet(keys[0]);
    if (seen) return seen;
    const a = Number(kvGet(keys[1]) || '1000');
    const b = Number(kvGet(keys[2]) || '1000');
    const count = Number(kvGet(keys[3]) || '0');
    let na = a;
    let nb = b;
    if (count < 3) {
      const expected = 1 / (1 + 10 ** ((b - a) / 400));
      const d = Math.floor(24 * (Number(argv[0]) - expected) + 0.5);
      na = Math.max(100, a + d);
      nb = Math.max(100, b - d);
      kvSet(keys[1], String(na), 31536000);
      kvSet(keys[2], String(nb), 31536000);
      kvSet(keys[3], String(count + 1), 172800);
    }
    const res = JSON.stringify([na, nb, na - a, nb - b]);
    kvSet(keys[0], res, 691200);
    return res;
  }
  // 9. Friends list fallback
  if (script.includes('for id,state in pairs(p.friends or {})')) {
    return '[]';
  }
  return 1;
}

function execRedisCommand(cmdArr) {
  if (!Array.isArray(cmdArr) || !cmdArr.length) return null;
  const cmd = String(cmdArr[0]).toUpperCase();
  const args = cmdArr.slice(1);

  switch (cmd) {
    case 'PING':
      return 'PONG';
    case 'GET':
      return kvGet(String(args[0]));
    case 'MGET':
      return args.map((k) => kvGet(String(k)));
    case 'SET': {
      const key = String(args[0]);
      const val = String(args[1] ?? '');
      let nx = false;
      let ex = null;
      for (let i = 2; i < args.length; i++) {
        const opt = String(args[i]).toUpperCase();
        if (opt === 'NX') nx = true;
        else if (opt === 'EX' && args[i + 1] !== undefined) {
          ex = Number(args[i + 1]);
          i++;
        }
      }
      if (nx && kvGet(key) !== null) return null;
      kvSet(key, val, ex);
      return 'OK';
    }
    case 'DEL': {
      let n = 0;
      for (const k of args) {
        const key = String(k);
        if (kv.delete(key) || lists.delete(key) || sets.delete(key) || zsets.delete(key)) n++;
      }
      return n;
    }
    case 'EXISTS':
      return kvGet(String(args[0])) !== null ? 1 : 0;
    case 'INCR': {
      const key = String(args[0]);
      if (key.includes(':create:') || key.includes(':rate:')) return 1;
      const cur = Number(kvGet(key) || '0') + 1;
      const existing = kv.get(key);
      kv.set(key, { value: String(cur), expiresAt: existing?.expiresAt || null });
      return cur;
    }
    case 'EXPIRE': {
      const key = String(args[0]);
      const sec = Number(args[1]);
      const existing = kv.get(key);
      if (existing) {
        existing.expiresAt = Date.now() + sec * 1000;
        return 1;
      }
      return zsets.has(key) || lists.has(key) || sets.has(key) ? 1 : 0;
    }
    case 'LPUSH': {
      const key = String(args[0]);
      const arr = lists.get(key) || [];
      for (let i = 1; i < args.length; i++) arr.unshift(String(args[i]));
      lists.set(key, arr);
      return arr.length;
    }
    case 'LRANGE': {
      const arr = lists.get(String(args[0])) || [];
      const start = Number(args[1]);
      const stop = Number(args[2]);
      return arr.slice(start, stop < 0 ? arr.length + stop + 1 : stop + 1);
    }
    case 'LTRIM': {
      const key = String(args[0]);
      const arr = lists.get(key) || [];
      const start = Number(args[1]);
      const stop = Number(args[2]);
      lists.set(key, arr.slice(start, stop < 0 ? arr.length + stop + 1 : stop + 1));
      return 'OK';
    }
    case 'SADD': {
      const key = String(args[0]);
      const s = sets.get(key) || new Set();
      let added = 0;
      for (let i = 1; i < args.length; i++) {
        const v = String(args[i]);
        if (!s.has(v)) {
          s.add(v);
          added++;
        }
      }
      sets.set(key, s);
      return added;
    }
    case 'SISMEMBER': {
      const s = sets.get(String(args[0]));
      return s?.has(String(args[1])) ? 1 : 0;
    }
    case 'ZADD': {
      const key = String(args[0]);
      const score = Number(args[1]);
      const member = String(args[2]);
      if (!zsets.has(key)) zsets.set(key, new Map());
      const existed = zsets.get(key).has(member);
      zsets.get(key).set(member, score);
      return existed ? 0 : 1;
    }
    case 'ZREM': {
      const z = zsets.get(String(args[0]));
      return z?.delete(String(args[1])) ? 1 : 0;
    }
    case 'ZREVRANGE': {
      const z = zsets.get(String(args[0]));
      if (!z) return [];
      const start = Number(args[1]);
      const stop = Number(args[2]);
      const withScores = String(args[3] || '').toUpperCase() === 'WITHSCORES';
      const sorted = [...z.entries()].sort((a, b) => b[1] - a[1]);
      const slice = sorted.slice(start, stop < 0 ? sorted.length + stop + 1 : stop + 1);
      if (!withScores) return slice.map(([m]) => m);
      const flat = [];
      for (const [m, sc] of slice) flat.push(m, String(sc));
      return flat;
    }
    case 'ZREVRANGEBYSCORE': {
      const z = zsets.get(String(args[0]));
      if (!z) return [];
      const maxB = parseScoreBound(args[1]);
      const minB = parseScoreBound(args[2]);
      let items = [...z.entries()]
        .filter(([, sc]) => (maxB.inclusive ? sc <= maxB.val : sc < maxB.val) && (minB.inclusive ? sc >= minB.val : sc > minB.val))
        .sort((a, b) => b[1] - a[1])
        .map(([m]) => m);
      if (String(args[3] || '').toUpperCase() === 'LIMIT') {
        const offset = Number(args[4] || 0);
        const count = Number(args[5] || items.length);
        items = items.slice(offset, offset + count);
      }
      return items;
    }
    case 'ZREMRANGEBYSCORE': {
      const z = zsets.get(String(args[0]));
      if (!z) return 0;
      const minB = parseScoreBound(args[1]);
      const maxB = parseScoreBound(args[2]);
      let removed = 0;
      for (const [m, sc] of [...z.entries()]) {
        if ((minB.inclusive ? sc >= minB.val : sc > minB.val) && (maxB.inclusive ? sc <= maxB.val : sc < maxB.val)) {
          z.delete(m);
          removed++;
        }
      }
      return removed;
    }
    case 'EVAL': {
      const script = String(args[0]);
      const numKeys = Number(args[1] || 0);
      const keys = args.slice(2, 2 + numKeys).map(String);
      const argv = args.slice(2 + numKeys).map(String);
      return execEval(script, keys, argv);
    }
    default:
      return null;
  }
}

// Seed friendly sample leaderboard entries so local leaderboards have realistic rows
function seedLocalData() {
  const today = new Date().toISOString().slice(0, 10);
  const samplePlayers = [
    { id: '100000000000000001', pub: 'a1b2c3d4e5f60718293a4b5c6d7e8f01', name: 'Mila K.', country: 'DE', points: 18450, daily: 9, games: 42, wins: 24, rating: 1245, season: 1188 },
    { id: '100000000000000002', pub: 'a1b2c3d4e5f60718293a4b5c6d7e8f02', name: 'Callum R.', country: 'GB', points: 15920, daily: 10, games: 37, wins: 19, rating: 1180, season: 1230 },
    { id: '100000000000000003', pub: 'a1b2c3d4e5f60718293a4b5c6d7e8f03', name: 'Sora T.', country: 'JP', points: 14100, daily: 8, games: 31, wins: 16, rating: 1152, season: 1140 },
    { id: '100000000000000004', pub: 'a1b2c3d4e5f60718293a4b5c6d7e8f04', name: 'Lena V.', country: 'NL', points: 11840, daily: 7, games: 26, wins: 12, rating: 1094, season: 1165 },
  ];
  for (const sp of samplePlayers) {
    kvSet('qc:public:v1:' + sp.pub, sp.id);
    kvSet('qc:account:v1:' + sp.id, JSON.stringify({
      id: sp.id,
      generation: 'seed',
      publicId: sp.pub,
      displayName: sp.name,
      country: sp.country,
      public: true,
      settings: { avatar: '😎' },
      stats: { games: sp.games, wins: sp.wins, points: sp.points, correct: sp.games * 8, questions: sp.games * 10 },
    }));
    execRedisCommand(['ZADD', 'qc:rank:v1:global', sp.points, sp.pub]);
    execRedisCommand(['ZADD', 'qc:daily-rank:v1:' + today, sp.daily, sp.pub]);
    execRedisCommand(['ZADD', 'qc:rating:v1:global', sp.rating, sp.pub]);
    execRedisCommand(['ZADD', 'qc:rating:v1:season:' + today.slice(0, 7), sp.season, sp.pub]);
  }
}
seedLocalData();

// Configure process.env BEFORE importing API modules
process.env.UPSTASH_REDIS_REST_URL = `http://127.0.0.1:${PORT}/_upstash_local`;
process.env.UPSTASH_REDIS_REST_TOKEN = REDIS_TOKEN;

const apiHandlers = {
  '/api/account': (await import('../api/account.js')).default,
  '/api/ai-quiz': (await import('../api/ai-quiz.js')).default,
  '/api/community': (await import('../api/community.js')).default,
  '/api/conquest-v33': (await import('../api/conquest-v33.js')).default,
  '/api/conquest': (await import('../api/conquest.js')).default,
  '/api/experience': (await import('../api/experience.js')).default,
  '/api/game': (await import('../api/game.js')).default,
  '/api/health': (await import('../api/health.js')).default,
  '/api/qr': (await import('../api/qr.js')).default,
  '/api/auth/login': (await import('../api/auth/login.js')).default,
  '/api/auth/callback': (await import('../api/auth/callback.js')).default,
  '/api/auth/finish': (await import('../api/auth/finish.js')).default,
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || `127.0.0.1:${PORT}`}`);
    const pathname = urlObj.pathname;

    // 1. Embedded Upstash HTTP Redis endpoint
    if (pathname === '/_upstash_local') {
      const auth = req.headers.authorization || '';
      if (auth !== `Bearer ${REDIS_TOKEN}`) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Unauthorized' }));
        return;
      }
      const raw = await readBody(req);
      const cmdArr = JSON.parse(raw);
      const result = execRedisCommand(cmdArr);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ result }));
      return;
    }

    // 2. RealQuizHex Serverless API Handlers
    const handlerKey = pathname.replace(/\/$/, '');
    const apiHandler = apiHandlers[handlerKey];
    if (apiHandler) {
      const rawBody = req.method === 'GET' || req.method === 'HEAD' ? '' : await readBody(req);
      let parsedBody = rawBody;
      if (rawBody && (req.headers['content-type'] || '').includes('application/json')) {
        try {
          parsedBody = JSON.parse(rawBody);
        } catch {
          parsedBody = rawBody;
        }
      }
      req.query = Object.fromEntries(urlObj.searchParams.entries());
      req.body = parsedBody;

      let statusCode = 200;
      const wrappedRes = {
        setHeader(k, v) {
          res.setHeader(k, v);
          return this;
        },
        status(code) {
          statusCode = code;
          res.statusCode = code;
          return this;
        },
        json(payload) {
          if (!res.headersSent) {
            res.statusCode = statusCode;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
          }
          res.end(JSON.stringify(payload));
          return this;
        },
        send(payload) {
          if (!res.headersSent) res.statusCode = statusCode;
          res.end(typeof payload === 'string' || Buffer.isBuffer(payload) ? payload : JSON.stringify(payload));
          return this;
        },
        end(payload) {
          if (!res.headersSent) res.statusCode = statusCode;
          res.end(payload);
          return this;
        },
      };

      await apiHandler(req, wrappedRes);
      return;
    }

    // 3. Root redirect -> /app/
    if (pathname === '/') {
      res.writeHead(302, { Location: '/app/' });
      res.end();
      return;
    }

    // 4. Static files under public/ + SPA fallback for /app/*
    const decoded = decodeURIComponent(pathname);
    let candidate = path.normalize(path.join(PUBLIC_DIR, decoded));
    if (!candidate.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      candidate = path.join(candidate, 'index.html');
    }
    if (!fs.existsSync(candidate) && pathname.startsWith('/app/')) {
      candidate = path.join(PUBLIC_DIR, 'app', 'index.html');
    }
    if (!fs.existsSync(candidate)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(candidate).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    fs.createReadStream(candidate).pipe(res);
  } catch (err) {
    console.error('Dev server error:', err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
    }
    res.end(JSON.stringify({ error: 'Internal dev server error' }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`QuizHex Full-Stack Dev Server listening on http://127.0.0.1:${PORT}/app/`);
});
