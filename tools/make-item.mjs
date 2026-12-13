// Writes cargo JSON (content/items/<key>.json) from short sources in tools/items/<key>.mjs.
//
//   node tools/make-item.mjs tools/items/dresser.mjs   one item
//   node tools/make-item.mjs                           every source in tools/items/
//
// A source exports the item (helpers in tools/itemKit.mjs):
//   export default { name: '서랍장', art: 'dresser', mass: 45, value: 300000, str: 900, sound: SOUND.wood, parts: [ … ] };
// The key is the file name. The item is checked, written, and added to content/index.json.
// The JSON is what the game reads: editing it by hand is fine, but running the source
// again overwrites those edits.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'tools', 'items'), OUT = path.join(ROOT, 'content', 'items'), INDEX = path.join(ROOT, 'content', 'index.json');
const SOLID = new Set(['box', 'cyl', 'sph']);
const DECOR = new Set(['bar', 'tube', 'ring', 'band', 'rbox', 'ball', 'prof', 'lathe', 'loft', 'pillow', 'leaves']);
const COLOUR_KEYS = new Set(['c', 'em']);

const hex = n => '#' + n.toString(16).padStart(6, '0');
/** Plain JSON values: numbers rounded, colours as "#rrggbb". */
function plain(v, key) {
  if (Array.isArray(v)) return v.map(x => plain(x));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, plain(x, k)]));
  if (typeof v === 'number') return COLOUR_KEYS.has(key) && Number.isInteger(v) && v >= 0 && v <= 0xffffff ? hex(v) : +v.toFixed(5);
  if (typeof v === 'function') throw new Error(`'${key}' 값이 함수예요. JSON에는 숫자와 목록만 넣을 수 있어요`);
  return v;
}

/** JSON with every short value (one part, a short list) on one line. */
const inline = v => Array.isArray(v) ? '[' + v.map(inline).join(', ') + ']'
  : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ': ' + inline(x)).join(', ') + '}' : JSON.stringify(v);
function format(v, ind = 0) {
  const one = inline(v);
  if (one.length + ind <= 150 || typeof v !== 'object' || v === null) return one;
  const pad = ' '.repeat(ind + 2);
  if (Array.isArray(v)) return '[\n' + v.map(x => pad + format(x, ind + 2)).join(',\n') + '\n' + ' '.repeat(ind) + ']';
  return '{\n' + Object.entries(v).map(([k, x]) => pad + JSON.stringify(k) + ': ' + format(x, ind + 2)).join(',\n') + '\n' + ' '.repeat(ind) + '}';
}

/** Problems that would break the item in the game. */
function check(key, d, arts) {
  const bad = [], num = (x, what) => { if (typeof x !== 'number' || !isFinite(x)) bad.push(`${what}: 숫자가 아니에요 (${x})`); };
  for (const k of ['name', 'art']) if (typeof d[k] !== 'string' || !d[k]) bad.push(`${k}가 없어요`);
  for (const k of ['mass', 'value', 'str']) { num(d[k], k); if (d[k] <= 0) bad.push(`${k}는 0보다 커야 해요`); }
  if (arts && d.art && !arts.has(d.art)) bad.push(`그림 '${d.art}'이 src/ui/art.js의 CARGO에 없어요`);
  if (d.sound) for (const k of ['place', 'hit', 'brk']) if (typeof d.sound[k] !== 'string') bad.push(`sound.${k}가 없어요`);
  if (!Array.isArray(d.parts) || !d.parts.length) { bad.push('parts가 비었어요'); return bad; }
  if (!d.parts.some(p => SOLID.has(p.t) && !p.d)) bad.push('충돌체(d 없는 box / cyl / sph)가 하나도 없어요');
  d.parts.forEach((p, i) => {
    const at = `parts[${i}] (${p.t})`;
    if (!SOLID.has(p.t) && !DECOR.has(p.t)) bad.push(`${at}: 모르는 부품 종류`);
    if (DECOR.has(p.t) && !p.d) bad.push(`${at}: 장식 부품에는 "d": 1이 있어야 해요`);
    if (!Array.isArray(p.p) || p.p.length !== 3) bad.push(`${at}: p는 [x, y, z]여야 해요`); else p.p.forEach((v, j) => num(v, `${at}.p[${j}]`));
    if (p.t === 'box') { if (!Array.isArray(p.s) || p.s.length !== 3 || p.s.some(v => !(v > 0))) bad.push(`${at}: s는 양수 [w, h, d]여야 해요`); }
    if (p.t === 'cyl') { num(p.r ?? p.rb, `${at}.r`); num(p.h, `${at}.h`); }
    if (p.t === 'sph') num(p.r, `${at}.r`);
  });
  return bad;
}

/** Size of the colliders, for the summary line. */
function size(d) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of d.parts) {
    if (p.d || !SOLID.has(p.t)) continue;
    const R = Math.max(p.rt ?? p.r ?? 0, p.rb ?? p.r ?? 0);
    const h = p.t === 'box' ? p.s.map(v => v / 2) : p.t === 'sph' ? [p.r, p.r, p.r] : p.axis === 'x' ? [p.h / 2, R, R] : p.axis === 'z' ? [R, R, p.h / 2] : [R, p.h / 2, R];
    for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.p[i] - h[i]); hi[i] = Math.max(hi[i], p.p[i] + h[i]); }
  }
  return hi.map((v, i) => (v - lo[i]).toFixed(2)).join(' × ');
}

async function pictures() {
  try { return new Set(Object.keys((await import(pathToFileURL(path.join(ROOT, 'src', 'ui', 'art.js')).href)).CARGO)); } catch { return null; }
}

async function make(file, arts) {
  const key = path.basename(file, path.extname(file));
  const mod = await import(pathToFileURL(path.resolve(file)).href + '?t=' + Date.now());
  const d = plain(typeof mod.default === 'function' ? mod.default() : mod.default);
  const bad = check(key, d, arts);
  if (bad.length) { console.error(`✗ ${key}\n  - ` + bad.join('\n  - ')); return null; }
  const text = format(d) + '\n';
  fs.writeFileSync(path.join(OUT, key + '.json'), text);
  const solid = d.parts.filter(p => !p.d).length;
  console.log(`✓ ${key}  ${d.name}  ${d.mass} kg  ${size(d)} m  부품 ${d.parts.length}개 (충돌체 ${solid})  ${(text.length / 1024).toFixed(1)} KB`);
  return key;
}

const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(SRC).filter(f => f.endsWith('.mjs')).map(f => path.join(SRC, f));
const arts = await pictures();
const made = (await Promise.all(files.map(f => make(f, arts).catch(e => { console.error(`✗ ${f}: ${e.message}`); return null; })))).filter(Boolean);

// register new keys in content/index.json (kept in alphabetical order)
const index = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
const added = made.filter(k => !index.items.includes(k));
if (added.length) {
  index.items = [...index.items, ...added].sort();
  fs.writeFileSync(INDEX, format(index) + '\n');
  console.log(`content/index.json에 추가: ${added.join(', ')}`);
}
if (made.length < files.length) process.exitCode = 1;
