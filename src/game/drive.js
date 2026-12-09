// Automatic driving: speed profile, road input, suspension and the fictitious
// gravity that the cargo feels in the truck frame.
import { ctx, DS } from '../core/ctx.js';
import { V3, G, lerp, noise1 } from '../core/util.js';
import { emit } from '../core/events.js';
import { DRIVER, SUSP } from '../data/progression.js';
import { save } from '../systems/save.js';
import { Snd } from '../systems/audio.js';
import { tanAt, frameAt, BUMP_LEN, BUMP_H, POT_LEN, POT_D } from '../world/roadFrame.js';
import { setTruckPose } from '../world/truck.js';
import { physStep } from '../physics/cargoSim.js';

/** Precompute target speed per metre from curvature, bumps and accel limits. */
export function prepareProfile() {
  const C = ctx.course, dr = DRIVER[save.upg.driver];
  const N = Math.ceil(C.L) + 2, pr = new Float32Array(N), kap = new Float32Array(N), vmax = C.def.kmh / 3.6;
  for (let i = 0; i < N; i++) {
    const s = Math.min(i, C.L); const k = tanAt(s + 2).sub(tanAt(s - 2)).length() / 4; kap[i] = k;
    let v = vmax; if (k > 1e-4) v = Math.min(v, Math.sqrt(dr.lat / k));
    for (const b of C.bumpS) if (s > b - 12 && s < b + 4) v = Math.min(v, 24 / 3.6);
    for (const r of C.roughS) if (s > r[0] && s < r[1]) v = Math.min(v, vmax * .8);
    pr[i] = i >= C.L ? 0 : v;
  }
  pr[0] = 0;
  for (let i = 1; i < N; i++) pr[i] = Math.min(pr[i], Math.sqrt(pr[i - 1] ** 2 + 2 * dr.acc));
  for (let i = N - 2; i >= 0; i--) pr[i] = Math.min(pr[i], Math.sqrt(pr[i + 1] ** 2 + 2 * dr.brk));
  C.prof = pr; C.kap = kap;
  C.curveWarn = []; let inC = false;
  for (let i = 0; i < N; i++) {
    const lat = pr[i] * pr[i] * kap[i];
    if (lat > 2.2 && !inC) { C.curveWarn.push(i); inC = true; } else if (lat < 1.0) inC = false;
  }
}

function profAt(s) {
  const pr = ctx.course.prof; if (s <= 0) return pr[0];
  const i = Math.floor(s); if (i >= pr.length - 1) return pr[pr.length - 1];
  return lerp(pr[i], pr[i + 1], s - i);
}

/** Vertical road displacement under a wheel (side ±1) at arc length s. */
export function roadIn(s, side) {
  const C = ctx.course; let u = 0;
  for (const b of C.bumpS) { const x = s - b; if (x > 0 && x < BUMP_LEN) u += BUMP_H * (1 - Math.cos(2 * Math.PI * x / BUMP_LEN)) / 2; }
  for (const p of C.potS) { if (p.side !== side) continue; const x = s - p.s; if (x > 0 && x < POT_LEN) u -= POT_D * (1 - Math.cos(2 * Math.PI * x / POT_LEN)) / 2; }
  for (const r of C.roughS) if (s > r[0] && s < r[1]) {
    const e = Math.min(1, (s - r[0]) / 5, (r[1] - s) / 5);
    u += e * r[2] * (noise1(s * 1.6, side * 7) + .6 * noise1(s * 4.3, side * 13 + 5));
  }
  u += .006 * noise1(s * .9, side * 3 + 1) + .003 * noise1(s * 3.1, side + 9);
  if (C.snow) u += .008 * noise1(s * 1.3, side * 11);
  return u;
}

export function resetDrive() {
  Object.assign(DS, { s: 0, v: 0, t: 0, heave: 0, pitch: 0, roll: 0, heaveA: 0, pitchA: 0, rollA: 0, finished: false, arriveT: 0, wind: 0, windDir: 0, aLong: 0 });
  DS.aF.set(0, 0, 0); DS.gEff.set(0, -G, 0); DS.warned = new Set(); DS.susp = [0, 1, 2, 3].map(() => ({ z: 0, zd: 0, a: 0 }));
}

/** Quarter-car spring-damper per wheel → heave / pitch / roll (+ accelerations). */
function suspStep(dt) {
  const T = ctx.truck.spec, sp = SUSP[save.upg.susp], w = 2 * Math.PI * sp.f, z = sp.z, sub = 4, h = dt / sub;
  for (let i = 0; i < 4; i++) {
    const c = DS.susp[i], front = i < 2, side = i % 2 === 0 ? 1 : -1, sa = DS.s + (front ? T.wb / 2 : -T.wb / 2);
    const u = roadIn(sa, side), ud = (roadIn(sa + .03, side) - roadIn(sa - .03, side)) / .06 * DS.v;
    c.u = u;   // road input under this wheel (used to place the visual wheel)
    for (let k = 0; k < sub; k++) { const a = w * w * (u - c.z) + 2 * z * w * (ud - c.zd); c.zd += a * h; c.z += c.zd * h; c.a = a; }
  }
  const [FL, FR, RL, RR] = DS.susp, track = T.w - .2;
  DS.heave = (FL.z + FR.z + RL.z + RR.z) / 4; DS.heaveA = (FL.a + FR.a + RL.a + RR.a) / 4;
  DS.pitch = ((FL.z + FR.z) - (RL.z + RR.z)) / 2 / T.wb; DS.pitchA = ((FL.a + FR.a) - (RL.a + RR.a)) / 2 / T.wb;
  DS.roll = ((FL.z + RL.z) - (FR.z + RR.z)) / 2 / track; DS.rollA = ((FL.a + RL.a) - (FR.a + RR.a)) / 2 / track;
}

export function driveStep(dt) {
  const C = ctx.course, P = ctx.physics, truck = ctx.truck;
  const prevS = DS.s;
  if (!DS.finished) {
    const v = Math.max(profAt(DS.s), .6); DS.s += v * dt; DS.v = v;
    if (DS.s >= C.L - .05) { DS.s = C.L; DS.finished = true; DS.v = 0; onArrive(); }
  } else DS.v = 0;
  DS.t += dt;
  const s = DS.s, v = DS.v;
  const aLong = DS.finished ? 0 : v * (profAt(s + .5) - profAt(s - .5));
  DS.aLong = aLong;
  const Tn = tanAt(s), k = tanAt(s + 1.5).sub(tanAt(s - 1.5)).multiplyScalar(1 / 3);
  const aW = Tn.clone().multiplyScalar(aLong).addScaledVector(k, v * v);
  if (C.snow && v > 1) { const f = frameAt(s); aW.addScaledVector(f.left, 1.1 * noise1(DS.t * 1.5, 2) * Math.min(1, v / 8)); }
  DS.aF.lerp(aW, 1 - Math.exp(-dt / .1));
  suspStep(dt);
  setTruckPose(s);
  // effective gravity in the bed frame = g − a (truck) − heave acceleration
  const visQ = DS.quat.clone().multiply(truck.body.quaternion), inv = visQ.clone().invert();
  const ge = new V3(0, -G, 0).applyQuaternion(inv).sub(DS.aF.clone().applyQuaternion(inv)); ge.y -= DS.heaveA;
  DS.gEff.copy(ge); P.lw.gravity = { x: ge.x, y: ge.y, z: ge.z };
  physStep(dt, true);
  P.fw.step();

  const T = truck.spec; for (const w of truck.wheels) w.rotation.x += v * dt / T.wheelR;

  // hazard warnings (once each)
  const warn = (key, cond, msg) => { if (cond && !DS.warned.has(key)) { DS.warned.add(key); emit('drive:warn', msg); } };
  C.bumpS.forEach((b, i) => {
    warn('b' + i, s > b - 32 && s < b, '🚧 과속방지턱!');
    if (prevS + T.wb / 2 < b && s + T.wb / 2 >= b) Snd.thud(.7);
    if (prevS - T.wb / 2 < b && s - T.wb / 2 >= b) Snd.thud(.6);
  });
  C.potS.forEach((p, i) => warn('p' + i, s > p.s - 25 && s < p.s, '🕳 포트홀 주의!'));
  C.windS.forEach((w, i) => warn('w' + i, s > w[0] - 30 && s < w[0], '💨 강풍 구간 진입!'));
  C.roughS.forEach((r, i) => warn('r' + i, s > r[0] - 25 && s < r[0], '〰 비포장 구간!'));
  C.curveWarn.forEach((c, i) => warn('c' + i, s > c - 30 && s < c, '↪ 급커브!'));
}

function onArrive() { ctx.state = 'arrive'; DS.arriveT = 0; emit('drive:arrive'); }
