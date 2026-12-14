// 🚆 Railway crossing: the truck stops at the line (as the law says), waits
// while the barrier is down and a train goes by, then crawls over two tracks.
// Every rail head is a short, sharp kick under each wheel — 8 jolts per axle
// in quick succession — which rattles loose and fragile cargo.
//   contract: rails: [frac, ...]   (start of the crossing; the stop line is 4.5 m before it)
//             rails: { "at": [frac, ...], "train": "mini" }   an amusement-park miniature train on a short
//             line that runs between two tunnel portals (MINI) instead of the commuter train
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ctx, DS } from '../core/ctx.js';
import { smoothstep } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { mat, getTex } from '../render/textures.js';
import '../render/mechTextures.js';
import { frameAt, placeOnRoad, ROAD_R, ROAD_S } from '../world/roadFrame.js';
import { icon } from '../ui/icons.js';
import { bx, cy, cn, bl, rod, kitMesh } from '../world/setKit.js';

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

const MINI = { half: 46, v: 9, from: 46 };   // miniature line: track length either side, train speed, start distance

let crossings = [];                // built crossing gear + train for fx

const railsOf = c => TRACKS.flatMap(t => [c + t - GAUGE / 2, c + t + GAUGE / 2]);

export default {
  id: 'rail', key: 'rails', name: '철길 건널목', icon: 'train-front',

  parse(raw, L) {
    const list = (Array.isArray(raw) ? raw : raw.at).map(f => f * L);
    list.mini = !Array.isArray(raw) && raw.train === 'mini';
    return list;
  },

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
      warn('rl' + i, s > c - STOP_TO - 40 && s < c - STOP_TO, `${icon('train-front')} 철길 건널목! 일시정지`);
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
    const half = list.mini ? MINI.half : TRACK_HALF;
    for (const c of list) {
      sign(c - STOP_TO - 40, -1, 'warnRail', .85, 1);
      const f = frameAt(c + CROSS_LEN / 2), dir = f.left.clone();                     // tracks run across the road
      buildTracks(group, c, dir, half, !list.mini);
      for (let o = -half; o <= half; o += 10) for (const t of TRACKS) { const p = frameAt(c + t).p.addScaledVector(dir, o); keepOut(p.x, p.z, 7); }
      if (list.mini) for (const e of [-1, 1]) portal(group, c, dir, e * (half - .3));
      const gear = [crossingGear(group, c - 1.4, -1), crossingGear(group, c + CROSS_LEN + 1.4, 1)];
      const train = list.mini ? buildMiniTrain(group, c, dir) : buildTrain(group, c, dir); train.userData.dynamic = true;   // runs in fx (render/mergeStatic.js)
      crossings.push({ c, gear, train, t0: null, v: list.mini ? MINI.v : TRAIN_V, from: list.mini ? MINI.from : TRAIN_FROM });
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
      const along = -x.from + x.v * t, len = x.train.userData.len;
      const active = t >= 0 && along < x.from + len;
      const down = active && along < 6 + len && DS.s < line;                    // barrier stays down until the last car is past
      x.train.visible = active; if (active) placeTrain(x.train, along);
      const blink = down && Math.floor(DS.t * 2.4) % 2;
      for (const g of x.gear) {
        g.arm.rotation.z += ((down ? 0 : ARM_UP) - g.arm.rotation.z) * .08;
        g.lamps[0].emissiveIntensity = down ? (blink ? 2.6 : .1) : 0; g.lamps[1].emissiveIntensity = down ? (blink ? .1 : 2.6) : 0;
      }
      if (down && ctx.state === 'drive' && !ctx.paused) { const k = Math.floor(DS.t * 2.4); if (k !== x.ding) { x.ding = k; Snd.tone(k % 2 ? 1180 : 980, .12, 'triangle', .035); } }
    }
  },

  tag: raw => `${icon('train-front')} 철길 ×${(raw.at ?? raw).length}`,
  routeMarks: list => list.map(c => [c, icon('train-front')]),
};

// ---------------------------------------------------------------- world building
const box = (w, h, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.castShadow = o.receiveShadow = true; return o; };

/**
 * Track bed height o metres along the track (dir) from the road: level with the road at the
 * crossing, easing onto the ground (+.25) beyond the verge. The ballast top is ~.06 above it,
 * the rail head .19 above it.
 */
function trackY(c, t, dir) {
  const C = ctx.course, base = frameAt(c + t).p;
  return o => { const p = base.clone().addScaledVector(dir, o), k = smoothstep(RS + 2, RS + 14, Math.abs(o)); return base.y + (C.heightAt(p.x, p.z) + .25 - base.y) * k; };
}

/** Ballast, sleepers and rails running off both sides of the road, following the ground. */
function buildTracks(group, c, dir, TRACK_HALF, poles = true) {
  const C = ctx.course, dummy = new THREE.Object3D(), yaw = Math.atan2(dir.x, dir.z);
  const ballast = [], sleepers = [], rails = [];
  for (const t of TRACKS) {
    const base = frameAt(c + t).p, yAt = trackY(c, t, dir);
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
  for (let o = -TRACK_HALF + 10; poles && o < TRACK_HALF; o += 45) {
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
    const m = new THREE.MeshStandardMaterial({ color: 0x441111, emissive: 0xff2010, emissiveIntensity: 0 }); m.userData.live = true; lamps.push(m);
    const l = new THREE.Mesh(new THREE.CircleGeometry(.12, 16), m); l.position.set(dx, 2.8, -.11); l.rotation.y = Math.PI; g.add(l);
  }
  // the arm pivots at the post; down it lies across the lane (local +x points at the road centre), up it stands on end
  const arm = new THREE.Group(); arm.position.set(0, 1.1, 0); arm.userData.dynamic = true;   // swings in fx (render/mergeStatic.js)
  const bar = new THREE.Mesh(new THREE.BoxGeometry(ROAD_R + .4, .1, .1), new THREE.MeshStandardMaterial({ map: getTex('stripes'), color: 0xff6060, roughness: .6 }));
  bar.position.x = (ROAD_R + .4) / 2; bar.castShadow = true; arm.add(bar); arm.rotation.z = ARM_UP; g.add(arm);
  placeOnRoad(g, s, side * (RS - .4), 0, side < 0 ? 0 : Math.PI); group.add(g);
  return { arm, lamps };
}

// ---- train
/** Put the train `along` metres down the line, each car level with the track bed under its two bogies. */
function placeTrain(g, along) {
  const u = g.userData, bogie = u.bogie ?? CAR / 2 - 2.5;
  g.position.copy(u.origin).addScaledVector(u.dir, along);
  for (const car of g.children) {
    const s = along + car.position.z, yF = u.bedY(s + bogie), yB = u.bedY(s - bogie);
    car.position.y = (yF + yB) / 2 + .25 - u.origin.y;
    car.rotation.x = -Math.atan2(yF - yB, 2 * bogie);
    if (u.half) car.visible = Math.abs(s) < u.half - .3;   // miniature cars disappear into the tunnel portals
  }
}
// A four-car electric commuter train (cab cars at both ends), built once per crossing from simple
// parts and merged into one mesh per material: 8 draw calls for the whole train, ~5k triangles.
// Local axes: x across the track, y up from just above the rail head, z along the track (+z = ahead).
const CAR = 19, GAP = .8, NCARS = 4;
const FLOOR = 1.15, SIDE = 1.5, EAVE = 3.35, ROOF = 4.0;   // car body cross-section (m)
const BELT = 2.2;                                          // the cab's windscreen leans back above this height
const NOSE = 1.25;                                         // how far the windscreen top sits behind the cab front
const WHEEL_R = .43, WHEEL_Y = .37;

/** Car body: the cross-section extruded along z, centred; cab = which end (+1 / −1 / 0) gets the raked windscreen. */
function carShell(cab) {
  const s = new THREE.Shape(), r = .55, roofW = SIDE - r;
  s.moveTo(-SIDE, FLOOR); s.lineTo(SIDE, FLOOR); s.lineTo(SIDE, BELT); s.lineTo(SIDE, EAVE);
  s.quadraticCurveTo(SIDE, ROOF - .12, roofW, ROOF - .05); s.lineTo(-roofW, ROOF - .05);
  s.quadraticCurveTo(-SIDE, ROOF - .12, -SIDE, EAVE); s.lineTo(-SIDE, BELT); s.lineTo(-SIDE, FLOOR);
  const g = new THREE.ExtrudeGeometry(s, { depth: CAR, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -CAR / 2);
  if (cab) {   // rake the cab end: everything above the belt line slopes back in a straight line
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i); if (Math.abs(z - cab * CAR / 2) > 1e-3) continue;
      p.setZ(i, z - cab * rakeAt(p.getY(i)));
    }
    g.computeVertexNormals();
  }
  return g;
}
/** How far the cab front surface sits behind the cab end at height y. */
const rakeAt = y => NOSE * THREE.MathUtils.clamp((y - BELT) / (ROOF - BELT), 0, 1);

function buildTrain(group, c, dir) {
  const M = {
    body: mat(0xe8ecf0, .32, .55),                  // stainless steel
    band: mat(0x2f6fd1, .45, .1), accent: mat(0x63b8ff, .4, .1),
    door: mat(0xcdd3da, .35, .5), glass: mat(0x18222e, .08, .85),
    under: mat(0x2a2d32, .7, .3), roof: mat(0xaeb5bd, .55, .4),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff1cc, emissiveIntensity: 1.8 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x661010, emissive: 0xff2a1a, emissiveIntensity: 1.6 }),
  };
  const parts = Object.fromEntries(Object.keys(M).map(k => [k, []]));
  const add = (k, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    parts[k].push(geo.index ? geo.toNonIndexed() : geo); return geo;
  };
  const B = (k, w, h, d, x, y, z, rx = 0) => add(k, new THREE.BoxGeometry(w, h, d), x, y, z, rx);
  // both sides at once (x mirrored)
  const B2 = (k, w, h, d, x, y, z) => { B(k, w, h, d, x, y, z); B(k, w, h, d, -x, y, z); };
  const SKIN = SIDE + .015;                         // fittings sit a hair proud of the body side
  const g = new THREE.Group();

  for (let n = 0; n < NCARS; n++) {
    const z0 = -n * (CAR + GAP), cab = n === 0 ? 1 : n === NCARS - 1 ? -1 : 0;
    for (const k in parts) parts[k] = [];
    add('body', carShell(cab), 0, 0, z0);
    // livery: blue band under the windows, thin light-blue line above them
    B2('band', .03, .34, CAR - .02, SKIN, 1.78, z0);
    const cut = cab ? rakeAt(3.26) + .05 : .02;                  // the upper line stops short of the raked cab face
    B2('accent', .03, .07, CAR - cut, SKIN, 3.22, z0 - cab * cut / 2);
    // three double doors a side, each leaf with a tall window, and the side windows between them
    const doors = [-6.4, 0, 6.4];
    for (const dz of doors) {
      B2('door', .03, 2.05, 1.36, SKIN + .005, FLOOR + 1.07, z0 + dz);
      for (const leaf of [-.34, .34]) B2('glass', .04, .95, .5, SKIN + .01, 2.6, z0 + dz + leaf);
      B2('under', .045, 2.05, .03, SKIN + .01, FLOOR + 1.07, z0 + dz);      // the seam between the leaves
    }
    const wins = [[-3.2, 4.2], [3.2, 4.2], [-8.25, 2.1], [8.25, 2.1]];
    for (const [wz, w] of wins) {
      if (cab && Math.sign(wz) === cab && Math.abs(wz) > 7) { B2('glass', .04, .8, .9, SKIN + .005, 2.65, z0 + wz - cab * .2); continue; }   // small cab side window
      B2('glass', .04, .84, w, SKIN + .005, 2.66, z0 + wz);
    }
    // roof: air-conditioning units; a pantograph on the second car
    for (const rz of [-5, 5]) { B('roof', 2.1, .32, 3.4, 0, ROOF + .1, z0 + rz); B('under', 1.7, .06, 2.6, 0, ROOF + .29, z0 + rz); }
    if (n === 1) {
      B('under', 1.2, .2, 1.4, 0, ROOF + .05, z0);
      add('roof', new THREE.CylinderGeometry(.035, .035, 1.6, 5), 0, ROOF + .65, z0 - .45, -.9);
      add('roof', new THREE.CylinderGeometry(.035, .035, 1.3, 5), 0, ROOF + .65, z0 + .2, .95);
      B('roof', 1.8, .06, .25, 0, ROOF + 1.15, z0 - .05);
    }
    // underframe: equipment boxes between the bogies, then two bogies with four wheels each
    B('under', 2.5, .5, CAR - 7.2, 0, FLOOR - .27, z0);
    for (const ez of [-2.2, 1.6]) B('roof', 2.3, .42, 1.6, 0, FLOOR - .48, z0 + ez);
    for (const bz of [-(CAR / 2 - 2.5), CAR / 2 - 2.5]) {
      B('under', 2.1, .32, 2.7, 0, WHEEL_Y + .2, z0 + bz);
      B2('under', .1, .26, 2.9, 1.0, WHEEL_Y + .05, z0 + bz);                // side frames with the axle boxes
      for (const az of [-1.05, 1.05]) for (const sx of [-1, 1])
        add('under', new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, .13, 12), sx * GAUGE / 2, WHEEL_Y, z0 + bz + az, 0, 0, Math.PI / 2);
    }
    // gangway bellows to the next car
    if (n < NCARS - 1) B('under', 2.2, 2.6, GAP + .2, 0, FLOOR + 1.35, z0 - CAR / 2 - GAP / 2);
    if (cab) {   // cab end: raked windscreen, destination sign, lights, skirt and coupler
      // the glass and sign lie on the raked face, a few cm proud of it
      const zf = z0 + cab * CAR / 2, rake = Math.atan2(NOSE, ROOF - BELT), onFace = y => zf - cab * (rakeAt(y) - .04);
      B('glass', 2.5, 1.05, .04, 0, BELT + .62, onFace(BELT + .62), -cab * rake);
      B('under', 1.5, .22, .04, 0, ROOF - .45, onFace(ROOF - .45), -cab * rake);   // destination sign
      B('lamp', 1.1, .1, .045, 0, ROOF - .45, onFace(ROOF - .45) + cab * .012, -cab * rake);   // its lit text strip
      for (const sx of [-1, 1]) {   // leading end: headlights on; trailing end: red tail lights on
        B(cab > 0 ? 'lamp' : 'glass', .34, .16, .05, sx * 1.0, 1.72, zf + cab * .01);
        B(cab > 0 ? 'glass' : 'tail', .14, .14, .05, sx * 1.32, 1.72, zf + cab * .01);
      }
      B('band', 2.4, .34, .04, 0, 1.78, zf + cab * .01);
      B('under', 2.7, .5, .3, 0, FLOOR - .2, zf - cab * .1);                // skirt / snowplough
      B('under', .35, .3, .7, 0, FLOOR - .5, zf + cab * .25);              // coupler
    }

    // each car is its own group so it can ride the track's rise and fall (fx)
    const car = new THREE.Group(); car.position.z = z0;
    for (const [k, list] of Object.entries(parts)) {
      if (!list.length) continue;
      const m = new THREE.Mesh(mergeGeometries(list).translate(0, 0, -z0), M[k]);
      m.castShadow = k !== 'lamp' && k !== 'tail'; m.receiveShadow = true; car.add(m);
    }
    g.add(car);
  }

  const f = frameAt(c + TRACKS[0]);
  // origin: the train's local y = 0 is .25 above the track bed (wheels on the rail heads)
  g.userData = { origin: f.p.clone().add(new THREE.Vector3(0, .25, 0)), dir: dir.clone(), len: NCARS * (CAR + GAP), bedY: trackY(c, TRACKS[0], dir) };
  g.rotation.y = Math.atan2(dir.x, dir.z); g.visible = false;
  g.traverse(o => { o.userData.noOcclude = true; });
  group.add(g);
  return g;
}

// ---- miniature train (amusement park)
/** A tunnel portal at the end of the miniature line, o metres along the track from the road: a grassy mound with a stone arch. */
function portal(group, c, dir, o) {
  const C = ctx.course, p = frameAt(c + (TRACKS[0] + TRACKS[1]) / 2).p.addScaledVector(dir, o), e = Math.sign(o);
  const g = new THREE.Group();
  g.add(kitMesh([bl(0x6fae5a, 5.2, 0, 0, 3.4 * e, [1.2, .9, 1.1], 1), bx(0xcbbfae, 9.6, 4.6, 1, 0, 0, 0), bx(0x23262b, 8, 3.4, 1.1, 0, 0, 0),
    ...[-3.1, 3.1].map(x => bx(0xb3a692, .6, 4.8, 1.2, x, 0, 0)), bx(0xf27aa8, 10, .4, 1.2, 0, 4.6, 0), ...[0, 1, 2, 3, 4].map(k => bl([0xffcf4d, 0x7fd1ae, 0x8fb4ff, 0xc9a0ff, 0xff9a6b][k], .25, -3.6 + k * 1.8, 5.2, 0, [1, 1, 1], 0))]));
  g.position.set(p.x, C.heightAt(p.x, p.z) + .05, p.z); g.rotation.y = Math.atan2(dir.x, dir.z);
  group.add(g);
}

/** A little steam-style locomotive and three open coaches, from kit shapes. Local axes as buildTrain (+z = ahead). */
function buildMiniTrain(group, c, dir) {
  const g = new THREE.Group(), RED = 0xd9473f, GOLD = 0xe3b341, INK = 0x2b2f36, Y0 = .12;
  const wheels = (z0, n, gap, col) => { const w = []; for (let k = 0; k < n; k++) for (const sx of [-1, 1]) w.push(cy(col, .3, .3, .12, sx * GAUGE / 2, Y0 + .3 - .06, z0 + (k - (n - 1) / 2) * gap, 12, [0, 0, Math.PI / 2])); return w; };
  const loco = [
    bx(INK, 1.5, .3, 4, 0, Y0 + .35, 0), ...wheels(.2, 3, .75, RED), bx(RED, 1.7, .12, 4.2, 0, Y0 + .65, 0),
    cy(0x2f7a5a, .6, .6, 2.3, 0, Y0 + 1.45 - 1.15, .75, 14, [Math.PI / 2, 0, 0]), ...[0, .7, 1.4].map(z => cy(GOLD, .63, .63, .08, 0, Y0 + 1.45 - .04, z, 14, [Math.PI / 2, 0, 0])),
    cy(INK, .3, .2, .8, 0, Y0 + 1.95, 1.45, 10), cy(INK, .36, .36, .12, 0, Y0 + 2.7, 1.45, 10), bl(GOLD, .22, 0, Y0 + 2.1, .5, [1, .9, 1], 1),
    bx(RED, 1.7, 1.6, 1.5, 0, Y0 + .7, -1.2), bx(0x3d5566, 1.72, .55, .7, 0, Y0 + 1.55, -1.1), bx(0xffcf4d, 1.95, .14, 1.9, 0, Y0 + 2.3, -1.2),
    bl(0xfff3b0, .16, 0, Y0 + 1.45, 1.92, [1, 1, .5], 1), cn(RED, .7, .6, 0, Y0 + .15, 2.05, 4, [Math.PI / 2, Math.PI / 4, 0]),
  ];
  const coach = col => [
    bx(INK, 1.4, .25, 3.2, 0, Y0 + .35, 0), ...wheels(0, 2, 2, INK), bx(col, 1.6, .55, 3.4, 0, Y0 + .6, 0), bx(0xfff3e0, 1.62, .1, 3.42, 0, Y0 + 1.15, 0),
    ...[-.9, .5].map(z => bx(0x8f6238, 1.3, .5, .4, 0, Y0 + .75, z)), ...[-.9, .5].map(z => bx(0x8f6238, 1.3, .55, .1, 0, Y0 + 1.0, z - .2)),
    ...[[-.72, -1.6], [.72, -1.6], [-.72, 1.6], [.72, 1.6]].map(([x, z]) => rod(0xfff3e0, .04, [x, Y0 + 1.2, z], [x, Y0 + 2.2, z], 4)),
    ...[0, 1, 2, 3, 4, 5].map(k => bx(k % 2 ? 0xfff3e0 : col, .3, .1, 3.6, -.75 + k * .3, Y0 + 2.2, 0)),
  ];
  const cars = [[loco, 4.4], [coach(0xf27aa8), 3.6], [coach(0x8fb4ff), 3.6], [coach(0xffcf4d), 3.6]];
  let z = 0;
  for (const [parts, len] of cars) {
    const car = new THREE.Group(); car.position.z = z - len / 2; car.add(kitMesh(parts)); g.add(car);
    z -= len + .35;
  }
  const f = frameAt(c + TRACKS[0]);
  g.userData = { origin: f.p.clone().add(new THREE.Vector3(0, .25, 0)), dir: dir.clone(), len: -z, bedY: trackY(c, TRACKS[0], dir), bogie: 1.1, half: MINI.half };
  g.rotation.y = Math.atan2(dir.x, dir.z); g.visible = false;
  g.traverse(o => { o.userData.noOcclude = true; });
  group.add(g);
  return g;
}
