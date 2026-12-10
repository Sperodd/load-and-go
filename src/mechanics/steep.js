// ⛰ Steep grade: long, steep climbs and descents. The slope itself comes from
// the route's heights (the contract's pts [x, z, y]); in the bed frame gravity
// then leans backwards uphill and forwards downhill. This mechanic is what the
// driver does about it: crawl in low gear, and stop halfway for oncoming
// traffic on the narrow section. Braking on a descent adds to the forward lean,
// pulling away on a climb adds to the backward lean, so loose cargo slides
// towards the tailgate or the cab.
//   contract: steep: [[from, to, stopAt], ...]   (fractions; stopAt optional: where the truck waits)
import * as THREE from 'three';
import { tanAt, placeOnRoad } from '../world/roadFrame.js';
import { mat } from '../render/textures.js';
import '../render/mechTextures.js';

const CRAWL = 22 / 3.6;          // speed on the grade (m/s)
const HOLD = 2.4;                // creeping stop before the waiting point (m)
const BRAKE = 4.2;               // firmer stop at the waiting point (m/s²)
const BRAKE_ZONE = 30;
const WARN_AHEAD = 40, SIGN_AHEAD = 34;

/** Average grade (%, + uphill) over [a, b]. */
function grade(a, b) {
  let up = 0, n = 0;
  for (let s = a; s <= b; s += 2) { const t = tanAt(s); up += t.y / Math.hypot(t.x, t.z); n++; }
  return Math.round(up / n * 100);
}

export default {
  id: 'steep', key: 'steep', name: '급경사', icon: '⛰',

  parse: (raw, L) => raw.map(([a, b, stop]) => ({ a: a * L, b: b * L, stop: stop != null ? stop * L : null })),

  speedLimit(list, s, vmax) {
    let v = Infinity;
    for (const z of list) {
      if (s > z.a - 6 && s < z.b) v = Math.min(v, CRAWL);
      if (z.stop != null && s > z.stop - HOLD && s < z.stop) v = 0;
    }
    return v;
  },

  brakeLimit: (list, s) => list.some(z => z.stop != null && s > z.stop - BRAKE_ZONE && s <= z.stop) ? BRAKE : 0,

  onDrive(list, { s, warn }) {
    list.forEach((z, i) => {
      z.pct ??= grade(z.a, z.b);
      warn('st' + i, s > z.a - WARN_AHEAD && s < z.a, `⛰ ${z.pct > 0 ? '오르막' : '내리막'} ${Math.abs(z.pct)}% 급경사!`);
      if (z.stop != null) warn('sw' + i, s > z.stop - 25 && s < z.stop, '🚙 맞은편 차량! 경사에서 잠시 정차');
    });
  },

  buildRoadside(list, { sign, group, RS }) {
    for (const z of list) {
      sign(z.a - SIGN_AHEAD, -1, 'warnSteep', .85, 1);
      if (z.stop == null) continue;
      // a parked oncoming car at the narrow spot, so the stop has a reason
      const car = new THREE.Group(), body = mat(0xf2f2f0, .4, .3), glass = mat(0x2a3440, .2, .5);
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, .8, 4.2), body); b.position.y = .7; b.castShadow = true;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, .6, 2.2), glass); cab.position.set(0, 1.35, -.2); cab.castShadow = true;
      car.add(b, cab);
      for (const [x, zz] of [[-.8, 1.3], [.8, 1.3], [-.8, -1.3], [.8, -1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, .25, 12).rotateZ(Math.PI / 2), mat(0x1c1c1f, .9)); w.position.set(x, .33, zz); car.add(w); }
      placeOnRoad(car, z.stop + 9, 1.8, 0, Math.PI); group.add(car);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(.22, .7, 10), mat(0xff6a1a, .6)); cone.position.y = .35;
      const cg = new THREE.Group(); cg.add(cone); placeOnRoad(cg, z.stop + 2, RS - .9); group.add(cg);
    }
  },

  tag: () => '⛰ 급경사',
  routeZones: list => list.map(z => [z.a, z.b, '#9a6a3a']),
  routeMarks: list => list.filter(z => z.stop != null).map(z => [z.stop, '🚙']),
};
