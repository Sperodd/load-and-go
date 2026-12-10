// 💧 Rain and puddles: the bed is wet (cargo slides more easily, friction ×0.8),
// and deep puddles lie on one side of the lane. When the wheels on that side
// hit one, the water drags that side back, the truck snaps towards it and the
// driver catches it with a few swerves that die away: a sideways sway the cargo
// feels as several sharp swings. A hollow under the water jolts that side too.
//   contract: puddles: [[frac, side, length m], ...]   side: −1 = kerb side (right wheels), 1 = centre-line side
//   (Rain falling, the dark sky and wet road belong to the THEME, e.g. src/themes/rainnight.js.)
import * as THREE from 'three';
import { ctx, DS } from '../core/ctx.js';
import { Snd } from '../systems/audio.js';
import { scene } from '../render/stage.js';
import { canvasTex } from '../render/textures.js';
import '../render/mechTextures.js';
import { frameAt, LANE } from '../world/roadFrame.js';

const BED_FRICTION = .8;
const DEPTH = .035;                 // hollow under the water (m)
const SWAY = .024, SWAY_MAX = 3.6;  // first swing: SWAY·v² m/s², capped
const SWAY_HZ = .75, SWAY_DECAY = 1.1;
const DRAG = 1.6;                   // braking from the water while in it (m/s²)
const TRACK = .85, WARN_AHEAD = 28, SIGN_AHEAD = 30;

let puddleTex = null;
const getPuddleTex = () => puddleTex ??= canvasTex(256, 256, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.72, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); g.fill();
});

export default {
  id: 'rain', key: 'puddles', name: '빗길 물웅덩이', icon: '💧',

  parse: (raw, L) => raw.map(([f, side, len = 3.2]) => ({ s: f * L, side, len, t0: null })),

  bedFriction: () => BED_FRICTION,

  roadInput(list, s, side) {
    let u = 0;
    for (const p of list) { const x = s - p.s; if (p.side === side && x > 0 && x < p.len) u -= DEPTH * Math.sin(Math.PI * x / p.len) ** 2; }
    return u;
  },

  truckAccel(list, C, s, v, t) {
    let a = null;
    for (const p of list) {
      if (s < p.s - 1) { p.t0 = null; continue; }
      if (p.t0 == null) { p.t0 = t; p.v0 = v; splash(p); }
      const dt = t - p.t0; if (dt > 5) continue;
      const f = frameAt(s), A = Math.min(SWAY_MAX, SWAY * p.v0 * p.v0);
      const lat = A * p.side * Math.exp(-dt / SWAY_DECAY) * Math.cos(2 * Math.PI * SWAY_HZ * dt);
      a ??= new THREE.Vector3(); a.addScaledVector(f.left, lat);
      if (s - p.s < p.len) a.addScaledVector(f.th, -DRAG);
    }
    return a;
  },

  onDrive(list, { s, warn }) { list.forEach((p, i) => warn('pd' + i, s > p.s - WARN_AHEAD && s < p.s, '💧 물웅덩이! 차가 휘청입니다')); },

  /** Dark, glossy water over the hollow in the wheel track. */
  buildRoad(list, { add, buildStrip, DECAL, decalOpts }) {
    const m = new THREE.MeshStandardMaterial({ color: 0x18202a, roughness: .04, metalness: .7, alphaMap: getPuddleTex(), transparent: true, opacity: .92, depthWrite: false, ...decalOpts });
    for (const p of list) {
      const o = -LANE + p.side * TRACK, wv = 1.5;
      add(buildStrip([{ o: o - wv, dy: DECAL * 1.5, u: 0 }, { o, dy: DECAL * 1.5, u: .5 }, { o: o + wv, dy: DECAL * 1.5, u: 1 }], p.s - .6, p.s + p.len + .6, { ds: .4, vScale: p.len + 1.2, vOffset: p.s - .6 }), m);
    }
  },

  buildRoadside(list, { sign }) { list.forEach((p, i) => { if (i % 2 === 0) sign(p.s - SIGN_AHEAD, -1, 'warnPuddle', .85, 1); }); },

  fx: updateSplash,

  tag: raw => `💧 물웅덩이 ×${raw.length}`,
  routeMarks: list => list.map(p => [p.s, '💧']),
};

// ---------------------------------------------------------------- splash particles
const N = 260;
let pts = null, vel = null, life = null;
function setup() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdde8f2, size: .12, transparent: true, opacity: .8, depthWrite: false }));
  pts.frustumCulled = false; scene.add(pts); vel = new Float32Array(N * 3); life = new Float32Array(N);
}
function splash(p) {
  if (!pts) setup();
  const T = ctx.truck.spec, f = frameAt(DS.s + T.wb / 2), base = f.p.clone().addScaledVector(f.left, -LANE + p.side * (T.w / 2));
  const a = pts.geometry.attributes.position.array, out = f.left.clone().multiplyScalar(p.side);
  for (let i = 0; i < N; i++) {
    a[i * 3] = base.x + (Math.random() - .5) * .8; a[i * 3 + 1] = base.y + .1; a[i * 3 + 2] = base.z + (Math.random() - .5) * .8;
    const sp = 2 + Math.random() * 4;
    vel[i * 3] = out.x * sp + f.th.x * DS.v * .5 + (Math.random() - .5) * 2; vel[i * 3 + 1] = 2 + Math.random() * 3.5; vel[i * 3 + 2] = out.z * sp + f.th.z * DS.v * .5 + (Math.random() - .5) * 2;
    life[i] = .6 + Math.random() * .6;
  }
  Snd.play('impactSoft_heavy', .55);
}
function updateSplash(dt) {
  if (!pts) return;
  const a = pts.geometry.attributes.position.array; let alive = 0;
  for (let i = 0; i < N; i++) {
    if (life[i] <= 0) { a[i * 3 + 1] = -999; continue; }
    life[i] -= dt; alive++; vel[i * 3 + 1] -= 9.8 * dt;
    for (let k = 0; k < 3; k++) a[i * 3 + k] += vel[i * 3 + k] * dt;
  }
  pts.visible = alive > 0; pts.geometry.attributes.position.needsUpdate = true;
}
