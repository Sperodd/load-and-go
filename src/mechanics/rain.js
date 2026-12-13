// 💧 Rain and puddles → hydroplaning. The bed is wet (cargo slides more easily,
// friction ×0.8), and a few deep puddles lie in one wheel track. When the wheels on
// that side hit one they lose their grip: the truck is yanked sideways towards the
// puddle (its path really moves, like the lane change in road works, starting with a
// 0.6–0.7 G kick — harder than any curve) and the driver steers it back. A moment
// later the startled driver brakes: the cargo lurches forward. Two blows: swerve →
// sudden braking. The hollow under the water also jolts that side.
//   contract: puddles: [[frac, side, length m], ...]   side: −1 = kerb side (right wheels), 1 = centre-line side
//   (Rain falling, the dark sky and wet road belong to the THEME, e.g. content/themes/rainnight.json.)
import * as THREE from 'three';
import { ctx, DS } from '../core/ctx.js';
import { Snd } from '../systems/audio.js';
import { scene } from '../render/stage.js';
import { canvasTex } from '../render/textures.js';
import '../render/mechTextures.js';
import { frameAt, tanAt, LANE } from '../world/roadFrame.js';
import { icon } from '../ui/icons.js';

const BED_FRICTION = .8;
const DEPTH = .035;                 // hollow under the water (m)
// the swerve: the path moves SWERVE m towards the puddle side over L1, then the driver brings it back over L1·BACK
const SWERVE = .65, KICK = .78 * 9.81, Q = .4, BACK = 1.6;
const L1_MIN = 3.5;                 // (m) at walking pace the swerve still takes this long
// the startled braking: REACT s after the wheels hit the water the driver brakes at BRAKE m/s² down to
// SLOWED × the speed, then picks up again at RECOVER m/s²
const REACT = .35, BRAKE = 3, SLOWED = .78, RECOVER = 1.4;
const TRACK = .85, WARN_AHEAD = 28, SIGN_AHEAD = 30;
const halfWb = () => (ctx.truck?.spec.wb ?? 2.8) / 2;

let puddleTex = null;
const getPuddleTex = () => puddleTex ??= canvasTex(256, 256, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.72, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); g.fill();
});

/**
 * Length of the swerve (m) for a kick of KICK m/s² at the speed the truck reaches the puddle.
 * The swerve is two parabolas: y'' = +k over the first Q·L1 (the wheels losing grip: the hard,
 * held kick), then −k·Q/(1−Q) as the driver catches it (gentler). SWERVE = k·Q·L1²/2, and the
 * felt sideways acceleration is v²·k.
 */
function swerveLen(p) {
  if (p.L1) return p.L1;
  const C = ctx.course, v = C?.prof ? C.prof[Math.min(C.prof.length - 1, Math.round(p.s))] : (C?.def.kmh ?? 40) / 3.6;
  // a curve under the puddle already pushes one way (v²·κ): the swerve makes up the rest, so the kick
  // the cargo feels is KICK whichever way the road bends
  const curve = v * v * tanAt(p.s + 1.5).sub(tanAt(p.s - 1.5)).dot(frameAt(p.s).left) / 3;
  const kick = THREE.MathUtils.clamp(KICK - p.side * curve, .45 * 9.81, .95 * 9.81);
  const L1 = Math.max(L1_MIN, v * Math.sqrt(2 * SWERVE / (Q * kick)));
  if (C?.prof) p.L1 = L1;            // only cache once the speed profile exists (driving)
  return L1;
}

/** Sideways offset (+ = left) of the truck's path once its front wheels have reached puddle p. */
function swerveAt(p, s) {
  const x = s + halfWb() - p.s; if (x <= 0) return 0;
  const L1 = swerveLen(p), L2 = L1 * BACK;
  if (x < L1) { const u = x / L1; return p.side * SWERVE * (u < Q ? u * u / Q : 1 - (1 - u) * (1 - u) / (1 - Q)); }
  if (x < L1 + L2) return p.side * SWERVE * (1 + Math.cos(Math.PI * (x - L1) / L2)) / 2;
  return 0;
}

export default {
  id: 'rain', key: 'puddles', name: '빗길 물웅덩이', icon: 'droplet',

  parse: (raw, L) => raw.map(([f, side, len = 3.2]) => ({ s: f * L, side, len, ph: null })),

  bedFriction: () => BED_FRICTION,

  roadInput(list, s, side) {
    let u = 0;
    for (const p of list) { const x = s - p.s; if (p.side === side && x > 0 && x < p.len) u -= DEPTH * Math.sin(Math.PI * x / p.len) ** 2; }
    return u;
  },

  /** Hydroplaning: the truck's path is thrown towards the puddle side and steered back. */
  laneShift(list, s) { let y = 0; for (const p of list) y += swerveAt(p, s); return y; },

  /** Splash when the front wheels reach the water; a moment later the startled driver brakes, then drives on. */
  driveControl(list, s, t, v, dt) {
    for (const p of list) {
      const front = s + halfWb();
      if (front < p.s - 1) { p.ph = null; continue; }
      if (p.ph == null) { if (front < p.s) continue; p.ph = 'react'; p.tHit = t; splash(p); }
      if (p.ph === 'react' && t - p.tHit >= REACT) { p.ph = 'brake'; p.v0 = v; p.tb = t; }
      if (p.ph === 'brake') {
        const u = p.v0 - BRAKE * (t - p.tb);
        if (u > p.v0 * SLOWED) return Math.min(v, u);
        p.ph = 'recover'; p.vr = p.v0 * SLOWED;
      }
      if (p.ph === 'recover') {
        p.vr += RECOVER * dt;
        if (p.vr < v) return p.vr;
        p.ph = 'done';
      }
    }
    return null;
  },

  onDrive(list, { s, warn }) {
    list.forEach((p, i) => {
      warn('pd' + i, s > p.s - WARN_AHEAD && s < p.s, `${icon('droplet')} 물웅덩이! 바퀴가 미끄러집니다`);
      warn('pb' + i, s > p.s + 2 && s < p.s + 12, '😱 휘청! 운전자가 급히 브레이크');
    });
  },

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

  tag: raw => `${icon('droplet')} 물웅덩이 ×${raw.length}`,
  routeMarks: list => list.map(p => [p.s, icon('droplet')]),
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
