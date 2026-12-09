// 🚧 Speed bump: a raised hump across the whole road. Both axles bounce over it
// in turn, so the cargo gets two vertical kicks. The driver slows to 24 km/h.
//   contract: bumps: [frac, ...]   (position along the route, 0 = start, 1 = end)
import * as THREE from 'three';
import { Snd } from '../systems/audio.js';
import { BUMP_LEN, BUMP_H } from '../world/roadFrame.js';

const SLOW = 24 / 3.6;            // crossing speed (m/s)
const SLOW_BEFORE = 12, SLOW_AFTER = 4;
const WARN_AHEAD = 32, SIGN_AHEAD = 24;

export default {
  id: 'bump', key: 'bumps', name: '과속방지턱', icon: '🚧',

  parse: (raw, L) => raw.map(f => f * L),

  speedLimit: (list, s) => list.some(b => s > b - SLOW_BEFORE && s < b + SLOW_AFTER) ? SLOW : Infinity,

  roadInput(list, s) {
    let u = 0;
    for (const b of list) { const x = s - b; if (x > 0 && x < BUMP_LEN) u += BUMP_H * (1 - Math.cos(2 * Math.PI * x / BUMP_LEN)) / 2; }
    return u;
  },

  onDrive(list, { s, prevS, T, warn }) {
    list.forEach((b, i) => {
      warn('b' + i, s > b - WARN_AHEAD && s < b, '🚧 과속방지턱!');
      if (prevS + T.wb / 2 < b && s + T.wb / 2 >= b) Snd.thud(.7);   // front axle
      if (prevS - T.wb / 2 < b && s - T.wb / 2 >= b) Snd.thud(.6);   // rear axle
    });
  },

  markingCuts(list) {
    const cuts = list.map(b => [b - .05, b + BUMP_LEN + .05]);
    return { centre: cuts, edge: cuts };
  },

  /** Real raised hump matching the physics profile; vertex shade dark at the foot, bright on the crest. */
  buildRoad(list, { add, texMat, buildStrip, R }) {
    const bumpM = texMat('bumpPaint', { roughness: .7, vertexColors: true });
    const shade = new THREE.Color();
    for (const b of list) {
      const k = s => (1 - Math.cos(2 * Math.PI * (s - b) / BUMP_LEN)) / 2;
      const hump = s => BUMP_H * k(s) + .003;
      const c = s => shade.setScalar(.5 + .55 * Math.sqrt(k(s))), cEnd = s => shade.setScalar(.5);
      const cols = [{ o: -R + .05, dy: 0, u: 0, c: cEnd }, { o: -R + .2, dy: hump, u: .15, c }, { o: R - .2, dy: hump, u: (2 * R - .25) / 1.4, c }, { o: R - .05, dy: 0, u: (2 * R - .1) / 1.4, c: cEnd }];
      const m = add(buildStrip(cols, b, b + BUMP_LEN, { ds: BUMP_LEN / 12, vScale: BUMP_LEN, vOffset: b }), bumpM);
      m.castShadow = true;
    }
  },

  buildRoadside(list, { sign }) { for (const b of list) sign(b - SIGN_AHEAD, -1, 'warnBump', .85, 1); },

  tag: raw => `🚧 방지턱 ×${raw.length}`,
  routeMarks: list => list.map(b => [b, '🚧']),
};
