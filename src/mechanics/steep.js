// ⛰ Steep grade: long, steep climbs and descents. The slope itself comes from
// the route's heights (the contract's pts [x, z, y]); in the bed frame gravity
// then leans backwards uphill and forwards downhill. This mechanic is what the
// driver does about it: crawl in low gear, and — on a narrow climb — pull over
// for a big oncoming truck and then start again on the hill.
//
// Pull over & hill start (a zone with a stop point):
//   1. A dump truck comes down the hill in the other lane. The truck pulls over to
//      the right and stops with its right wheels up on the raised verge: it waits
//      tilted ~5° on the grade, so the cargo leans back AND sideways (diagonally).
//   2. When the dump truck has gone past, the driver releases the brake: the truck
//      rolls back 20–30 cm (backward lurch), the clutch bites (forward jolt) and it
//      pulls away up the hill.
//   contract: steep: [[from, to, stopAt], ...]   (fractions; stopAt optional: where the truck waits — on a climb)
import * as THREE from 'three';
import { ctx, DS } from '../core/ctx.js';
import { smoothstep } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { frameAt, tanAt, LANE, ROAD_R, ROAD_S } from '../world/roadFrame.js';
import { mat } from '../render/textures.js';
import '../render/mechTextures.js';
import { icon } from '../ui/icons.js';

const CRAWL = 22 / 3.6;          // speed on the grade (m/s)
const WARN_AHEAD = 40, SIGN_AHEAD = 34;
// pulling over
const PULL_IN = [-17, -5], PULL_OUT = [6, 18];   // lane shift ramps around the stop point (m)
const BERM_H = .16;              // raised verge under the right wheels (m) → 4–5.5° of roll depending on the truck
const BERM = [-7.5, -5, 7.5, 10];  // verge ramps up between [0]→[1] and down between [2]→[3] (m from the stop)
const BRAKE = 1.8;               // stopping at the waiting point (m/s²)
// hill start
const LURCH_A = 1.5, LURCH_T = .5;    // rolling back: accel (m/s²) and time before the clutch bites
const CATCH_A = 4.6;             // the clutch biting: forward jolt that stops the roll-back (m/s²)
const PULL_A = 1.7;              // then pulling away up the hill (m/s²)
const WAIT_AFTER = .9;           // seconds between the dump truck passing and letting the brake go
// the oncoming dump truck
const ONC_V = 19 / 3.6, ONC_FROM = 64, ONC_MEET = 14, ONC_LEN = 7.6, ONC_WAIT = .3;

const ramp = (x, a, b) => smoothstep(a, b, x);
/** 0..1 how far the truck is pulled over at s (zone z). */
const pulled = (z, s) => z.stop == null ? 0 : ramp(s - z.stop, PULL_IN[0], PULL_IN[1]) * (1 - ramp(s - z.stop, PULL_OUT[0], PULL_OUT[1]));
/** 0..1 height of the raised verge at s. */
const berm = (z, s) => z.stop == null ? 0 : ramp(s - z.stop, BERM[0], BERM[1]) * (1 - ramp(s - z.stop, BERM[2], BERM[3]));

/** Average grade (%, + uphill) over [a, b]. */
function grade(a, b) {
  let up = 0, n = 0;
  for (let s = a; s <= b; s += 2) { const t = tanAt(s); up += t.y / Math.hypot(t.x, t.z); n++; }
  return Math.round(up / n * 100);
}

let oncoming = [];               // { z, g, wheels } built per stop (fx moves them)

export default {
  id: 'steep', key: 'steep', name: '급경사', icon: 'mountain',

  parse: (raw, L) => raw.map(([a, b, stop]) => ({ a: a * L, b: b * L, stop: stop != null ? stop * L : null, ph: 'idle' })),

  speedLimit(list, s) {
    let v = Infinity;
    for (const z of list) if (s > z.a - 6 && s < z.b) v = Math.min(v, CRAWL);
    return v;
  },

  /** The right wheels climb the raised verge where the truck pulls over. */
  roadInput(list, s, side) {
    if (side !== -1) return 0;
    let u = 0; for (const z of list) u += BERM_H * berm(z, s);
    return u;
  },

  /** Pull over to the right far enough that the right wheels sit on the verge edge. */
  laneShift(list, s) {
    const hw = (ctx.truck?.spec.w ?? 1.9) / 2, pull = LANE + hw - .3 - ROAD_R;    // right tyres just past the asphalt edge
    let y = 0; for (const z of list) y += pull * pulled(z, s);
    return y;
  },

  /** Stop at the waiting point, wait for the dump truck, roll back, catch it, pull away. */
  driveControl(list, s, t, v, dt) {
    for (const z of list) {
      if (z.stop == null) continue;
      if (s < z.stop - 40) { Object.assign(z, { ph: 'idle', onc: null, tPassed: null, caught: false }); continue; }   // (re)start of a drive
      runOncoming(z, s, t, dt);
      switch (z.ph) {
        case 'idle':
          if (s > z.stop - 15) z.ph = 'brake';
          else break;
        // falls through
        case 'brake': {
          const left = z.stop - s;
          if (left <= .02) { z.ph = 'wait'; z.tStop = t; return 0; }
          return Math.min(v, Math.max(.12, Math.sqrt(2 * BRAKE * left)));
        }
        case 'wait': {
          const T = ctx.truck.spec, passed = z.onc && z.onc.s + ONC_LEN / 2 < s - T.wb / 2 - 2;
          if (passed) z.tPassed ??= t;
          if (z.tPassed != null && t - z.tPassed > WAIT_AFTER) { z.ph = 'roll'; z.tRoll = t; z.vr = 0; Snd.play('impactSoft_medium', .35); }
          return 0;
        }
        case 'roll': {
          const k = t - z.tRoll, dir = z.g >= 0 ? -1 : 1;           // rolls back down the grade
          if (k < LURCH_T) { z.vr = dir * LURCH_A * k; return z.vr; }
          if (!z.caught) { z.caught = true; Snd.play('impactPunch_heavy', .45); }
          z.vr -= dir * CATCH_A * dt;
          if (z.vr * dir <= 0) { z.ph = 'go'; z.vg = 0; return 0; }
          return z.vr;
        }
        case 'go':
          z.vg += PULL_A * dt;
          if (z.vg >= v) { z.ph = 'done'; return null; }
          return z.vg;
      }
    }
    return null;
  },

  onDrive(list, { s, warn }) {
    list.forEach((z, i) => {
      z.pct ??= grade(z.a, z.b);
      warn('st' + i, s > z.a - WARN_AHEAD && s < z.a, `${icon('mountain')} ${z.pct > 0 ? '오르막' : '내리막'} ${Math.abs(z.pct)}% 급경사!`);
      if (z.stop == null) return;
      warn('sw' + i, s > z.stop - 30 && s < z.stop, `${icon('dump-truck')} 맞은편에서 덤프트럭! 갓길로 비켜 정차`);
      warn('sh' + i, z.ph === 'roll', `${icon('mountain')} 언덕 출발! 차가 뒤로 밀립니다`);
    });
  },

  /** The raised gravel verge the right wheels climb onto at each stop. */
  buildRoad(list, { add, texMat, buildStrip, R }) {
    const m = texMat('gravel', { color: 0xc7b59a });
    for (const z of list) {
      if (z.stop == null) continue;
      const RS = R + ROAD_S, h = s => BERM_H * berm(z, s);
      const cols = [
        { o: -RS, u: 0, dy: s => -.06 + .01 + (h(s) - .02) * .25 },
        { o: -RS + .35, u: .35, dy: s => -.03 + .01 + h(s) * .9 },
        { o: -R - .14, u: 1.2, dy: s => -.015 + .01 + h(s) },
        { o: -R + .02, u: 1.4, dy: .004 },
      ];
      add(buildStrip(cols, z.stop + BERM[0] - .5, z.stop + BERM[3] + .5, { ds: .5, vScale: 2 }), m, { solid: true });
    }
  },

  buildRoadside(list, { sign, group }) {
    oncoming = [];
    for (const z of list) {
      sign(z.a - SIGN_AHEAD, -1, 'warnSteep', .85, 1);
      if (z.stop == null) continue;
      z.g = grade(z.stop - 8, z.stop + 8);
      const truck = dumpTruck(); truck.g.visible = false; group.add(truck.g);
      oncoming.push({ z, ...truck });
    }
  },

  fx(dt) {
    if (!ctx.course?.mech?.steep) return;
    const driving = ctx.state === 'drive' || ctx.state === 'arrive';
    for (const o of oncoming) {
      const c = o.z.onc, on = driving && c && c.s > o.z.stop - 160;
      o.g.visible = !!on; if (!on) continue;
      placeOncoming(o.g, c.s);
      for (const w of o.wheels) w.rotation.x += c.v * dt / .52;
      o.lamps.emissiveIntensity = ctx.course.TH.night ? 2.4 : 1.2;
    }
  },

  tag: () => `${icon('mountain')} 급경사`,
  routeZones: list => list.map(z => [z.a, z.b, '#9a6a3a']),
  routeMarks: list => list.filter(z => z.stop != null).map(z => [z.stop, icon('dump-truck')]),
};

// ---------------------------------------------------------------- oncoming dump truck
/**
 * Moves the dump truck down the hill: it sets off when our truck nears the stop, and if it
 * gets to the narrow spot first it waits there until our truck has pulled over and stopped.
 */
function runOncoming(z, s, t, dt) {
  if (!z.onc) { if (s < z.stop - 45) return; z.onc = { s: z.stop + ONC_FROM, v: ONC_V, tHeld: null }; }
  const c = z.onc, gate = z.stop + ONC_MEET;
  const clear = z.ph === 'wait' || z.ph === 'roll' || z.ph === 'go' || z.ph === 'done';
  if (clear && c.tHeld == null) c.tHeld = t;
  let want = ONC_V;
  if (!clear || t - c.tHeld < ONC_WAIT) { if (c.s > gate) want = Math.min(ONC_V, Math.sqrt(2 * 1.2 * Math.max(0, c.s - gate))); else want = 0; }
  c.v += Math.max(-2.5 * dt, Math.min(1.2 * dt, want - c.v));
  c.s -= c.v * dt;
}

const _m = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0);
/** Dump truck in the other lane at arc length s, facing down the road (−s), lying on the slope. */
function placeOncoming(g, s) {
  const f = frameAt(s), fwd = f.t.clone().normalize().negate(), left = _up.clone().cross(fwd).normalize(), up = fwd.clone().cross(left);
  g.position.copy(f.p).addScaledVector(f.left, LANE - .2);
  g.quaternion.setFromRotationMatrix(_m.makeBasis(left, up, fwd));
}

/** Low-poly 15-ton dump truck: cab, grille, lights, a steel tipper body, three axles. Origin on the ground, +z forward. */
function dumpTruck() {
  const g = new THREE.Group(), wheels = []; g.userData.dynamic = true;   // drives in fx (render/mergeStatic.js)
  const cabM = mat(0x2f62a8, .45, .25), white = mat(0xeef0f2, .5, .1), dark = mat(0x23262b, .6, .3), steel = mat(0x8c9096, .6, .55);
  const glass = mat(0x1d2630, .1, .8), tyre = mat(0x1a1a1c, .9), rim = mat(0xb9bec4, .4, .6);
  const lamps = new THREE.MeshStandardMaterial({ color: 0xfff4da, emissive: 0xfff0c8, emissiveIntensity: 1.2 });
  const box = (w, h, d, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  // chassis and cab (front at +z)
  box(1.1, .35, 7.2, dark, 0, .95, -.1);
  box(2.45, 1.75, 1.9, cabM, 0, 2.05, 2.65);                  // cab
  box(2.47, .22, 1.92, white, 0, 1.45, 2.65);                 // white stripe
  box(2.2, .9, .05, glass, 0, 2.45, 3.58, -.08);              // windscreen
  for (const sx of [-1, 1]) box(.05, .6, .95, glass, sx * 1.235, 2.5, 2.85);   // side windows
  box(1.7, .55, .06, dark, 0, 1.55, 3.62);                    // grille
  box(2.5, .28, .25, dark, 0, .98, 3.62);                     // bumper
  for (const sx of [-1, 1]) box(.38, .2, .05, lamps, sx * .95, 1.5, 3.63);   // headlights
  box(2.3, .3, 1.2, dark, 0, 3.05, 2.4);                      // sun visor / roof deflector
  // tipper body: floor, sides, front shield over the cab roof
  box(2.45, .2, 4.6, steel, 0, 1.45, -1.15);
  for (const sx of [-1, 1]) box(.1, 1.15, 4.6, steel, sx * 1.18, 2.1, -1.15);
  box(2.45, 1.4, .1, steel, 0, 2.2, 1.12);
  box(2.45, 1.0, .1, steel, 0, 2.0, -3.42);                   // tailgate
  for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) box(.06, 1.15, .1, dark, sx * 1.24, 2.1, -3 + k * 1.25);   // side ribs
  box(2.0, .9, .9, steel, 0, 3.0, 1.25).rotation.x = -.35;    // shield lip
  // wheels: steering axle, tandem rear axles
  for (const [az, twin] of [[2.6, false], [-1.7, true], [-3.05, true]]) for (const sx of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sx * (twin ? .92 : 1.0), .52, az);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.52, .52, twin ? .62 : .36, 14).rotateZ(Math.PI / 2), tyre); t.castShadow = true; w.add(t);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, (twin ? .62 : .36) + .02, 10).rotateZ(Math.PI / 2), rim); w.add(r);
    g.add(w); wheels.push(w);
  }
  g.traverse(o => { o.userData.noOcclude = true; });
  return { g, wheels, lamps };
}
