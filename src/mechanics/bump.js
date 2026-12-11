// 🚧 Speed bump: a raised hump across the whole road. Both axles bounce over it
// in turn, so the cargo gets two vertical kicks. The driver slows to 24 km/h.
//   contract: bumps: [frac, ...]   (position along the route, 0 = start, 1 = end)
import * as THREE from 'three';
import { Snd } from '../systems/audio.js';
import { BUMP_LEN, BUMP_H } from '../world/roadFrame.js';
import { canvasTex } from '../render/textures.js';
import { icon } from '../ui/icons.js';

const SLOW = 24 / 3.6;            // crossing speed (m/s)
const SLOW_BEFORE = 12, SLOW_AFTER = 4;
const WARN_AHEAD = 32, SIGN_AHEAD = 24;
const TEETH_AT = 2.4, TEETH_LEN = .9;   // white triangles painted across each lane before the bump (m before it, length)

/** Three white triangles across a lane, pointing up the texture (toward the bump). */
let teethTex = null;
const getTeethTex = () => teethTex ??= canvasTex(256, 96, (g, w, h) => {
  g.fillStyle = '#fff';
  for (let i = 0; i < 3; i++) { const x = (i + .5) * w / 3, hw = w / 3 * .36; g.beginPath(); g.moveTo(x - hw, h - 4); g.lineTo(x + hw, h - 4); g.lineTo(x, 4); g.closePath(); g.fill(); }
});

export default {
  id: 'bump', key: 'bumps', name: '과속방지턱', icon: 'speed-bump',

  parse: (raw, L) => raw.map(f => f * L),

  speedLimit: (list, s) => list.some(b => s > b - SLOW_BEFORE && s < b + SLOW_AFTER) ? SLOW : Infinity,

  roadInput(list, s) {
    let u = 0;
    for (const b of list) { const x = s - b; if (x > 0 && x < BUMP_LEN) u += BUMP_H * (1 - Math.cos(2 * Math.PI * x / BUMP_LEN)) / 2; }
    return u;
  },

  onDrive(list, { s, prevS, T, warn }) {
    list.forEach((b, i) => {
      warn('b' + i, s > b - WARN_AHEAD && s < b, `${icon('speed-bump')} 과속방지턱!`);
      if (prevS + T.wb / 2 < b && s + T.wb / 2 >= b) Snd.thud(.7);   // front axle
      if (prevS - T.wb / 2 < b && s - T.wb / 2 >= b) Snd.thud(.6);   // rear axle
    });
  },

  markingCuts(list) {
    const cuts = list.map(b => [b - .05, b + BUMP_LEN + .05]);
    return { centre: cuts, edge: cuts };
  },

  /** Real raised hump matching the physics profile; vertex shade dark at the foot, bright on the crest. */
  buildRoad(list, { add, texMat, buildStrip, R, DECAL }) {
    const bumpM = texMat('bumpPaint', { roughness: .7, vertexColors: true });
    const teethM = new THREE.MeshStandardMaterial({ map: getTeethTex(), transparent: true, alphaTest: .5, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 });
    const shade = new THREE.Color();
    for (const b of list) {
      const k = s => (1 - Math.cos(2 * Math.PI * (s - b) / BUMP_LEN)) / 2;
      const hump = s => BUMP_H * k(s) + .003;
      const c = s => shade.setScalar(.5 + .55 * Math.sqrt(k(s))), cEnd = s => shade.setScalar(.5);
      const cols = [{ o: -R + .05, dy: 0, u: 0, c: cEnd }, { o: -R + .2, dy: hump, u: .15, c }, { o: R - .2, dy: hump, u: (2 * R - .25) / 1.4, c }, { o: R - .05, dy: 0, u: (2 * R - .1) / 1.4, c: cEnd }];
      const m = add(buildStrip(cols, b, b + BUMP_LEN, { ds: BUMP_LEN / 12, vScale: BUMP_LEN, vOffset: b }), bumpM);
      m.castShadow = true;
      // approach markings: our lane before the bump, the oncoming lane after it (v runs backwards there)
      const t0 = b - TEETH_AT - TEETH_LEN, t1 = b + BUMP_LEN + TEETH_AT;
      add(buildStrip([{ o: -R + .3, dy: DECAL, u: 0 }, { o: -.25, dy: DECAL, u: 1 }], t0, t0 + TEETH_LEN, { ds: TEETH_LEN, vScale: TEETH_LEN, vOffset: t0 }), teethM);
      add(buildStrip([{ o: .25, dy: DECAL, u: 0 }, { o: R - .3, dy: DECAL, u: 1 }], t1, t1 + TEETH_LEN, { ds: TEETH_LEN, vScale: -TEETH_LEN, vOffset: t1 + TEETH_LEN }), teethM);
    }
  },

  buildRoadside(list, { sign }) { for (const b of list) sign(b - SIGN_AHEAD, -1, 'warnBump', .85, 1); },

  tag: raw => `${icon('speed-bump')} 방지턱 ×${raw.length}`,
  routeMarks: list => list.map(b => [b, icon('speed-bump')]),
};
