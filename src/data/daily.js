// 📅 Today's delivery (오늘의 배달): one extra contract generated from the date.
//
// The local date is the seed, so every player gets the same map on the same day
// with no server, and a new one at midnight. Everything is built with the same
// fields a hand-made map uses (docs/CONTENT.md), so the rest of the game needs
// no special case: contracts.js appends it to CONTRACTS with `daily: true`.
//
// How a day is built (each step draws from one seeded RNG, in this order):
//   1. a main mechanic from MECHS, and a theme that suits it
//   2. a route: a random walk of 10-12 points that keeps turns gentle and never
//      comes back near itself (so the road and its scenery do not cross)
//   3. the mechanic's data (positions as fractions, as in a hand-made map),
//      plus speed bumps as a support mechanic on some days
//   4. cargo: items seen in maps of that theme, chosen so they fit the 1-ton
//      truck (everyone can play it, whatever their upgrades)
// Changing anything here changes the map of every day, today's included.
import { rngOf } from '../core/util.js';
import { CONTENT } from './content.js';
import { ITEMS } from './items.js';

export const DAILY_PREFIX = 'daily-';

/** Main mechanics a day can have: themes that suit it, contract speed, and its data. */
// Strength stays inside what the hand-made maps use (content/maps/): e.g. c1/c2 have 2 potholes at
// 40-45 km/h, c1 3 bumps at 40, rough .02-.025 m. A day must never be harder than the contract it is like.
const MECHS = {
  rough: { themes: ['hill', 'orchard', 'temple'], kmh: [40, 50], desc: '울퉁불퉁한 비포장길이 길게 이어져요. 짐이 쉬지 않고 덜컹거립니다.',
    data: r => ({ rough: zones(r, rint(r, 1, 2), .08, .2).map(([a, b]) => [a, b, round(rnd(r, .015, .025), 3)]) }) },
  wind: { themes: ['coast'], kmh: [50, 60], desc: '바닷바람이 세게 부는 구간이 있어요. 펜스 위로 나온 짐이 바람을 맞습니다.',
    data: r => ({ wind: zones(r, rint(r, 2, 3), .1, .18).map(([a, b]) => [a, b, round(rnd(r, 9, 13), 1), r() < .5 ? 1 : -1]) }) },
  rubble: { themes: ['temple', 'hill'], kmh: [35, 45], desc: '굴러 떨어진 돌이 바퀴 자국에 흩어져 있어요. 한쪽 바퀴씩 세게 튑니다.',
    data: r => ({ rubble: zones(r, rint(r, 1, 2), .07, .12).map(([a, b]) => [a, b, round(rnd(r, .4, .8), 2)]) }) },
  dunes: { themes: ['desert', 'desertworks'], kmh: [50, 50], desc: '모래 물결이 같은 간격으로 이어져요. 흔들림이 점점 커집니다.',
    data: r => ({ dunes: zones(r, rint(r, 2, 3), .1, .18).map(([a, b]) => [a, b, 6.5, round(rnd(r, .04, .06), 2)]) }) },
  rail: { themes: ['orchard'], kmh: [45, 55], desc: '철길 건널목을 건너요. 레일마다 짐이 덜컹 튑니다.',
    data: r => ({ rails: spots(r, rint(r, 1, 2), .2) }) },
  pothole: { themes: ['city', 'hill', 'construction'], kmh: [35, 45], desc: '한쪽 바퀴만 빠지는 포트홀이 많아요. 트럭이 옆으로 기웁니다.',
    data: r => ({ potholes: spots(r, rint(r, 2, 3), .12).map(f => [f, r() < .5 ? 1 : -1]) }) },
  bump: { themes: ['city', 'downtown', 'underpass'], kmh: [35, 45], desc: '과속방지턱이 자주 나와요. 앞뒤 바퀴가 넘을 때마다 짐이 들썩입니다.',
    data: r => ({ bumps: spots(r, rint(r, 3, 5), .1) }) },
};

const CLIENTS = ['동네 이삿짐센터', '마을 협동조합', '주말 장터', '새 가게 주인', '창고 정리 업체', '이웃 할머니', '캠핑 동호회', '작은 카페', '학교 행사팀'];
const GENERIC = ['box_m', 'box_s', 'box_l', 'fragile'];
const BED = { w: 1.9, l: 3.0, payload: 900 };   // the 1-ton truck (data/progression.js TRUCKS[0])

// ---- seeded helpers
const rnd = (r, a, b) => a + r() * (b - a);
const rint = (r, a, b) => Math.floor(rnd(r, a, b + 1));
const pick = (r, l) => l[Math.floor(r() * l.length)];
const round = (v, d) => +v.toFixed(d);
function shuffle(r, l) { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** n zones [from, to] of length lo..hi, spread over the route without overlapping. */
function zones(r, n, lo, hi) {
  const out = [], slot = .86 / n;
  for (let i = 0; i < n; i++) {
    const len = Math.min(rnd(r, lo, hi), slot * .8), a = .07 + i * slot + rnd(r, 0, slot - len);
    out.push([round(a, 2), round(a + len, 2)]);
  }
  return out;
}
/** n single spots, at least `gap` apart, between 8 % and 92 % of the route. */
function spots(r, n, gap) {
  const out = [], slot = .84 / n;
  for (let i = 0; i < n; i++) out.push(round(.08 + i * slot + rnd(r, 0, Math.max(0, slot - gap)), 2));
  return out;
}

/** Stretches [from, to] the main mechanic uses (a spot gets ±4 %, a rail crossing more for its stop line). */
function busy(def) {
  const z = def.rough || def.wind || def.rubble || def.dunes || [];
  return [...z.map(([a, b]) => [a - .03, b + .03]), ...(def.rails || []).map(f => [f - .06, f + .04]), ...(def.potholes || []).map(([f]) => [f - .04, f + .04])];
}
/** Up to n spots between 8 % and 92 %, outside every busy stretch and 15 % apart. */
function clearSpots(r, n, taken) {
  const out = [];
  for (let t = 0; t < 60 && out.length < n; t++) {
    const f = round(rnd(r, .08, .92), 2);
    if (taken.some(([a, b]) => f >= a && f <= b) || out.some(o => Math.abs(o - f) < .15)) continue;
    out.push(f);
  }
  return out.sort((a, b) => a - b);
}

/** Route bounding box no bigger than the hand-made maps' (about 270 × 335 m): the terrain grid
 *  (world/terrain.js) is that box plus a 150 m margin, so a longer box costs memory and frame time. */
function fitsBox(pts) {
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...zs) - Math.min(...zs);
  return Math.max(w, h) <= 340 && Math.min(w, h) <= 280;
}

/** Route control points: a gentle random walk that never doubles back near itself. */
function route(r) {
  for (let tries = 0; tries < 200; tries++) {
    const pts = [[0, 0], [0, round(rnd(r, 40, 60), 0)]];
    let ang = 0, ok = true;
    const n = rint(r, 10, 12);
    while (pts.length < n && ok) {
      ang += rnd(r, -55, 55) * Math.PI / 180;
      ang = Math.max(-2.2, Math.min(2.2, ang));   // keep heading roughly "away" from the start
      const len = rnd(r, 35, 52), [x, z] = pts.at(-1), p = [Math.round(x + Math.sin(ang) * len), Math.round(z + Math.cos(ang) * len)];
      // every earlier point (but the last two) stays well away: no crossing roads, no tangled scenery
      ok = pts.slice(0, -2).every(([qx, qz]) => Math.hypot(p[0] - qx, p[1] - qz) > 48) && fitsBox([...pts, p]);
      if (ok) pts.push(p);
    }
    if (ok && fitsBox(pts)) return pts;
  }
  return [[0, 0], [0, 60], [10, 110], [45, 140], [95, 145], [140, 130], [175, 150], [190, 195], [185, 245], [160, 285]];   // never expected
}

/** Items that fit the 1-ton bed lying flat (any way round) and stand under ~1.9 m. */
function fits(k) {
  const s = ITEMS[k]?.size; if (!s) return false;
  const a = Math.max(s.x, s.z), b = Math.min(s.x, s.z);
  return a < BED.l - .1 && b < BED.w - .1 && s.y < 1.9 && ITEMS[k].mass <= 250;
}
const foot = k => ITEMS[k].size.x * ITEMS[k].size.z;

/** Cargo drawn from what this theme's maps carry, sized for the 1-ton truck. */
function cargo(r, theme) {
  const seen = new Set();
  for (const m of Object.values(CONTENT.maps)) if (m.theme === theme && m.id !== 'c1') for (const [k] of m.items) seen.add(k);   // c1: the test map
  let pool = shuffle(r, [...seen].filter(fits));
  pool.push(...shuffle(r, GENERIC.filter(k => fits(k) && !seen.has(k))));
  const area = BED.w * BED.l, items = [];
  let mass = 0, fp = 0, reqFp = 0;
  const types = rint(r, 4, 6);
  for (const k of pool) {
    if (items.length >= types) break;
    const d = ITEMS[k], want = foot(k) > .6 ? rint(r, 1, 2) : rint(r, 2, 4);
    let n = 0;
    while (n < want && mass + d.mass <= BED.payload * .85 && fp + foot(k) <= area * 1.5) { n++; mass += d.mass; fp += foot(k); }
    if (!n) continue;
    // the first two types are required: one or more of each, as long as they fit side by side on the floor
    let req = 0;
    if (items.length < 2) { req = Math.max(1, Math.round(n * rnd(r, .5, 1))); while (req > 1 && reqFp + req * foot(k) > area * .6) req--; if (reqFp + req * foot(k) > area * .6) req = 0; reqFp += req * foot(k); }
    items.push([k, n, req]);
  }
  if (!items.some(i => i[2])) items[0][2] = 1;
  return items;
}

/** Local date as YYYY-MM-DD. */
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** The contract of a day (pure: same date → same contract). */
export function dailyContract(day = dayKey()) {
  const r = rngOf(+day.replaceAll('-', '') * 2654435761 % 4294967296);
  const mid = pick(r, Object.keys(MECHS)), M = MECHS[mid];
  const theme = pick(r, M.themes.filter(t => CONTENT.themes[t]));
  const pts = route(r);
  const def = {
    id: DAILY_PREFIX + day, daily: true, day,
    title: `오늘의 배달 · ${CONTENT.themes[theme].tag}`,
    client: `의뢰인 · ${pick(r, CLIENTS)}`,
    desc: `${M.desc} 날마다 바뀌는 길이에요.`,
    theme, kmh: Math.round(rnd(r, M.kmh[0], M.kmh[1]) / 5) * 5,
    mechanic: mid, ...M.data(r),
    equipment: { strap: 4, divider: 2, pallet: 2, shelf: 2, netFence: 4 },
    pts, unlock: [{ cleared: 'c5' }],
  };
  // speed bumps as a light support mechanic on some days, never on the main mechanic's stretches
  if (mid !== 'bump' && r() < .5) {
    const bumps = clearSpots(r, 2, busy(def));
    if (bumps.length) { def.bumps = bumps; def.support = ['bump']; }
  }
  def.items = cargo(r, theme);
  // pay: like the middle contracts (#7-#10), a little more for valuable cargo
  const value = def.items.reduce((a, [k, n]) => a + ITEMS[k].value * n, 0);
  def.base = Math.round(Math.min(900000, 400000 + value * .1) / 10000) * 10000;
  return def;
}
