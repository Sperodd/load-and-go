// 🪨 Rocky road: fallen stones and broken rock lie in the wheel tracks. Unlike
// the smooth wobble of a rough road (rough.js), every stone is a short, sharp
// kick under ONE wheel, so the cargo gets hard, uneven jolts and twists.
// The driver slows to 70 %.
//   contract: rubble: [[from, to, stones per metre per wheel track], ...]   (from / to are fractions)
import * as THREE from 'three';
import { rngOf } from '../core/util.js';
import { LANE } from '../world/roadFrame.js';
import { rockGeo } from '../world/props.js';
import '../render/mechTextures.js';
import { icon } from '../ui/icons.js';

const SLOW = .7;
const TRACK = .85;                  // wheel track offset from the lane centre (m), the 1 t truck
const WARN_AHEAD = 30, SIGN_AHEAD = 26;

export default {
  id: 'rubble', key: 'rubble', name: '돌길', icon: 'rocks',

  /** Stones per wheel track: { s, h, len } sorted by s (seeded, the same every drive). */
  parse(raw, L) {
    return raw.map(([a, b, dens], k) => {
      const r = rngOf(4211 + k * 97), side = sd => {
        const out = []; for (let s = a * L + 2; s < b * L - 2; s += .4 + r() * 2 / dens) out.push({ s, h: .025 + r() * .04, len: .14 + r() * .16, o: (r() - .5) * .3 });
        return out;
      };
      return { a: a * L, b: b * L, stones: { 1: side(1), [-1]: side(-1) } };
    });
  },

  speedLimit: (list, s, vmax) => list.some(z => s > z.a - 4 && s < z.b) ? vmax * SLOW : Infinity,

  roadInput(list, s, side) {
    let u = 0;
    for (const z of list) {
      if (s < z.a || s > z.b) continue;
      for (const st of z.stones[side]) { const x = s - st.s; if (x > -st.len / 2 && x < st.len / 2) u += st.h * Math.cos(Math.PI * x / st.len) ** 2; }
    }
    return u;
  },

  onDrive(list, { s, warn }) { list.forEach((z, i) => warn('rb' + i, s > z.a - WARN_AHEAD && s < z.a, `${icon('rocks')} 돌길! 바퀴 밑에서 돌이 튑니다`)); },

  markingCuts: list => ({ centre: list.map(z => [z.a, z.b]), edge: [] }),

  /** The stones themselves in the wheel tracks, plus scattered gravel across the road. */
  buildRoad(list, { group, texMat, add, buildStrip, frameAt, R, DECAL, decalOpts }) {
    const dirtM = texMat('dirtRoad', { transparent: true, depthWrite: false, roughness: 1, color: 0xb8b0a0, ...decalOpts });
    const geo = rockGeo(7), m = new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: .95, flatShading: true });
    const dummy = new THREE.Object3D(), list2 = [];
    for (const z of list) {
      add(buildStrip([{ o: -R + .2, dy: DECAL * .5, u: 0 }, { o: R - .2, dy: DECAL * .5, u: 2 * R / 5 }], z.a, z.b, { vScale: 5 }), dirtM);
      for (const side of [1, -1]) for (const st of z.stones[side]) list2.push([st.s, -LANE + side * TRACK + st.o, st]);
      const r = rngOf(77 + Math.round(z.a));
      for (let s = z.a; s < z.b; s += .7) list2.push([s + r(), -.4 + r() * R, { h: .02 + r() * .03, len: .12 + r() * .12 }]);   // loose stones in the other lane (no effect on the truck)
    }
    if (!list2.length) return;
    const im = new THREE.InstancedMesh(geo, m, list2.length), col = new THREE.Color();
    list2.forEach(([s, o, st], i) => {
      const f = frameAt(s);
      dummy.position.copy(f.p).addScaledVector(f.left, o); dummy.position.y += st.h * .3;
      dummy.rotation.set(i * .7, i * 1.3, i * .4); dummy.scale.set(st.len * .9, st.h * 1.6, st.len * .8);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, col.setScalar(.75 + (i * .37 % 1) * .35));
    });
    im.castShadow = true; im.receiveShadow = true; group.add(im);
  },

  buildRoadside(list, { sign }) { for (const z of list) sign(z.a - SIGN_AHEAD, -1, 'warnRubble', .85, 1); },

  tag: () => `${icon('rocks')} 돌길`,
  routeZones: list => list.map(z => [z.a, z.b, '#7d7468']),
};
