// 🚆 Railway crossing: the truck stops at the line (as the law says), waits
// while the barrier is down and a train goes by, then crawls over two tracks.
// Every rail head is a short, sharp kick under each wheel — 8 jolts per axle
// in quick succession — which rattles loose and fragile cargo.
//   contract: rails: [frac, ...]   (start of the crossing; the stop line is 4.5 m before it)
import * as THREE from 'three';
import { ctx, DS } from '../core/ctx.js';
import { smoothstep } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { mat, getTex } from '../render/textures.js';
import '../render/mechTextures.js';
import { frameAt, placeOnRoad, ROAD_R, ROAD_S } from '../world/roadFrame.js';

const RS = ROAD_R + ROAD_S;
const TRACKS = [2.2, 6.6];         // track centres after the crossing start (m)
const GAUGE = 1.435, RAIL_H = .035, RAIL_L = .22;   // rail head kick under a tyre
const CROSS_LEN = 9;               // crossing length (m)
const STOP_TO = 4.5;               // truck centre stops this far before the crossing
const HOLD = 3.4;                  // creeping wait at the line (m at walking pace ≈ 5-6 s)
const SLOW = 15 / 3.6;             // speed over the tracks
const TRACK_HALF = 170;            // tracks drawn this far either side of the road (m)
const ARM_UP = Math.PI / 2 - .05;   // barrier arm angle when raised
const TRAIN_V = 24, TRAIN_FROM = 150, TRAIN_LEAD = 34;   // train speed, start distance, starts when the truck is this far from the line

let crossings = [];                // built crossing gear + train for fx

const railsOf = c => TRACKS.flatMap(t => [c + t - GAUGE / 2, c + t + GAUGE / 2]);

export default {
  id: 'rail', key: 'rails', name: '철길 건널목', icon: '🚆',

  parse: (raw, L) => raw.map(f => f * L),

  speedLimit(list, s) {
    let v = Infinity;
    for (const c of list) {
      if (s > c - STOP_TO - HOLD && s < c - STOP_TO) v = 0;
      if (s > c - STOP_TO - 12 && s < c + CROSS_LEN + 4) v = Math.min(v, SLOW);
    }
    return v;
  },

  roadInput(list, s) {
    let u = 0;
    for (const c of list) {
      if (s < c - 1 || s > c + CROSS_LEN + 1) continue;
      u -= .008;                                   // rubber panels sit slightly low between the rails
      for (const r of railsOf(c)) { const x = s - r + RAIL_L / 2; if (x > 0 && x < RAIL_L) u += RAIL_H * (1 - Math.cos(2 * Math.PI * x / RAIL_L)) / 2 + .008; }
    }
    return u;
  },

  onDrive(list, { s, prevS, T, warn }) {
    list.forEach((c, i) => {
      warn('rl' + i, s > c - STOP_TO - 40 && s < c - STOP_TO, '🚆 철길 건널목! 일시정지');
      for (const r of railsOf(c)) for (const ax of [T.wb / 2, -T.wb / 2]) if (prevS + ax < r && s + ax >= r) Snd.thud(.35);
    });
  },

  markingCuts: list => { const cuts = list.map(c => [c - .3, c + CROSS_LEN + .3]); return { centre: cuts, edge: cuts }; },

  /** Rubber crossing panels and the rail heads across the road. */
  buildRoad(list, { add, buildStrip, R, DECAL }) {
    const panelM = new THREE.MeshStandardMaterial({ map: getTex('crossingPanel'), roughness: .95 });
    const railM = mat(0xb8bcc2, .35, .85), stopM = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: .8 });
    for (const c of list) {
      add(buildStrip([{ o: -R - .05, dy: DECAL, u: 0 }, { o: R + .05, dy: DECAL, u: 4 }], c, c + CROSS_LEN, { ds: .5, vScale: 2 }), panelM);
      for (const r of railsOf(c)) add(buildStrip([{ o: -R - .3, dy: .03, u: 0 }, { o: R + .3, dy: .03, u: 1 }], r - .04, r + .04, { ds: .08 }), railM);
      add(buildStrip([{ o: -R + .3, dy: DECAL, u: 0 }, { o: -.25, dy: DECAL, u: 1 }], c - 3.2, c - 2.8, { ds: .4 }), stopM);   // stop line (our lane)
    }
  },

  buildRoadside(list, { sign, group, keepOut }) {
    crossings = [];
    for (const c of list) {
      sign(c - STOP_TO - 40, -1, 'warnRail', .85, 1);
      const f = frameAt(c + CROSS_LEN / 2), dir = f.left.clone();                     // tracks run across the road
      buildTracks(group, c, dir);
      for (let o = -TRACK_HALF; o <= TRACK_HALF; o += 10) for (const t of TRACKS) { const p = frameAt(c + t).p.addScaledVector(dir, o); keepOut(p.x, p.z, 7); }
      const gear = [crossingGear(group, c - 1.4, -1), crossingGear(group, c + CROSS_LEN + 1.4, 1)];
      crossings.push({ c, gear, train: buildTrain(group, c, dir), t0: null });
    }
  },

  /** Lights blink and barriers drop while a train is near; the train runs past once per drive. */
  fx() {
    if (!ctx.course?.mech?.rail) return;
    const driving = ctx.state === 'drive' || ctx.state === 'arrive';
    for (const x of crossings) {
      const line = x.c - STOP_TO;
      if (!driving) x.t0 = null;
      else if (x.t0 == null && DS.s > line - TRAIN_LEAD && DS.s < line) x.t0 = DS.t;
      const t = x.t0 == null ? -1 : DS.t - x.t0;
      const along = -TRAIN_FROM + TRAIN_V * t, len = x.train.userData.len;
      const active = t >= 0 && along < TRAIN_FROM + len;
      const down = active && along < 6 + len && DS.s < line;                    // barrier stays down until the last car is past
      x.train.visible = active; if (active) x.train.position.copy(x.train.userData.origin).addScaledVector(x.train.userData.dir, along);
      const blink = down && Math.floor(DS.t * 2.4) % 2;
      for (const g of x.gear) {
        g.arm.rotation.z += ((down ? 0 : ARM_UP) - g.arm.rotation.z) * .08;
        g.lamps[0].emissiveIntensity = down ? (blink ? 2.6 : .1) : 0; g.lamps[1].emissiveIntensity = down ? (blink ? .1 : 2.6) : 0;
      }
      if (down && ctx.state === 'drive' && !ctx.paused) { const k = Math.floor(DS.t * 2.4); if (k !== x.ding) { x.ding = k; Snd.tone(k % 2 ? 1180 : 980, .12, 'triangle', .035); } }
    }
  },

  tag: raw => `🚆 철길 ×${raw.length}`,
  routeMarks: list => list.map(c => [c, '🚆']),
};

// ---------------------------------------------------------------- world building
const box = (w, h, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.castShadow = o.receiveShadow = true; return o; };

/** Ballast, sleepers and rails running off both sides of the road, following the ground. */
function buildTracks(group, c, dir) {
  const C = ctx.course, dummy = new THREE.Object3D(), yaw = Math.atan2(dir.x, dir.z);
  const ballast = [], sleepers = [], rails = [];
  for (const t of TRACKS) {
    const base = frameAt(c + t).p;
    const yAt = o => { const p = base.clone().addScaledVector(dir, o), k = smoothstep(RS + 2, RS + 14, Math.abs(o)); return base.y + (C.heightAt(p.x, p.z) + .25 - base.y) * k; };
    for (let o = -TRACK_HALF; o < TRACK_HALF; o += 4) {
      if (Math.abs(o + 2) < ROAD_R + .6) continue;                                // the road panels cover the middle
      const y = (yAt(o) + yAt(o + 4)) / 2, p = base.clone().addScaledVector(dir, o + 2);
      ballast.push([p.x, y - .12, p.z]);
      for (let k = 0; k < 4; k++) { const q = base.clone().addScaledVector(dir, o + .5 + k); sleepers.push([q.x, y + .02, q.z]); }
      for (const sd of [-1, 1]) { const q = p.clone().addScaledVector(new THREE.Vector3(dir.z, 0, -dir.x), sd * GAUGE / 2); rails.push([q.x, y + .12, q.z]); }
    }
  }
  const inst = (geo, m, list, rotY) => {
    const im = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach(([x, y, z], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, rotY, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
    im.receiveShadow = true; im.castShadow = true; group.add(im);
  };
  // geometry axes: x across the track, z along it (dir)
  inst(new THREE.BoxGeometry(3.2, .36, 4.02), new THREE.MeshStandardMaterial({ map: getTex('ballast'), roughness: 1 }), ballast, yaw);
  inst(new THREE.BoxGeometry(2.4, .14, .24), mat(0x6b5440, .9), sleepers, yaw);
  inst(new THREE.BoxGeometry(.08, .14, 4.02), mat(0xa9aeb4, .35, .85), rails, yaw);
  // wire poles along the line
  const poleM = mat(0x8d949b, .5, .6);
  for (let o = -TRACK_HALF + 10; o < TRACK_HALF; o += 45) {
    if (Math.abs(o) < RS + 6) continue;
    const p = frameAt(c + TRACKS[1] + 3.4).p.addScaledVector(dir, o), pole = box(.25, 7.5, .25, poleM);
    pole.position.set(p.x, C.heightAt(p.x, p.z) + 3.75, p.z); group.add(pole);
  }
}

/** Signal post with crossbuck, two blinking red lamps and a striped barrier arm over the lane. side −1 = ours. */
function crossingGear(group, s, side) {
  const g = new THREE.Group(), post = mat(0xf2f2f0, .5), black = mat(0x1d1f24, .5);
  const p = box(.16, 3.6, .16, post); p.position.y = 1.8; g.add(p);
  for (const a of [.7, -.7]) { const x = box(1.4, .16, .04, mat(0xffffff, .5)); x.rotation.z = a; x.position.set(0, 3.5, -.1); g.add(x); }
  // facing local −z: towards the traffic that has to stop here (placeOnRoad turns the oncoming side round)
  const lamps = [];
  for (const dx of [-.32, .32]) {
    const hood = box(.3, .3, .2, black); hood.position.set(dx, 2.8, 0); g.add(hood);
    const m = new THREE.MeshStandardMaterial({ color: 0x441111, emissive: 0xff2010, emissiveIntensity: 0 }); lamps.push(m);
    const l = new THREE.Mesh(new THREE.CircleGeometry(.12, 16), m); l.position.set(dx, 2.8, -.11); l.rotation.y = Math.PI; g.add(l);
  }
  // the arm pivots at the post; down it lies across the lane (local +x points at the road centre), up it stands on end
  const arm = new THREE.Group(); arm.position.set(0, 1.1, 0);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(ROAD_R + .4, .1, .1), new THREE.MeshStandardMaterial({ map: getTex('stripes'), color: 0xff6060, roughness: .6 }));
  bar.position.x = (ROAD_R + .4) / 2; bar.castShadow = true; arm.add(bar); arm.rotation.z = ARM_UP; g.add(arm);
  placeOnRoad(g, s, side * (RS - .4), 0, side < 0 ? 0 : Math.PI); group.add(g);
  return { arm, lamps };
}

/** Four-car passenger train on the near track, moved along `dir` by fx. */
function buildTrain(group, c, dir) {
  const g = new THREE.Group(), body = mat(0xeef1f4, .45, .2), stripe = mat(0x2f6fd1, .5), dark = mat(0x22262b, .4, .4), glass = mat(0x2a3440, .15, .5);
  const CAR = 19;
  for (let k = 0; k < 4; k++) {
    const car = new THREE.Group(); car.position.z = -k * (CAR + .8);
    { const m = box(3, 3.2, CAR, body); m.position.set(0, 2.3, 0); car.add(m); }
    { const m = box(3.04, .45, CAR - .2, stripe); m.position.set(0, 1.6, 0); car.add(m); }
    { const m = box(3.06, .8, CAR - 1.6, glass); m.position.set(0, 2.75, 0); car.add(m); }
    { const m = box(2.6, .6, CAR - 1, dark); m.position.set(0, .5, 0); car.add(m); }
    if (k === 0) { const m = box(2.9, 1.2, .2, glass); m.position.set(0, 3, CAR / 2 + .02); car.add(m); }
    g.add(car);
  }
  const f = frameAt(c + TRACKS[0]);
  g.userData = { origin: f.p.clone().add(new THREE.Vector3(0, .25, 0)), dir: dir.clone(), len: 4 * (CAR + .8) };
  g.rotation.y = Math.atan2(dir.x, dir.z); g.visible = false;
  g.traverse(o => { o.userData.noOcclude = true; });
  group.add(g);
  return g;
}
