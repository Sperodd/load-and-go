// 🎉 Parade: a rehearsal parade bursts out of its gate beside the road and marches across in front
// of the truck. The driver slams on the brakes (EMERGENCY m/s², like a red light), waits at the line
// while the band, mascots and floats go by, then pulls away once the tail has left our lane.
// Each crossing shows a different part of the parade; the last one is the whole finale.
//   contract: parades: [frac, ...]   (start of the parade street across the road)
//
// Staging: the parade street runs off both sides of the road through two curtained gates, lined with
// spectators and bunting. A marshal on our sidewalk raises a stop paddle, confetti cannons fire as the
// head reaches the road, and a little march plays while it passes. One set of parade units is built
// and moved to whichever crossing is running (they never overlap).
import * as THREE from 'three';
import { ctx, DS } from '../core/ctx.js';
import { smoothstep, clamp } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { frameAt, placeOnRoad, ROAD_R, ROAD_S } from '../world/roadFrame.js';
import { paint, bx, cy, cn, bl, rod, join, at, kitMesh } from '../world/setKit.js';
import { icon } from '../ui/icons.js';

const RS = ROAD_R + ROAD_S;
const EMERGENCY = 6.0;          // braking for the parade (m/s², as a red light)
const BRAKE_ZONE = 45;          // metres before the line where emergency braking is allowed
const HOLD = 1.6;               // the truck creeps to the line over the last metres
const STOP_TO = 6;              // truck centre stops this far before the parade street
const TRIGGER = 44;             // the parade comes out of its gate when the truck is this far from the line
const PATH_W = 4.4;             // width of the parade street (along the road)
const GATE = 14;                // the gates stand this far from the road centre, right (entry) and left (exit)
const V = 4.6;                  // marching speed (m/s): a brisk parade, so the wait stays short
const STEP_HZ = 2.3;            // marching steps per second at that speed
const ENTRY_T = 6.5;            // seconds from the trigger until the head steps onto the road (the truck is braking then)
const BACKSTAGE = V * ENTRY_T - GATE + RS;   // the head starts this far behind the entry gate
const RELEASE = -.2;            // the truck may go once the tail has passed this offset (out of our lane)
const GAP = 1.0;                // space between parade units (m)
const WARN_AHEAD = TRIGGER;

const PI = Math.PI;
const SKINS = [0xf1c7a5, 0xd9a47c, 0xf6d5bd, 0xc68b62];
const BRIGHT = [0xf27aa8, 0xffcf4d, 0x7fd1ae, 0x8fb4ff, 0xc9a0ff, 0xff9a6b, 0xe5533d, 0xffffff];
const GOLD = 0xe3b341, INK = 0x2b2f36, WHITE = 0xf7f7f2;

// Which units march at each crossing (head first): part of the parade at the earlier crossings, the full finale at the last.
const FULL = ['banner', 'major', 'band', 'cheer', 'castle', 'mascots', 'balloons', 'teddy', 'rainbow'];
const PROGRAMS = [['banner', 'major', 'band', 'cheer', 'castle'], ['banner', 'mascots', 'balloons', 'teddy', 'rainbow']];
const SHOE = 0x2b2f36, HAIRS = [0x3b2a20, 0x5a3a22, 0x1f1a17, 0x8a5a2b, 0xd9b26a];

let S = null;                   // built parade: { units, list, confetti, beat }

export default {
  id: 'parade', key: 'parades', name: '퍼레이드 행렬', icon: 'party-popper',

  parse(raw, L) {
    return raw.map((f, i) => {
      const prog = i === raw.length - 1 ? FULL : PROGRAMS[i % PROGRAMS.length];
      return { c: f * L, stop: f * L - STOP_TO, i, prog, t0: null, ph: null };
    });
  },

  speedLimit(list, s) {
    for (const p of list) if (s > p.stop - HOLD && s < p.stop) return 0;
    return Infinity;
  },

  brakeLimit(list, s) {
    for (const p of list) if (s > p.stop - BRAKE_ZONE && s <= p.stop) return EMERGENCY;
    return 0;
  },

  /** Start the parade when the truck comes near; hold the truck at the line until the tail has gone by. */
  driveControl(list, s, t, v, dt) {
    for (const p of list) {
      if (s < p.stop - TRIGGER) { if (s < p.stop - TRIGGER - 2) { p.t0 = null; p.ph = null; } continue; }
      if (p.t0 == null) {
        p.t0 = t; p.ph = 'march'; p.burst = 0;
        if (!ctx.paused) { Snd.tone(2700, .1, 'square', .05); Snd.tone(2700, .3, 'square', .05, .16); }   // marshal's whistle
      }
      if (p.ph === 'hold' || (p.ph === 'march' && s >= p.stop - .05)) {
        if (t - p.t0 >= clearTime(p)) { p.ph = 'go'; continue; }
        if (p.ph !== 'hold') { p.ph = 'hold'; p.vh = v; }
        p.vh = Math.max(0, p.vh - EMERGENCY * dt);
        return p.vh;
      }
    }
    return null;
  },

  onDrive(list, { s, warn }) {
    list.forEach((p, i) => {
      warn('pr' + i, s > p.stop - WARN_AHEAD && s < p.stop, `${icon('party-popper')} 퍼레이드 행렬! 급정거합니다`);
      warn('pg' + i, p.ph === 'go' && s < p.stop + 4, `${icon('flag')} 행렬이 지나갔어요. 출발!`);
    });
  },

  markingCuts: list => { const cuts = list.map(p => [p.c - 2.6, p.c + PATH_W + .3]); return { centre: cuts, edge: list.map(p => [p.c - .2, p.c + PATH_W + .2]) }; },

  /** The parade street across the road: a pink band with white edges, and a stop line in our lane. */
  buildRoad(list, { add, buildStrip, R, DECAL, whiteM, decalOpts }) {
    const pinkM = new THREE.MeshStandardMaterial({ color: 0xf2a7c3, roughness: .85, ...decalOpts });
    const dotM = new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: .85, ...decalOpts });
    for (const p of list) {
      add(buildStrip([{ o: -R - .05, dy: DECAL, u: 0 }, { o: R + .05, dy: DECAL, u: 1 }], p.c, p.c + PATH_W, { ds: .5 }), pinkM);
      for (const e of [p.c, p.c + PATH_W - .25]) add(buildStrip([{ o: -R, dy: DECAL * 1.5, u: 0 }, { o: R, dy: DECAL * 1.5, u: 1 }], e, e + .25, { ds: .25 }), whiteM);
      for (let o = -R + .6; o < R - .3; o += 1.2) add(buildStrip([{ o, dy: DECAL * 1.5, u: 0 }, { o: o + .45, dy: DECAL * 1.5, u: 1 }], p.c + PATH_W / 2 - .22, p.c + PATH_W / 2 + .22, { ds: .44 }), dotM);   // dotted centre of the street
      add(buildStrip([{ o: -R + .3, dy: DECAL, u: 0 }, { o: -.25, dy: DECAL, u: 1 }], p.stop + 2.6, p.stop + 3, { ds: .4 }), whiteM);   // stop line in our lane
    }
  },

  buildRoadside(list, { group, keepOut }) {
    S = { list, units: buildUnits(group), confetti: buildConfetti(group), beat: -1 };
    for (const p of list) {
      const cc = p.c + PATH_W / 2, f = frameAt(cc);
      p.dir = f.left.clone(); p.along = f.th.clone(); p.origin = f.p.clone(); p.yaw = Math.atan2(p.dir.x, p.dir.z);
      p.bedY = streetY(p);
      p.ground = f.p.y;
      for (let o = -GATE - 4; o <= GATE + 4; o += 4) { const q = p.origin.clone().addScaledVector(p.dir, o); keepOut(q.x, q.z, Math.abs(o) < RS ? 0 : 4.5); }
      buildStreet(group, p);
      p.marshal = buildMarshal(group, p);
      p.cannons = [];
      for (const side of [-1, 1]) for (const e of [-1, 1]) {
        const o = side * (RS - .55), x = e * (PATH_W / 2 + .7), pos = p.origin.clone().addScaledVector(p.dir, o).addScaledVector(p.along, x);
        pos.y = p.ground + .15;
        const g = new THREE.Group(); g.add(kitMesh(cannon())); g.position.copy(pos); g.rotation.y = Math.atan2(-side * p.dir.x, -side * p.dir.z); group.add(g);
        p.cannons.push({ pos: pos.clone().add(new THREE.Vector3(0, .9, 0)), aim: p.dir.clone().multiplyScalar(-side) });
      }
    }
  },

  fx(dt) {
    if (!S || !ctx.course?.mech?.parade) return;
    const driving = ctx.state === 'drive' || ctx.state === 'arrive', run = driving && !ctx.paused;
    let cur = null;
    if (driving) for (const p of S.list) if (p.t0 != null && (!cur || p.t0 > cur.t0)) cur = p;
    for (const u of Object.values(S.units)) u.visible = false;
    const now = DS.t;
    if (cur) {
      const t = now - cur.t0, head = -GATE - BACKSTAGE + V * t;
      let back = 0, onRoad = false;
      for (const k of cur.prog) {
        const u = S.units[k], o = head - back - u.userData.len / 2;
        back += u.userData.len + GAP;
        if (o < -GATE || o > GATE) continue;
        u.visible = true; placeUnit(u, cur, o, now);
        if (Math.abs(o) < RS) onRoad = true;
      }
      // confetti: a volley as the head reaches the road, then every 2.4 s while the parade is on it
      if (run && onRoad && now - (cur.burst || 0) > 2.4) { cur.burst = now; for (const c of cur.cannons) emitConfetti(c, cur.ground); Snd.hit(.18, 900, .25, 'highpass'); }
      // the march: one note per beat, louder near the crossing
      const tail = head - back, playing = tail < GATE && head > -GATE - 4;
      const beat = Math.floor(now / .17);
      if (run && playing && beat !== S.beat) { S.beat = beat; playBeat(beat, clamp(1 - Math.abs(DS.s - cur.c) / 90, 0, 1)); }
    }
    for (const p of S.list) {   // marshal's paddle: up while his parade is running
      const up = p === cur && p.ph !== 'go' ? 1 : 0, a = p.marshal;
      a.rotation.x += (-2.5 * up - a.rotation.x) * Math.min(1, dt * 6);
    }
    updateConfetti(S.confetti, driving ? dt : 0, driving);
  },

  tag: raw => `${icon('party-popper')} 퍼레이드 ×${raw.length}`,
  routeMarks: list => list.map(p => [p.c, icon('party-popper')]),
};

/** Seconds from the parade's start until its tail has left our lane. */
function clearTime(p) {
  const len = p.prog.reduce((a, k) => a + S.units[k].userData.len + GAP, -GAP);
  return (RELEASE + GATE + BACKSTAGE + len) / V;
}

/** Height of the parade street o metres from the road centre: the road, the kerb, then easing onto the ground. */
function streetY(p) {
  const C = ctx.course;
  return o => {
    const q = p.origin.clone().addScaledVector(p.dir, o), a = Math.abs(o);
    const kerb = .15 * smoothstep(ROAD_R, ROAD_R + .3, a) * (1 - smoothstep(RS, RS + .3, a));
    const k = smoothstep(RS + .3, RS + 6, a);
    return p.origin.y + kerb + (C.heightAt(q.x, q.z) + .06 - p.origin.y) * k;
  };
}

// ---------------------------------------------------------------- staging around each crossing
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

/** Paving, gates with curtains, bunting and two rows of spectators along the parade street. */
function buildStreet(group, p) {
  const parts = [], R = rng(p.i * 7919 + 13);
  const put = (geos, o, x, ry, dy = 0) => {   // place local geometry o along the street, x along the road
    const q = p.origin.clone().addScaledVector(p.dir, o).addScaledVector(p.along, x);
    parts.push(at(geos, q.x, p.bedY(o) + dy, q.z, ry));
  };
  // paving off the road, with white kerbs on both edges
  for (const side of [-1, 1]) for (let o = RS + .5; o < GATE + 3; o += 1) {
    const oo = side * o;
    put([bx(0xf0d2bf, PATH_W, .16, 1.02, 0, -.12, 0), bx(WHITE, .18, .2, 1.02, -PATH_W / 2 - .09, -.12, 0), bx(WHITE, .18, .2, 1.02, PATH_W / 2 + .09, -.12, 0)], oo, 0, p.yaw);
  }
  // gates: right = entry (curtain behind it, away from the road), left = exit
  for (const side of [-1, 1]) put(gateGeo(side), side * GATE, 0, p.yaw);
  // bulbs round each arch and up its posts
  const glow = [], w = PATH_W / 2 + .5, gl = (geos, o) => { const q = p.origin.clone().addScaledVector(p.dir, o); glow.push(at(geos, q.x, p.bedY(o), q.z, p.yaw)); };
  for (const side of [-1, 1]) gl([...Array.from({ length: 15 }, (_, k) => { const a = k / 14 * PI; return bl(BULB[k % 3], .08, Math.cos(a) * w, 4 + Math.sin(a) * 1.4, -side * .2, [1, 1, 1], 1); }),
    ...[-1, 1].flatMap(e => Array.from({ length: 5 }, (_, k) => bl(BULB[(k + 1) % 3], .06, e * w, .45 + k * .9, -side * .33, [1, 1, 1], 1)))], side * GATE);
  // bunting strings across the street, on poles at both edges
  for (const side of [-1, 1]) for (const o of [RS + 2.5, RS + 6.5, GATE - 2.5]) {
    const g = [];
    for (const e of [-1, 1]) g.push(cy(WHITE, .05, .05, 3.4, e * (PATH_W / 2 + .35), 0, 0, 5));
    g.push(rod(0xd9d0c4, .015, [-(PATH_W / 2 + .35), 3.25, 0], [PATH_W / 2 + .35, 3.25, 0], 3));
    for (let k = 0; k < 9; k++) { const x = -PATH_W / 2 + .1 + k * (PATH_W - .2) / 8, sag = .35 * (1 - ((x / (PATH_W / 2 + .35)) ** 2)); g.push(cn(BRIGHT[(k + o | 0) % 6], .13, .32, x, 2.95 - sag, 0, 3, [PI, 0, 0])); }
    put(g, side * o, 0, p.yaw);
  }
  // spectators turn towards the middle of the parade street (e = which edge of it they stand on)
  const face = (e, jitter) => Math.atan2(-e * p.along.x, -e * p.along.z) + jitter;
  // spectators: two loose rows each side of the street, facing it; kids in front
  for (const side of [-1, 1]) for (let o = RS + 1; o < GATE - 1.2; o += .75) for (const e of [-1, 1]) for (const row of [0, 1]) {
    if (R() < .35) continue;
    const kid = row === 0 && R() < .45, x = e * (PATH_W / 2 + .75 + row * .7 + R() * .2);
    const geo = person({ shirt: BRIGHT[Math.floor(R() * 8)], pants: [0x3d4452, 0x5a6b8a, 0x8f6238, 0x2c3e7a][Math.floor(R() * 4)], skin: SKINS[Math.floor(R() * 4)], h: kid ? .62 : .92 + R() * .14, cap: R() < .3 ? BRIGHT[Math.floor(R() * 6)] : 0, balloon: kid && R() < .5 ? BRIGHT[Math.floor(R() * 6)] : 0 });
    put([geo], side * (o + R() * .3), x, face(e, (R() - .5) * .5));
  }
  // a few on our sidewalk corners too
  for (const side of [-1, 1]) for (const e of [-1, 1]) for (let k = 0; k < 3; k++) {
    const x = e * (PATH_W / 2 + .9 + k * .75), o = side * (ROAD_R + .5 + R() * .7);
    put([person({ shirt: BRIGHT[Math.floor(R() * 8)], skin: SKINS[Math.floor(R() * 4)], h: R() < .3 ? .62 : .95 })], o, x, face(e, -e * side * .35 + (R() - .5) * .4), 0);   // turned a little towards the road, where the parade passes
  }
  const m = kitMesh(parts); m.userData.noOcclude = true; group.add(m);
  const lit = new THREE.Mesh(join(glow), GLOW); lit.userData.noOcclude = true; group.add(lit);
}

/** A striped arch over the parade street; the entry gate (side −1) has a curtain on its far side. */
function gateGeo(side) {
  const w = PATH_W / 2 + .5, g = [];
  for (const e of [-1, 1]) {
    g.push(cy(e < 0 ? 0xf27aa8 : 0x8fb4ff, .28, .32, 4, e * w, 0, 0, 10));
    for (let k = 0; k < 4; k++) g.push(cy(WHITE, .3, .3, .18, e * w, .6 + k * .9, 0, 10));
    g.push(bl(0xffcf4d, .36, e * w, 4.3, 0), cn(BRIGHT[e < 0 ? 4 : 2], .3, .7, e * w, 4.55, 0, 8));
  }
  for (let k = 0; k < 12; k++) {   // the arch
    const a0 = k / 12 * PI, a1 = (k + 1) / 12 * PI;
    g.push(rod(BRIGHT[k % 6], .17, [Math.cos(a0) * w, 4 + Math.sin(a0) * 1.4, 0], [Math.cos(a1) * w, 4 + Math.sin(a1) * 1.4, 0], 6));
  }
  g.push(bx(WHITE, 2.6, .8, .14, 0, 4.7, 0), bx(0xf27aa8, 2.4, .62, .16, 0, 4.79, 0));   // sign board
  for (let k = 0; k < 5; k++) g.push(bl(BRIGHT[k + 1], .1, -.9 + k * .45, 5.1, .1, [1, 1, .5], 0));
  if (side < 0) {   // backstage curtain, so the parade appears out of the gate
    g.push(bx(0x7a3e8e, 2 * w + .6, 4, .12, 0, 0, -.55), bx(GOLD, 2 * w + .6, .2, .16, 0, 3.85, -.55));
    for (let k = 0; k < 7; k++) g.push(bx(0x8f4ea3, .12, 3.9, .14, -w + k * w / 3, 0, -.5));
  }
  return g;
}

/** Marshal on our sidewalk facing the truck; returns the arm (pivot at the shoulder) holding the stop paddle. */
function buildMarshal(group, p) {
  const g = new THREE.Group();
  g.add(kitMesh(person({ shirt: 0xd8f24a, pants: 0x2c3e7a, skin: SKINS[0], h: 1, cap: 0xe5533d, noArm: 1 })));
  const arm = new THREE.Group(); arm.position.set(.24, 1.33, 0); arm.userData.dynamic = true;
  arm.add(kitMesh([rod(0xd8f24a, .055, [0, 0, 0], [0, -.5, 0]), bl(SKINS[0], .06, 0, -.55, 0), rod(0x9aa3ad, .02, [0, -.55, 0], [0, -.95, 0]),
    cy(0xe5533d, .24, .24, .04, 0, -1.2, 0, 12, [PI / 2, 0, 0]), cy(WHITE, .25, .25, .03, 0, -1.2, -.005, 12, [PI / 2, 0, 0]), bx(WHITE, .3, .07, .05, 0, -1.235, .02)]));
  g.add(arm);
  placeOnRoad(g, p.stop + 4.2, -(RS - .7), 0, PI);
  g.traverse(o => { o.userData.noOcclude = true; });
  group.add(g);
  return arm;
}

const cannon = () => [bx(0x3d4452, .5, .3, .5, 0, 0, 0), cy(0xf27aa8, .14, .18, .8, 0, .15, .15, 10, [.7, 0, 0]), cy(0xffcf4d, .16, .16, .08, 0, .65, .45, 10, [.7, 0, 0])];

// ---------------------------------------------------------------- people and parade units
/** A standing person from kit shapes, facing +z, feet at y = 0. h scales the whole figure. */
// legs: 0 leaves them off (marchers get their own swinging legs). skirt: a flared skirt over the hips. hair: hair colour.
function person({ shirt, pants = 0x3d4452, skin = SKINS[0], h = 1, cap = 0, hat = 0, balloon = 0, noArm = 0, arms = 1, legs = 1, skirt = 0, hair = HAIRS[0], tail = 0 }) {
  const g = [
    cy(shirt, .2, .17, .58, 0, .8, 0, 10), bl(shirt, .2, 0, 1.33, 0, [1.12, .42, .78], 1),           // torso and shoulders
    cy(pants, .17, .18, .14, 0, .74, 0, 10),                                                          // hips
    cy(skin, .055, .06, .12, 0, 1.36, 0, 6), bl(skin, .145, 0, 1.58, .01, [1, 1.1, 1], 2),               // neck and head
    bl(INK, .018, -.05, 1.6, .14, [1, 1, .5], 0), bl(INK, .018, .05, 1.6, .14, [1, 1, .5], 0),            // eyes
  ];
  if (legs) for (const e of [-1, 1]) g.push(cy(pants, .075, .065, .76, e * .09, .06, 0, 6), bx(SHOE, .12, .08, .24, e * .09, 0, .04));
  if (skirt) g.push(cy(skirt, .18, .32, .3, 0, .6, 0, 12));
  if (arms) {
    g.push(rod(shirt, .055, [-.25, 1.3, 0], [-.29, .86, .06]), bl(skin, .055, -.29, .82, .07));
    if (!noArm) g.push(rod(shirt, .055, [.25, 1.3, 0], [.29, .86, .06]), bl(skin, .055, .29, .82, .07));
  }
  if (!cap && !hat) g.push(bl(hair, .155, 0, 1.63, -.02, [1.02, .82, 1.04], 1));
  if (tail) g.push(bl(hair, .07, 0, 1.6, -.17, [1, 1.6, 1], 1), bl(tail, .045, 0, 1.68, -.15, [1, 1, 1], 0));
  if (cap) g.push(cy(cap, .155, .155, .08, 0, 1.63, 0, 10), bx(cap, .2, .03, .15, 0, 1.63, .15));
  if (hat) g.push(cy(hat, .15, .14, .42, 0, 1.64, 0, 10), cy(GOLD, .155, .155, .06, 0, 1.68, 0, 10), bl(WHITE, .07, 0, 2.12, 0, [1, 1.4, 1], 1));
  if (balloon) g.push(rod(0xd9d0c4, .008, [.28, .84, .06], [.35, 1.9, .1], 3), bl(balloon, .17, .35, 2.05, .1, [1, 1.2, 1], 1));
  const geo = join(g); if (h !== 1) geo.scale(h, h, h); return geo;
}

/** A small tow tractor pulling a float, its front at z = 0 (local, facing +z). */
function tractor(c, at0) {
  return at([bx(c, 1.3, .6, 1.4, 0, .28, -.7), bx(WHITE, 1.1, .1, .5, 0, .88, -1.1), rod(INK, .04, [-.5, .9, -1.35], [-.5, 1.75, -1.35]), rod(INK, .04, [.5, .9, -1.35], [.5, 1.75, -1.35]),
    bx(c, 1.2, .08, .9, 0, 1.75, -1.1), cy(INK, .32, .32, .22, -.6, .32, -1.05, 10, [0, 0, PI / 2]), cy(INK, .32, .32, .22, .6, .32, -1.05, 10, [0, 0, PI / 2]),
    cy(INK, .22, .22, .18, -.55, .22, -.25, 8, [0, 0, PI / 2]), cy(INK, .22, .22, .18, .55, .22, -.25, 8, [0, 0, PI / 2]), bl(0xfff3b0, .08, -.4, .62, 0, [1, 1, .5], 0), bl(0xfff3b0, .08, .4, .62, 0, [1, 1, .5], 0),
    bx(INK, .12, .12, .9, 0, .3, -1.6), person({ shirt: 0xe5533d, h: .72, cap: 0xffcf4d }).translate(0, .45, -1.2)], 0, 0, at0);
}

/** Float deck: a skirted platform with ball trim and hidden wheels, length l, centred. */
function deck(c, l, trim = WHITE) {
  const g = [bx(c, 2.8, .75, l, 0, .2, 0), bx(trim, 2.9, .08, l + .1, 0, .95, 0), cy(INK, .3, .3, .3, -1.1, .15, l / 2 - .7, 8, [0, 0, PI / 2]), cy(INK, .3, .3, .3, 1.1, .15, l / 2 - .7, 8, [0, 0, PI / 2]), cy(INK, .3, .3, .3, -1.1, .15, -l / 2 + .7, 8, [0, 0, PI / 2]), cy(INK, .3, .3, .3, 1.1, .15, -l / 2 + .7, 8, [0, 0, PI / 2])];
  for (let k = 0; k < Math.floor(l / .9); k++) for (const e of [-1, 1]) g.push(bx(BRIGHT[k % 6], .04, .5, .5, e * 1.42, .3, -l / 2 + .45 + k * .9, [PI / 4, 0, 0]));   // diamond skirt pattern
  return g;
}
/** Glowing bulbs along both sides of a float deck (drawn unlit, so they shine at magic hour). */
const BULB = [0xfff1c2, 0xffd36b, 0xffb3d1];
function lights(l, y = 1.0, x = 1.45) {
  const g = [];
  for (let k = 0; k <= Math.floor(l / .4); k++) for (const e of [-1, 1]) g.push(bl(BULB[k % 3], .055, e * x, y, -l / 2 + k * .4, [1, 1, 1], 1));
  return g;
}
const SMOOTH = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .62, vertexColors: true });
const GLOW = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
const smoothMesh = parts => { const m = new THREE.Mesh(join(parts), SMOOTH); m.castShadow = true; return m; };
/** Two swinging legs (with shoes) for a marcher whose hips are at x, z; adds them to anim. */
function legs(anim, name, x, z, pants, ph = 0, sock = 0) {
  for (const e of [-1, 1]) anim[name + (e < 0 ? 'L' : 'R')] = { p: [x + e * .09, .82, z], swing: ph + (e < 0 ? 0 : PI),
    geo: [cy(pants, .075, .065, .76, 0, -.76, 0, 8), ...(sock ? [cy(sock, .07, .07, .2, 0, -.78, 0, 8)] : []), bx(SHOE, .12, .08, .24, 0, -.84, .04)] };
  return anim;
}

/** Every parade unit as a group: a static body plus named moving parts (u.userData.anim). */
function buildUnits(group) {
  const root = new THREE.Group(); root.userData.dynamic = true; group.add(root);
  const units = {};
  // anim: { name: { p: pivot, geo, turn?, at? } } moving parts, optionally inside a holder turned by turn and moved to at.
  // turn: the whole unit faces local +x (the truck's side of the street) instead of the way it marches.
  // swing: phase of a leg swinging about x in step; pump: ±1 for an arm pumping out sideways (cheerleaders).
  const unit = (key, body, anim = {}, turn = 0, glow = []) => {
    const u = new THREE.Group(), inner = new THREE.Group(); inner.rotation.y = turn; u.add(inner); inner.add(smoothMesh(body));
    if (glow.length) inner.add(new THREE.Mesh(join(glow), GLOW));
    const swing = [], pump = [];
    for (const [n, a] of Object.entries(anim)) {
      const h = new THREE.Group(), g = new THREE.Group(); h.rotation.y = a.turn ?? 0; h.position.set(...(a.at ?? [0, 0, 0]));
      g.position.set(...a.p); g.add(smoothMesh(a.geo)); h.add(g); inner.add(h); anim[n] = g;
      if (a.swing != null) swing.push([g, a.swing]);
      if (a.pump) pump.push([g, a.pump, a.ph ?? 0]);
    }
    const box = new THREE.Box3().setFromObject(u);   // centre the unit along the march and measure it
    inner.position.z = -(box.min.z + box.max.z) / 2;
    u.userData = { len: box.max.z - box.min.z, key, anim, swing, pump }; u.visible = false;
    u.traverse(o => { o.userData.noOcclude = true; }); root.add(u); units[key] = u; return u;
  };

  // banner: two carriers one behind the other, the banner between their poles facing the truck's side
  {
    const B = [], an = {};
    for (const [z, c] of [[1.45, 0xf27aa8], [-1.45, 0x8fb4ff]]) {
      B.push(at([person({ shirt: c, pants: WHITE, skin: SKINS[z > 0 ? 0 : 3], cap: 0xffcf4d, legs: 0, noArm: 1 }), rod(c, .055, [.25, 1.3, 0], [.1, 1.25, .25]), bl(SKINS[0], .055, .08, 1.24, .28)], 0, 0, z));
      B.push(cy(WHITE, .035, .035, 3.0, .05, .5, z + .28, 8), bl(GOLD, .08, .05, 3.55, z + .28, [1, 1, 1], 1));
      legs(an, 'c' + (z > 0 ? 'a' : 'b'), 0, z, WHITE, z > 0 ? 0 : PI);
    }
    const zb = 1.45 + .28 - .05;
    B.push(bx(0xf27aa8, .05, 1.0, 2 * zb, .05, 2.25, 0), bx(GOLD, .07, .1, 2 * zb, .05, 3.22, 0), bx(GOLD, .07, .1, 2 * zb, .05, 2.2, 0));
    for (let k = 0; k < 9; k++) B.push(bl(BRIGHT[k % 6], .1, .05, 2.12, -zb + .2 + k * (2 * zb - .4) / 8, [.5, 1.2, 1], 1));   // scalloped fringe
    for (const e of [-1, 1]) for (let k = 0; k < 5; k++) B.push(bl([0xffcf4d, WHITE, 0x8fb4ff, WHITE, 0xffcf4d][k], .17, .05 + e * .03, 2.72, -1.1 + k * .55, [.3, 1, 1], 1));   // five big dots each face
    unit('banner', B, an, 0, lights(2 * zb, 3.3, .05).filter((_, i) => i % 2 === 0));
  }

  // drum major: tall hat, gold epaulettes, twirling baton, high-stepping legs
  unit('major', [person({ shirt: WHITE, pants: 0xd9473f, skin: SKINS[1], hat: 0xd9473f, noArm: 1, legs: 0 }), rod(WHITE, .055, [.25, 1.3, 0], [.33, 1.8, .12]), bl(SKINS[1], .06, .34, 1.85, .13),
    bl(GOLD, .09, -.24, 1.37, 0, [1, .5, 1], 1), bl(GOLD, .09, .24, 1.37, 0, [1, .5, 1], 1), rod(GOLD, .02, [-.2, 1.3, .17], [.2, .95, .17], 4), rod(GOLD, .02, [.2, 1.3, .17], [-.2, .95, .17], 4)],
    legs({ baton: { p: [.34, 1.9, .14], geo: [rod(GOLD, .022, [-.4, 0, 0], [.4, 0, 0], 6), bl(WHITE, .055, -.42, 0, 0, [1, 1, 1], 1), bl(WHITE, .055, .42, 0, 0, [1, 1, 1], 1)] } }, 'm', 0, 0, 0xd9473f));

  // marching band in step: trumpets in front, then snare, bass drum with cymbals, snare
  const band = [], ban = {};
  const bandsman = (x, z, skin) => person({ shirt: 0x2c3e7a, pants: WHITE, skin, hat: 0x2c3e7a, legs: 0, arms: 0 });
  for (const x of [-1.1, 0, 1.1]) {
    const z = .7, sk = SKINS[(x * 2 + 9 | 0) % 4];
    band.push(at([bandsman(x, z, sk), rod(0x2c3e7a, .055, [-.25, 1.3, 0], [-.08, 1.42, .32]), rod(0x2c3e7a, .055, [.25, 1.3, 0], [.08, 1.42, .32]), bl(sk, .05, 0, 1.44, .34),
      rod(GOLD, .025, [0, 1.52, .15], [0, 1.5, .62], 6), cy(GOLD, .03, .03, .1, 0, 1.38, .4, 6), cy(GOLD, .16, .03, .2, 0, 1.5 - .1, .72, 12, [PI / 2, 0, 0])], x, 0, z));
    legs(ban, 't' + x, x, z, WHITE);
  }
  for (const x of [-1.1, 0, 1.1]) {
    const z = -.7, sk = SKINS[(x * 2 + 12 | 0) % 4], g = [bandsman(x, z, sk)];
    if (x) g.push(rod(0x2c3e7a, .055, [-.25, 1.3, 0], [-.18, .98, .32]), rod(0x2c3e7a, .055, [.25, 1.3, 0], [.18, .98, .32]),
      cy(WHITE, .22, .22, .24, 0, .78, .36, 14), cy(0xd9473f, .225, .225, .05, 0, .78, .36, 14), cy(0xd9473f, .225, .225, .05, 0, .97, .36, 14), cy(0xdad6cc, .21, .21, .01, 0, 1.02, .36, 14),
      rod(0x8f6238, .014, [-.18, .98, .32], [-.06, 1.06, .42], 4), rod(0x8f6238, .014, [.18, .98, .32], [.06, 1.06, .42], 4));
    else g.push(rod(0x2c3e7a, .055, [-.25, 1.3, 0], [-.42, 1.1, .3]), rod(0x2c3e7a, .055, [.25, 1.3, 0], [.42, 1.1, .3]),
      cy(WHITE, .36, .36, .3, 0, 1.0 - .15, .42, 18, [0, 0, PI / 2]), cy(0xd9473f, .37, .37, .06, -.15, 1.0 - .03, .42, 18, [0, 0, PI / 2]), cy(0xd9473f, .37, .37, .06, .15, 1.0 - .03, .42, 18, [0, 0, PI / 2]),
      bl(GOLD, .13, 0, 1.0, .42, [.15, 1, 1], 1), cy(GOLD, .2, .2, .015, -.46, 1.1, .3, 14, [0, 0, PI / 2]), cy(GOLD, .2, .2, .015, .46, 1.1, .3, 14, [0, 0, PI / 2]));
    band.push(at(g, x, 0, z));
    legs(ban, 'd' + x, x, z, WHITE);
  }
  unit('band', band, ban);

  // cheer squad: four cheerleaders with pom-poms pumping, ponytails, flared skirts
  {
    const C = [], an = {};
    [[-.75, .7, 0xf27aa8, 0xffcf4d], [.75, .7, 0x8fb4ff, 0xf27aa8], [-.75, -.7, 0xffcf4d, 0x8fb4ff], [.75, -.7, 0x7fd1ae, 0xf27aa8]].forEach(([x, z, c, pom], i) => {
      const sk = SKINS[i % 4];
      C.push(at([person({ shirt: c, skirt: WHITE, skin: sk, legs: 0, arms: 0, hair: HAIRS[(i + 1) % 5], tail: pom }), bx(WHITE, .02, .22, .02, 0, 1.0, .19)], x, 0, z));
      legs(an, 'q' + i, x, z, sk, i % 2 ? PI : 0, WHITE);
      for (const e of [-1, 1]) an['p' + i + e] = { p: [x + e * .25, 1.3, z], pump: e, ph: i * .7 + (e > 0 ? PI : 0),
        geo: [rod(c, .05, [0, 0, 0], [0, -.46, 0], 6), bl(sk, .05, 0, -.5, 0), ...[0, 1, 2, 3, 4, 5].map(k => bl(k % 2 ? pom : WHITE, .09, Math.sin(k) * .06, -.6 + Math.cos(k * 1.7) * .05, Math.cos(k) * .06, [1, 1, 1], 1))] };
    });
    unit('cheer', C, an);
  }

  // float 1: a pink castle cake with a spinning crown of flags
  const castle = [...deck(0xf27aa8, 5.4), ...tractor(0xffcf4d, 4.4)];
  castle.push(cy(0xfff3e0, 1.1, 1.1, .7, 0, .99, -.2, 14), cy(0xf9c0d6, .8, .8, .6, 0, 1.69, -.2, 14), cy(0xfff3e0, .5, .5, .5, 0, 2.29, -.2, 14));
  for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI; castle.push(bl(k % 2 ? 0xf27aa8 : 0xffcf4d, .1, Math.sin(a) * 1.1, 1.65, -.2 + Math.cos(a) * 1.1, [1, 1.3, 1], 0)); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; castle.push(bl(0xffffff, .08, Math.sin(a) * .8, 2.27, -.2 + Math.cos(a) * .8, [1, 1.4, 1], 0)); }
  for (const [x, z] of [[-1.05, 2.1], [1.05, 2.1], [-1.05, -2.3], [1.05, -2.3]]) castle.push(cy(0xfff3e0, .26, .28, 1.5, x, .99, z, 8), cn(0x8fb4ff, .36, .8, x, 2.49, z, 8), bl(0xffcf4d, .07, x, 3.32, z, [1, 1, 1], 0), bx(0x3d5566, .14, .3, .05, x, 1.6, z + .27));
  unit('castle', castle, {
    crown: { p: [0, 2.79, -.2], geo: [cy(GOLD, .35, .42, .22, 0, 0, 0, 10), ...[0, 1, 2, 3, 4, 5].flatMap(k => { const a = k / 6 * 2 * PI, x = Math.sin(a) * .36, z = Math.cos(a) * .36; return [rod(WHITE, .02, [x, .2, z], [x, 1.1, z], 3), bx(BRIGHT[k], .04, .26, .4, x, .8, z)]; }), bl(0xffcf4d, .16, 0, .35, 0)] },
  }, 0, [...lights(5.4), ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = k / 8 * 2 * PI; return bl(BULB[k % 3], .06, Math.sin(a) * 1.12, 1.35, -.2 + Math.cos(a) * 1.12, [1, 1, 1], 1); }),
    ...[[-1.05, 2.1], [1.05, 2.1], [-1.05, -2.3], [1.05, -2.3]].map(([x, z]) => bx(0xffe08a, .02, .32, .16, x + Math.sign(x) * .27, 1.55, z))]);

  // two mascots, a pink bunny and a yellow bear, waving
  const mascot = (c, bunny, x) => at([
    cy(c, .14, .13, .5, -.17, 0, 0, 8), cy(c, .14, .13, .5, .17, 0, 0, 8), bl(c, .46, 0, .95, 0, [1, 1.12, .92], 1), bl(WHITE, .3, 0, .9, .26, [1, 1.1, .45], 1),
    rod(c, .11, [-.42, 1.25, 0], [-.55, .8, .1]), bl(WHITE, .12, -.56, .74, .1),
    bl(c, .56, 0, 1.9, 0, [1, .95, 1], 2),
    ...(bunny ? [bl(c, .13, -.22, 2.6, -.05, [1, 2.5, .6], 1), bl(c, .13, .22, 2.6, -.05, [1, 2.5, .6], 1), bl(0xffb3d1, .07, -.22, 2.6, .02, [1, 2.4, .4], 0), bl(0xffb3d1, .07, .22, 2.6, .02, [1, 2.4, .4], 0)]
      : [bl(c, .18, -.42, 2.35, 0, [1, 1, .6], 1), bl(c, .18, .42, 2.35, 0, [1, 1, .6], 1), bl(0xf0c896, .24, 0, 1.75, .45, [1.2, .8, .6], 1)]),
    bl(WHITE, .13, -.19, 2.0, .44, [1, 1.25, .5], 1), bl(WHITE, .13, .19, 2.0, .44, [1, 1.25, .5], 1), bl(INK, .065, -.19, 1.99, .52, [1, 1.2, .5], 0), bl(INK, .065, .19, 1.99, .52, [1, 1.2, .5], 0),
    bl(0xd9473f, .12, 0, 1.68, .5, [1.4, .6, .5], 0), bl(0xf27aa8, .08, -.36, 1.78, .42, [1.2, .7, .4], 0), bl(0xf27aa8, .08, .36, 1.78, .42, [1.2, .7, .4], 0),
  ], x, 0, 0);
  unit('mascots', [...mascot(0xffd2e1, 1, -.85), ...mascot(0xffcf4d, 0, .85)], {
    waveA: { p: [-.85 + .42, 1.25, 0], geo: [rod(0xffd2e1, .11, [0, 0, 0], [.1, .5, .05]), bl(WHITE, .12, .11, .56, .05)] },
    waveB: { p: [.85 + .42, 1.25, 0], geo: [rod(0xffcf4d, .11, [0, 0, 0], [.1, .5, .05]), bl(WHITE, .12, .11, .56, .05)] },
  }, PI / 2);

  // balloon sellers: two clowns with big bunches of balloons
  const bunch = () => { const g = []; for (let k = 0; k < 9; k++) { const a = k * 2.4, r = .18 + (k % 3) * .14, x = Math.sin(a) * r, z = Math.cos(a) * r * .7, y = 1.2 + (k % 4) * .22; g.push(rod(0xd9d0c4, .008, [0, 0, 0], [x, y - .2, z], 3), bl(BRIGHT[k % 7], .2, x, y, z, [1, 1.2, 1], 1)); } return g; };
  unit('balloons', [at([person({ shirt: 0xffcf4d, pants: 0x7fd1ae, skin: SKINS[2], cap: 0xe5533d }), bl(0xe5533d, .05, 0, 1.5, .14, [1, 1, 1], 0)], -.7, 0, 0), at([person({ shirt: 0x8fb4ff, pants: 0xf27aa8, skin: SKINS[3], cap: 0x7fd1ae }), bl(0xe5533d, .05, 0, 1.5, .14, [1, 1, 1], 0)], .7, 0, 0)].flat(), {
    bunchA: { p: [-.42, .86, .06], geo: bunch() }, bunchB: { p: [.98, .86, .06], geo: bunch() },
  }, PI / 2);

  // float 2: a giant teddy bear waving, with hearts
  const FUR = 0xc98a4b, LIGHT = 0xf0c896, heart = (x, y, z, s = 1) => [bl(0xe5533d, .2 * s, x - .12 * s, y, z, [1, 1, .6], 1), bl(0xe5533d, .2 * s, x + .12 * s, y, z, [1, 1, .6], 1), cn(0xe5533d, .3 * s, .4 * s, x, y - .45 * s, z, 8, [PI, 0, 0])];
  const bear = [
    bl(FUR, 1.0, 0, 2.0, -.6, [1, 1.1, .9], 2), bl(LIGHT, .65, 0, 1.95, .15, [1, 1.1, .5], 1), bl(FUR, .8, 0, 3.4, -.5, [1, 1, 1], 2),
    bl(FUR, .28, -.62, 4.05, -.55, [1, 1, .6], 1), bl(FUR, .28, .62, 4.05, -.55, [1, 1, .6], 1), bl(LIGHT, .15, -.62, 4.05, -.42, [1, 1, .4], 0), bl(LIGHT, .15, .62, 4.05, -.42, [1, 1, .4], 0),
    bl(LIGHT, .32, 0, 3.22, .15, [1.1, .8, .7], 1), bl(INK, .12, 0, 3.34, .42, [1.2, .9, .8], 0), bl(INK, .09, -.28, 3.6, .2, [1, 1.2, .6], 0), bl(INK, .09, .28, 3.6, .2, [1, 1.2, .6], 0),
    bl(FUR, .4, -.55, 1.35, .6, [1, .9, 1.4], 1), bl(FUR, .4, .55, 1.35, .6, [1, .9, 1.4], 1), bl(LIGHT, .24, -.55, 1.35, 1.12, [1, 1, .3], 0), bl(LIGHT, .24, .55, 1.35, 1.12, [1, 1, .3], 0),
    bl(FUR, .32, -.98, 2.2, -.2, [1, 1.7, 1], 1),
    bl(0xf27aa8, .18, 0, 2.72, .05, [1, .8, .7], 0), bl(0xf27aa8, .22, -.28, 2.72, .02, [1.3, .8, .5], 0), bl(0xf27aa8, .22, .28, 2.72, .02, [1.3, .8, .5], 0),
  ].map(g => g.translate(0, 0, .5).rotateY(PI / 2).translate(0, 0, -.2));   // the bear faces the truck's side of the street
  const teddy = [...deck(0x7fd1ae, 5.4, 0xfff3e0), ...tractor(0xf27aa8, 4.4), ...bear,
    ...heart(-1.05, 1.55, 2.2), ...heart(1.05, 1.55, 2.2), ...heart(-1.05, 1.55, -2.3, .8), ...heart(1.05, 1.55, -2.3, .8)];
  unit('teddy', teddy, { arm: { p: [.9, 2.65, 0], turn: PI / 2, at: [0, 0, -.2], geo: [bl(FUR, .3, .2, .6, 0, [1, 1.9, 1], 2), bl(LIGHT, .18, .28, 1.12, .12, [1, 1, .5], 1)] } }, 0, lights(5.4));

  // float 3: rainbow and clouds with a big spinning star, two dancers
  const rb = [...deck(0xc9a0ff, 5.2), ...tractor(0x7fd1ae, 4.3)];
  [0xe5533d, 0xff9a6b, 0xffcf4d, 0x7fd1ae, 0x8fb4ff].forEach((c, k) => { const r = 2.0 - k * .26;
    for (let j = 0; j < 10; j++) { const a0 = j / 10 * PI, a1 = (j + 1) / 10 * PI; rb.push(rod(c, .14, [-.5, .99 + Math.sin(a0) * r, Math.cos(a0) * r], [-.5, .99 + Math.sin(a1) * r, Math.cos(a1) * r], 6)); } });
  for (const e of [-1, 1]) for (let k = 0; k < 5; k++) rb.push(bl(WHITE, .34 - (k % 2) * .08, -.5 + (k - 2) * .25, 1.1 + (k > 2 ? .3 : 0), e * (1.5 + (k % 3) * .3 - .3), [1, .85, 1], 1));
  rb.push(cy(WHITE, .06, .06, 3, .7, .99, 0, 6));
  for (const e of [-1, 1]) rb.push(at([person({ shirt: e < 0 ? 0xf27aa8 : 0x8fb4ff, pants: WHITE, skin: SKINS[e < 0 ? 0 : 2], h: .95, arms: 0 }),
    rod(e < 0 ? 0xf27aa8 : 0x8fb4ff, .05, [-.22, 1.25, 0], [-.45, 1.65, .05]), rod(e < 0 ? 0xf27aa8 : 0x8fb4ff, .05, [.22, 1.25, 0], [.45, 1.65, .05]),
    bl(0xffcf4d, .13, -.47, 1.7, .05, [1, 1, 1], 0), bl(0xffcf4d, .13, .47, 1.7, .05, [1, 1, 1], 0)], .75, .99, e * 1.5, PI / 2));
  const star = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI, r = k % 2 ? .32 : .75; k ? star.lineTo(Math.sin(a) * r, Math.cos(a) * r) : star.moveTo(Math.sin(a) * r, Math.cos(a) * r); }
  const starGeo = paint(new THREE.ExtrudeGeometry(star, { depth: .18, bevelEnabled: false }).translate(0, 0, -.09), 0xffcf4d);
  unit('rainbow', rb, { star: { p: [.7, 4.65, 0], geo: [starGeo] } }, 0, [...lights(5.2), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(j => { const a = j / 10 * PI, r = 2.2; return bl(BULB[j % 3], .07, -.5, .99 + Math.sin(a) * r, Math.cos(a) * r, [1, 1, 1], 1); })]);
  return units;
}

/** Put a unit o metres along the street and animate its moving parts. */
function placeUnit(u, p, o, t) {
  const d = u.userData, ph = t * PI * STEP_HZ;   // one leg swing per step
  u.position.copy(p.origin).addScaledVector(p.dir, o);
  const walker = ['banner', 'major', 'band', 'cheer', 'mascots', 'balloons'].includes(d.key);
  for (const [g, p0] of d.swing) g.rotation.x = Math.sin(ph + p0) * (d.key === 'major' ? .75 : .45);   // the drum major high-steps
  for (const [g, side, p0] of d.pump) g.rotation.z = side * (1.6 + Math.sin(t * 7 + p0) * 1.2);
  u.position.y = p.bedY(o) + (walker ? Math.abs(Math.sin(ph)) * .05 : Math.sin(t * 3) * .02);
  u.rotation.set(0, p.yaw + (d.key === 'mascots' ? Math.sin(ph / 2) * .12 : 0), walker ? Math.sin(ph) * .03 : 0);
  const a = d.anim;
  if (a.baton) a.baton.rotation.z = t * 9;
  if (a.crown) a.crown.rotation.y = t * 1.6;
  if (a.waveA) { a.waveA.rotation.z = -.5 + Math.sin(t * 7) * .45; a.waveB.rotation.z = -.5 + Math.sin(t * 7 + 1.4) * .45; }
  if (a.bunchA) { a.bunchA.rotation.z = Math.sin(t * 2.2) * .12; a.bunchA.rotation.x = Math.sin(t * 1.7) * .1; a.bunchB.rotation.z = Math.sin(t * 2 + 1) * .12; a.bunchB.rotation.x = Math.sin(t * 1.5 + 2) * .1; }
  if (a.arm) a.arm.rotation.z = -.5 + Math.sin(t * 4) * .4;
  if (a.star) a.star.rotation.y = t * 2.2;
}

// ---------------------------------------------------------------- confetti
const NCONF = 420;
function buildConfetti(group) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(NCONF * 3).fill(-1e4), col = new Float32Array(NCONF * 3), c = new THREE.Color();
  for (let i = 0; i < NCONF; i++) { c.setHex(BRIGHT[i % 7]); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: .14, vertexColors: true, sizeAttenuation: true }));
  pts.frustumCulled = false; pts.userData.dynamic = true; pts.userData.noOcclude = true; group.add(pts);
  return { pts, pos, vel: new Float32Array(NCONF * 3), floor: new Float32Array(NCONF).fill(-1e4), next: 0, live: false };
}
function emitConfetti({ pos, aim }, ground) {
  const F = S.confetti;
  for (let n = 0; n < 50; n++) {
    const i = F.next; F.next = (F.next + 1) % NCONF;
    F.pos.set([pos.x, pos.y, pos.z], i * 3);
    const sp = 2.5 + Math.random() * 3, side = (Math.random() - .5) * 3;
    F.vel.set([aim.x * sp + aim.z * side, 5 + Math.random() * 3.5, aim.z * sp - aim.x * side], i * 3);
    F.floor[i] = ground + .03 + Math.random() * .02;
  }
  F.live = true;
}
function updateConfetti(F, dt, keep) {
  if (!keep) { if (F.live) { F.pos.fill(-1e4); F.live = false; F.pts.geometry.attributes.position.needsUpdate = true; } return; }
  if (!F.live || !dt) return;
  const t = DS.t;
  for (let i = 0; i < NCONF; i++) {
    const k = i * 3; if (F.pos[k + 1] <= F.floor[i]) continue;
    const v = F.vel, drag = Math.exp(-dt * 1.8);
    v[k] *= drag; v[k + 2] *= drag; v[k + 1] = Math.max(v[k + 1] - 9 * dt, -1.1);   // paper flutters down slowly
    F.pos[k] += (v[k] + Math.sin(t * 6 + i) * .4) * dt; F.pos[k + 1] += v[k + 1] * dt; F.pos[k + 2] += (v[k + 2] + Math.cos(t * 5 + i) * .4) * dt;
    if (F.pos[k + 1] < F.floor[i]) F.pos[k + 1] = F.floor[i];   // lies on the road
  }
  F.pts.geometry.attributes.position.needsUpdate = true;
}

// ---------------------------------------------------------------- the march
// a bouncy tune in C major, one note per beat (0 = rest), with a bass on every other beat
const TUNE = [523, 659, 784, 659, 523, 659, 784, 1047, 988, 784, 880, 988, 1047, 0, 784, 0,
  698, 880, 1047, 880, 659, 784, 1047, 784, 587, 698, 784, 988, 1047, 0, 0, 0];
const BASS = [131, 196, 131, 196, 175, 262, 196, 247];
function playBeat(b, k) {
  if (k <= .02) return;
  const n = TUNE[b % TUNE.length];
  if (n) Snd.tone(n, .16, 'square', .022 * k);
  if (b % 2 === 0) { Snd.tone(BASS[(b >> 2) % BASS.length], .18, 'triangle', .05 * k); Snd.hit(.07 * k, 180, .08); }
  else Snd.hit(.035 * k, 3000, .04, 'highpass');
}
