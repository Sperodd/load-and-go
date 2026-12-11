// 〰 Rough road: broken asphalt / dirt over the full width. Every wheel gets its
// own random jolts, so the cargo is rattled continuously. The driver slows to 80 %.
//   contract: rough: [[from, to, amplitude m], ...]   (from / to are fractions)
import { noise1 } from '../core/util.js';
import { icon } from '../ui/icons.js';

const SLOW = .8;                    // fraction of the course speed limit
const EASE = 5;                     // amplitude ramps in / out over this many metres
const WARN_AHEAD = 25, SIGN_AHEAD = 22;
const PAINT_GAP = 2;                // lane paint stops this far before / after the section

export default {
  id: 'rough', key: 'rough', name: '비포장', icon: 'rough-road',

  parse: (raw, L) => raw.map(([a, b, amp]) => [a * L, b * L, amp]),

  speedLimit: (list, s, vmax) => list.some(r => s > r[0] && s < r[1]) ? vmax * SLOW : Infinity,

  roadInput(list, s, side) {
    let u = 0;
    for (const r of list) if (s > r[0] && s < r[1]) {
      const e = Math.min(1, (s - r[0]) / EASE, (r[1] - s) / EASE);
      u += e * r[2] * (noise1(s * 1.6, side * 7) + .6 * noise1(s * 4.3, side * 13 + 5));
    }
    return u;
  },

  onDrive(list, { s, warn }) { list.forEach((r, i) => warn('r' + i, s > r[0] - WARN_AHEAD && s < r[0], `${icon('rough-road')} 비포장 구간!`)); },

  markingCuts(list) {
    const cuts = list.map(r => [r[0] - PAINT_GAP, r[1] + PAINT_GAP]);
    return { centre: cuts, edge: cuts };
  },

  /** Broken asphalt decal over the full width; the theme may swap the texture (road.roughTex, e.g. packed snow). */
  buildRoad(list, { add, texMat, buildStrip, R, road, DECAL, decalOpts }) {
    const dirtM = texMat(road.roughTex || 'dirtRoad', { transparent: true, depthWrite: false, roughness: 1, ...decalOpts });
    for (const [a, b] of list) add(buildStrip([{ o: -R - .05, dy: DECAL * .5, u: 0 }, { o: R + .05, dy: DECAL * .5, u: 2 * R / 5 }], a - 2, b + 2, { vScale: 5 }), dirtM);
  },

  buildRoadside(list, { sign }) { for (const r of list) sign(r[0] - SIGN_AHEAD, -1, 'warnRough', .85, 1); },

  tag: () => `${icon('rough-road')} 비포장`,
  routeZones: list => list.map(r => [r[0], r[1], '#b07a45']),
};
