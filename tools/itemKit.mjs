// Building blocks for cargo sources in tools/items/ (run them with tools/make-item.mjs).
// A source describes one item with short helpers and loops; make-item.mjs writes the
// long, plain JSON the game reads (content/items/<key>.json). Format: docs/CONTENT.md.
//
// Units are metres, y up, +z to the truck's nose. Colours: 0xrrggbb or '#rrggbb'.
// Angles in `rot` are DEGREES (as in the JSON).

// ---- parts the physics uses (also drawn, unless d: 1) -----------------------------
/** Box w × h × d, centre at (x, y, z). */
export const B = (w, h, d, x, y, z, c, o = {}) => ({ t: 'box', s: [w, h, d], p: [x, y, z], c, ...o });
/** Upright cylinder (o.axis 'x' / 'z' lays it down; o.rt / o.rb give different end radii). */
export const CY = (r, h, x, y, z, c, o = {}) => ({ t: 'cyl', r, h, p: [x, y, z], c, ...o });
/** Ball. */
export const SP = (r, x, y, z, c, o = {}) => ({ t: 'sph', r, p: [x, y, z], c, ...o });
/** A collider nobody sees (wraps a bundle that is drawn with decor parts). */
export const hit = part => ({ ...part, c: 0, inv: 1 });
/** Make parts decor: drawn, no collision. Takes one part or a list. */
export const deco = parts => [parts].flat(Infinity).map(p => ({ ...p, d: 1 }));

// ---- decor-only shapes (src/render/itemShapes.js); all get d: 1 ------------------
const dec = (t, p, c, o) => ({ t, p, c, d: 1, ...o });
/** Rod from point a to point b. */
export const BAR = (a, b, r, c, o = {}) => dec('bar', a.map((v, i) => (v + b[i]) / 2), c, { v: a.map((q, i) => b[i] - q), r, ...o });
/** Bent tube through the points. */
export const TUBE = (pts, r, c, o = {}) => dec('tube', [0, 0, 0], c, { pts, r, ...o });
/** Torus lying flat (o.axis turns it): r to the middle of the tube, tr the tube's radius. */
export const RING = (r, tr, x, y, z, c, o = {}) => dec('ring', [x, y, z], c, { r, tr, ...o });
/** Box with rounded edges (r = edge radius). */
export const RBOX = (w, h, d, r, x, y, z, c, o = {}) => dec('rbox', [x, y, z], c, { s: [w, h, d], r, ...o });
/** Ball stretched to the radii sx, sy, sz. */
export const BALL = (sx, sy, sz, x, y, z, c, o = {}) => dec('ball', [x, y, z], c, { s: [sx, sy, sz], ...o });
/** Outline [[radius, y], …] spun round the upright axis (bottles, pots, lamp shades). */
export const LATHE = (pts, c, o = {}) => dec('lathe', [0, 0, 0], c, { pts, ...o });

// ---- repeating -----------------------------------------------------------------
const { sin, cos, PI } = Math;
/** n results of f(i), flattened. */
export const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
/** f(-1) and f(1): mirrored pairs (legs, handles). */
export const both = f => [-1, 1].flatMap(f);
/** n things on a circle of radius r round the upright axis: f(x, z, degrees, i). */
export const around = (n, r, f, start = 0) => rep(n, i => { const a = start + i * 360 / n, q = a * PI / 180; return f(sin(q) * r, cos(q) * r, a, i); });
/** Move parts by (dx, dy, dz). */
export const shift = (parts, dx = 0, dy = 0, dz = 0) => [parts].flat(Infinity).map(p => ({ ...p, p: [p.p[0] + dx, p.p[1] + dy, p.p[2] + dz] }));

// ---- sounds: sample groups in assets/audio/sfx (docs/ASSETS.md) -----------------
const S = (place, hit, brk) => ({ place: 'impact' + place, hit: 'impact' + hit, brk: 'impact' + brk });
export const SOUND = {
  box:        S('Soft_medium', 'Soft_medium', 'Soft_heavy'),     // cardboard
  boxHeavy:   S('Soft_heavy', 'Soft_heavy', 'Soft_heavy'),
  soft:       S('Soft_heavy', 'Soft_medium', 'Soft_heavy'),      // mattress, cushions, bedding
  woodLight:  S('Wood_light', 'Wood_light', 'Wood_heavy'),       // chairs, small furniture
  wood:       S('Wood_medium', 'Wood_medium', 'Wood_heavy'),     // tables, shelves
  woodHeavy:  S('Wood_heavy', 'Wood_medium', 'Wood_heavy'),      // wardrobes
  metal:      S('Metal_medium', 'Metal_medium', 'Metal_heavy'),
  metalHeavy: S('Metal_heavy', 'Metal_heavy', 'Metal_heavy'),    // fridges, safes
  appliance:  S('Metal_heavy', 'Metal_medium', 'Metal_heavy'),    // washing machines
  screen:     S('Plank_medium', 'Plank_medium', 'Glass_medium'), // TVs, monitors, computers
  glass:      S('Wood_light', 'Glass_light', 'Glass_medium'),    // mirrors, glass
};
