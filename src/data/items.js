// Cargo catalogue. Every item is a JSON file, content/items/<key>.json (docs/CONTENT.md),
// read by src/data/content.js; this file derives what the game needs from it.
//   name, art         list name · picture (ui/art.js)
//   mass  kg · value  won · str  crush strength (N) before damage starts
//   sound             { place, hit, brk }: sample groups in assets/audio/sfx (docs/ASSETS.md)
//                     place  put down while loading · hit  crushed / knocked while driving · brk  breaks
//   parts             primitive parts used both for the visual mesh and (unless d: 1 = decor) for the
//                     physics colliders: box s [w, h, d] · cyl r, h (rt, rb, axis) · sph r; p = centre.
//                     Detailed decor shapes (bar, tube, lathe, pillow, loft, …): src/render/itemShapes.js
// Physical properties that make an item a different transport problem:
//   part  w: 2     relative density of this part (heavy base / heavy top → centre of gravity)
//   part  inv: 1   collider only, not drawn (a bundle drawn as separate decor parts)
//   part  glass: 1 drawn see-through · liquid: 1 the drawn liquid surface (tilts with the slosh)
//   item  fric     surface friction (default .55; steel .2-.35, rubber / sacks .9+)
//   item  rest     bounciness (default .05; tyres, melons .3-.4)
//   item  slosh    { share, freq, damp }: that share of the mass is liquid that keeps
//                  surging after the truck stops or turns (src/physics/slosh.js)
import * as THREE from 'three';
import { CONTENT } from './content.js';

const DEFAULT_SND = { place: 'impactSoft_medium', hit: 'impactSoft_medium', brk: 'impactSoft_heavy' };
export const ITEMS = {}, SOUNDS = {};
for (const [k, { sound, ...d }] of Object.entries(CONTENT.items)) { ITEMS[k] = d; if (sound) SOUNDS[k] = sound; }

// Preprocess: centre colliders on the origin, derive size / density (weighted by part w) /
// centre of gravity / delivery fee / the traits shown to the player.
for (const [k, d] of Object.entries(ITEMS)) {
  d.key = k; d.snd = SOUNDS[k] || DEFAULT_SND;
  const bb = new THREE.Box3(), com = new THREE.Vector3(); let vol = 0, wvol = 0;
  for (const p of d.parts) {
    if (p.t === 'cyl') p.R = Math.max(p.rt ?? p.r, p.rb ?? p.r);
    if (p.d) continue;
    const [x, y, z] = p.p; let hx, hy, hz, v;
    if (p.t === 'box') { [hx, hy, hz] = p.s.map(v => v / 2); v = p.s[0] * p.s[1] * p.s[2]; }
    else if (p.t === 'cyl') {
      const r = p.R; v = Math.PI * r * r * p.h;
      if (p.axis === 'x') { hx = p.h / 2; hy = r; hz = r; } else if (p.axis === 'z') { hx = r; hy = r; hz = p.h / 2; } else { hx = r; hy = p.h / 2; hz = r; }
    } else { hx = hy = hz = p.r; v = 4 / 3 * Math.PI * p.r ** 3; }
    vol += v; wvol += v * (p.w ?? 1); com.addScaledVector(new THREE.Vector3(x, y, z), v * (p.w ?? 1));
    bb.expandByPoint(new THREE.Vector3(x - hx, y - hy, z - hz)); bb.expandByPoint(new THREE.Vector3(x + hx, y + hy, z + hz));
  }
  const c = bb.getCenter(new THREE.Vector3()); d.size = bb.getSize(new THREE.Vector3());
  for (const p of d.parts) p.p = [p.p[0] - c.x, p.p[1] - c.y, p.p[2] - c.z];
  d.density = d.mass / wvol;                                  // collider density = d.density × part w
  d.com = com.multiplyScalar(1 / wvol).sub(c);                // centre of gravity relative to the box centre
  d.fee = Math.max(3000, Math.round(d.value * 0.06 / 1000) * 1000);
  d.traits = traitsOf(d);
}

/** What makes an item tricky (loading HUD): [{ art, text }], art a picture name from ui/art.js (TRAITS). */
function traitsOf(d) {
  const t = [], solid = d.parts.filter(p => !p.d), add = (art, text) => t.push({ art, text });
  if (d.slosh) add('trait-slosh', '액체가 출렁임');
  if (d.com.y > d.size.y * .08 && d.size.y > d.size.x && d.size.y > .9) add('trait-top-heavy', '무게중심 높음');
  else if (d.size.y > 1.2 && Math.min(d.size.x, d.size.z) < d.size.y * .4) add('trait-tippy', '쉽게 넘어짐');
  if ((d.fric ?? .55) < .4) add('trait-slippery', '잘 미끄러짐');
  if ((d.fric ?? .55) > .85) add('trait-grippy', '잘 안 미끄러짐');
  // one ball, or cylinders lying on one common axle (a rug roll, a cable drum)
  const s0 = solid[0], k = { x: 0, z: 2 }[s0.axis], onAxle = p => p.t === 'cyl' && p.axis === s0.axis && Math.abs(p.p[1] - s0.p[1]) < .01 && Math.abs(p.p[2 - k] - s0.p[2 - k]) < .01;
  if (solid.every(p => p.t === 'sph') || (k !== undefined && solid.every(onAxle))) add('trait-rolls', '굴러다님');
  else if (solid.every(p => p.t === 'cyl' && !p.axis)) add('trait-rolls-tipped', '넘어지면 구름');
  if ((d.rest ?? .05) > .25) add('trait-bouncy', '잘 튐');
  return t;
}
