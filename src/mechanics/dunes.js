// 〰 Sand dunes: drifted sand has set into long, even swells across the road.
// One swell is gentle, but they come one after another at the same spacing:
// at the contract's speed the truck meets them at about 2 per second, which is
// the stock leaf springs' natural frequency, so the bounce builds up swell by
// swell (resonance). The swells run slightly diagonally, so the truck also rocks
// side to side. Softer, better damped suspension (garage) is off-tune and calm.
//   contract: dunes: [[from, to, wavelength m, height m (trough to crest)], ...]   (from / to are fractions)
import '../render/mechTextures.js';
import { LANE } from '../world/roadFrame.js';
import { icon } from '../ui/icons.js';

const EASE = 8;                     // swells grow / fade over this many metres
const SKEW = .55;                   // phase difference between the left and right wheel (rad)
const TRACK = .85;                  // wheel track offset from the lane centre (m)
const WARN_AHEAD = 30, SIGN_AHEAD = 30;

/** Swell height at arc length s and phase offset ph. */
function swell(z, s, ph) {
  if (s <= z.a || s >= z.b) return 0;
  const e = Math.min(1, (s - z.a) / EASE, (z.b - s) / EASE);
  return e * z.h * (1 - Math.cos(2 * Math.PI * (s - z.a) / z.lam + ph)) / 2;
}
const phaseAt = o => SKEW * (o + LANE) / TRACK / 2;   // ±SKEW/2 at our two wheel tracks

export default {
  id: 'dunes', key: 'dunes', name: '모래 둔덕', icon: 'dunes',

  parse: (raw, L) => raw.map(([a, b, lam, h]) => ({ a: a * L, b: b * L, lam, h })),

  roadInput(list, s, side) {
    let u = 0;
    for (const z of list) u += swell(z, s, side * SKEW / 2);
    return u;
  },

  onDrive(list, { s, warn }) { list.forEach((z, i) => warn('dn' + i, s > z.a - WARN_AHEAD && s < z.a, `${icon('dunes')} 모래 둔덕! 출렁임이 점점 커집니다`)); },

  markingCuts: list => { const cuts = list.map(z => [z.a - 1, z.b + 1]); return { centre: cuts, edge: cuts }; },

  /** The swells as a real sand surface over the asphalt, matching the wheel input. */
  buildRoad(list, { add, texMat, buildStrip, R }) {
    const sandM = texMat('sandRoad', { roughness: 1, color: 0xf2dfb6 });
    for (const z of list) {
      const cols = [];
      for (let o = -R - .3, i = 0; o <= R + .31; o += .6, i++) cols.push({ o, u: i * .6 / 4, dy: (s, f, oo) => swell(z, s, phaseAt(oo)) + .006 });
      add(buildStrip(cols, z.a - .5, z.b + .5, { ds: .35, vScale: 4 }), sandM, { solid: true });
    }
  },

  buildRoadside(list, { sign }) { for (const z of list) sign(z.a - SIGN_AHEAD, -1, 'warnDunes', .85, 1); },

  tag: () => `${icon('dunes')} 모래 둔덕`,
  routeZones: list => list.map(z => [z.a, z.b, '#e0b35a']),
};
