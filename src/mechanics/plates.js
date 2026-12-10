// 🔩 Steel deck plates: a long stretch of temporary 2 m steel plates over a dug
// road. The plates sit a little proud and none of them lies quite level, so
// every seam is a sharp step under each wheel — a fast, hard rattle (about 3-4
// knocks a second per wheel at 25 km/h) that walks loose cargo around the bed.
//   contract: plates: [[from, to], ...]   (fractions)
import * as THREE from 'three';
import { rngOf, smoothstep } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { getTex } from '../render/textures.js';
import '../render/mechTextures.js';
import { LANE } from '../world/roadFrame.js';

const PLATE = 2;                    // plate length (m)
const BASE = .025;                  // plate thickness above the asphalt
const TILT = .016;                  // random height difference between plates / across a plate (m)
const RAMP = .5;                    // asphalt wedge onto the first and off the last plate (m)
const SEAM = .06;                   // height change happens over this much of a seam (m)
const SLOW = 25 / 3.6;
const TRACK = .85, WARN_AHEAD = 30, SIGN_AHEAD = 28;

/** Height of plate surface at arc length s, lateral offset o (road frame). */
function heightAt(z, s, o, R) {
  if (s < z.a - RAMP || s > z.b + RAMP) return 0;
  if (s < z.a) return BASE * (s - z.a + RAMP) / RAMP;
  if (s > z.b) return BASE * (z.b + RAMP - s) / RAMP;
  const k = Math.min(z.h.length - 1, Math.floor((s - z.a) / PLATE)), x = s - z.a - k * PLATE;
  const at = i => { const [r, l] = z.h[Math.min(z.h.length - 1, i)]; return BASE + r + (l - r) * (o + R) / (2 * R); };
  const next = at(k + 1), here = at(k);
  return x > PLATE - SEAM ? here + (next - here) * smoothstep(PLATE - SEAM, PLATE, x) : here;
}

export default {
  id: 'plates', key: 'plates', name: '복공판', icon: '🔩',

  parse(raw, L) {
    return raw.map(([a, b], k) => {
      const r = rngOf(9001 + k * 31), n = Math.max(1, Math.round((b - a) * L / PLATE)), h = [];
      for (let i = 0; i < n; i++) h.push([(r() - .3) * TILT, (r() - .3) * TILT]);   // [right edge, left edge]
      return { a: a * L, b: a * L + n * PLATE, h };
    });
  },

  speedLimit: (list, s) => list.some(z => s > z.a - 12 && s < z.b + 3) ? SLOW : Infinity,

  roadInput(list, s, side) {
    let u = 0;
    for (const z of list) u += heightAt(z, s, -LANE + side * TRACK, 3.6);
    return u;
  },

  onDrive(list, { s, prevS, T, warn }) {
    list.forEach((z, i) => {
      warn('pl' + i, s > z.a - WARN_AHEAD && s < z.a, '🔩 복공판 구간! 덜컹거립니다');
      const front = s + T.wb / 2, pf = prevS + T.wb / 2;
      if (front > z.a && front < z.b + 1 && Math.floor((front - z.a) / PLATE) !== Math.floor((pf - z.a) / PLATE)) Snd.play('impactMetal_medium', .22 + Math.random() * .15);
    });
  },

  markingCuts: list => { const cuts = list.map(z => [z.a - RAMP - .2, z.b + RAMP + .2]); return { centre: cuts, edge: cuts }; },

  /** One strip per plate (tilted as in the physics), plus the asphalt wedges at both ends. */
  buildRoad(list, { add, buildStrip, R }) {
    const tex = getTex('steelPlate'), plateM = new THREE.MeshStandardMaterial({ map: tex, roughness: .55, metalness: .55 });
    const wedgeM = new THREE.MeshStandardMaterial({ color: 0x2f3236, roughness: .95 });
    for (const z of list) {
      const cols = [-R - .1, 0, R + .1].map((o, i) => ({ o, u: i * (R + .1) / 2, dy: (s, f, oo) => heightAt(z, Math.min(z.b - .001, Math.max(z.a, s)), oo, R) + .002 }));
      for (let i = 0; i < z.h.length; i++) {
        const s0 = z.a + i * PLATE;
        add(buildStrip(cols, s0, s0 + PLATE, { ds: PLATE / 4, vScale: PLATE, vOffset: s0 }), plateM, { solid: true });
      }
      const wedge = (s0, s1) => add(buildStrip([-R - .1, R + .1].map((o, i) => ({ o, u: i, dy: (s) => heightAt(z, s, o, R) + .001 })), s0, s1, { ds: .1 }), wedgeM, { solid: true });
      wedge(z.a - RAMP, z.a); wedge(z.b, z.b + RAMP);
    }
  },

  buildRoadside(list, { sign }) { for (const z of list) sign(z.a - SIGN_AHEAD, -1, 'warnPlates', .85, 1); },

  tag: () => '🔩 복공판',
  routeZones: list => list.map(z => [z.a, z.b, '#8d949c']),
};
