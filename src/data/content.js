// Game content kept as JSON files in /content (how to write them: docs/CONTENT.md).
// content/index.json lists every file; all of them are loaded once, before the game starts.
//
// Read rules, the same for every kind of file:
//   "#rrggbb"   a colour, turned into the number 0xrrggbb the code uses
//   "rot"       angles in DEGREES [x, y, z], turned into radians
//   "_…" keys   notes for people (JSON has no comments), dropped
const ROOT = new URL('../../content/', import.meta.url);
const HEX = /^#[0-9a-f]{6}$/i, RAD = Math.PI / 180;

async function read(path) {
  const r = await fetch(new URL(path, ROOT));
  if (!r.ok) throw new Error(`content/${path}: ${r.status}`);
  try { return await r.json(); } catch (e) { throw new Error(`content/${path}: JSON 형식 오류 (${e.message})`); }
}

function clean(v, key) {
  if (Array.isArray(v)) return key === 'rot' ? v.map(a => a * RAD) : v.map(x => clean(x));
  if (typeof v === 'string') return HEX.test(v) ? parseInt(v.slice(1), 16) : v;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, clean(x, k)]));
  return v;
}

const index = await read('index.json');

/** { items: { fridge: {...} }, sets: {...}, landmarks: {...}, themes: {...}, maps: {...} } */
export const CONTENT = Object.fromEntries(await Promise.all(Object.entries(index).filter(([k]) => !k.startsWith('_')).map(async ([kind, names]) =>
  [kind, Object.fromEntries(await Promise.all(names.map(async n => [n, clean(await read(`${kind}/${n}.json`))])))])));
