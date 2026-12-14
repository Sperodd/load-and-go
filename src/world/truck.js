// Truck model and its pose along the road.
//
// A cab-over light truck generated from the spec in data/progression.js.
// Hierarchy:  group (follows the road, carries the unsprung wheels)
//               └ body (sprung: heave / pitch / roll from the suspension)
//                   ├ cab, chassis, fuel tank, guards, fenders …
//                   └ cargoRoot (local frame of the cargo physics world)
// Clearances are derived from the wheel radius so wheels never touch the
// bodywork: the front wheels sit in real wheel arches cut into the cab, the
// rear wheels under fenders, and wheel travel relative to the body is clamped
// to less than those gaps (see setTruckPose).
// Garage cosmetics (data/cosmetics.js) only recolour shared materials: applyLivery().
import * as THREE from 'three';
import { ctx, DS } from '../core/ctx.js';
import { V3 } from '../core/util.js';
import { TRUCKS, RAIL } from '../data/progression.js';
import { save } from '../systems/save.js';
import { scene } from '../render/stage.js';
import { mat, getTex, disposeObj, logoTex } from '../render/textures.js';
import { truckLook } from '../data/cosmetics.js';
import { roadSample, LANE } from './roadFrame.js';
import { laneShift } from '../mechanics/index.js';

export const PAINT = { cab: 0xff8a1f, stripe: 0xffffff, trim: 0x2a2d33, bumper: 0x3b4048, chassis: 0x24272c, rail: 0xdfe3e8, railCap: 0xff8a1f };

const TIRE_W = .27;          // front tyre width
const DUAL_W = .5;           // rear twin-tyre pair width
const ARCH_GAP = .19;        // wheel arch radius − wheel radius (before bevel)
const FENDER_GAP = .13;      // rear fender radius − wheel radius
const BEVEL = .05;           // rounded cab edges
const UP_MAX = .07, DOWN_MAX = .14;   // wheel travel relative to the body (m)

/** Derived dimensions shared by the model, cameras and physics. */
function layout(T) {
  const R = T.wheelR, hw = T.w / 2;
  T.cabRear = T.wb / 2 - Math.max(.6, R + .25);
  T.bedZ = T.cabRear - .1 - T.l / 2;
  T.cabW = T.w + .08;
  T.cabTop = T.bedY + 1.35;
  return {
    R, hw, zF: T.wb / 2, zR: -T.wb / 2,
    xF: T.cabW / 2 - TIRE_W / 2 - .03,          // front tyre outer face just inside the cab side
    xR: hw - DUAL_W / 2,                          // rear twin outer face flush with the bed side
    frontZ: T.cabRear + T.cabLen, rearZ: T.bedZ - T.l / 2,
  };
}

export function buildTruck() {
  const T = { ...TRUCKS[save.upg.truck] };
  T.railH = RAIL[save.upg.rail];
  const D = layout(T), { R, hw, zF, zR, xF, xR, frontZ, rearZ } = D;
  if (ctx.truck) { scene.remove(ctx.truck.group); disposeObj(ctx.truck.group); }
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);

  const M = {
    paint: mat(PAINT.cab, .38, .2), stripe: mat(PAINT.stripe, .4), trim: mat(PAINT.trim, .6), bumper: mat(PAINT.bumper, .5, .4),
    chassis: mat(PAINT.chassis, .8), chrome: mat(0xd8dde2, .18, .9), glass: new THREE.MeshStandardMaterial({ color: 0x1b2838, roughness: .05, metalness: .6, side: THREE.DoubleSide }),
    head: mat(0xfff7dd, .2, 0, 0xfff2c0), amber: mat(0xffa21f, .3, 0, 0xff8a00), red: mat(0xff3030, .35, 0, 0xaa0000), white: mat(0xf4f4f4, .3, 0, 0x777777),
    rail: mat(PAINT.rail, .45, .5), railCap: mat(PAINT.railCap, .4, .2),
    rim: mat(0xc4cad1, .3, .8), hub: mat(0x8d949c, .35, .8),
    trimD: new THREE.MeshStandardMaterial({ color: PAINT.trim, roughness: .6, side: THREE.DoubleSide }),
    logo: new THREE.MeshStandardMaterial({ roughness: .5, transparent: true }),   // map set by applyLivery
  };
  const box = (w, h, d, m, x, y, z, par = body) => {
    const ms = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); ms.position.set(x, y, z);
    ms.castShadow = ms.receiveShadow = true; par.add(ms); return ms;
  };

  buildCab(T, D, body, M, box);
  buildChassis(T, D, body, M, box);

  // ---- bed (cargoRoot = local frame of the cargo physics world)
  const cargoRoot = new THREE.Group(); cargoRoot.position.set(0, T.bedY, T.bedZ); body.add(cargoRoot);
  const woodT = getTex('wood').clone(); woodT.needsUpdate = true; woodT.repeat.set(T.w / 1.2, T.l / 1.2);
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(T.w + .1, .12, T.l + .1), new THREE.MeshStandardMaterial({ map: woodT, roughness: .85 }));
  bedFloor.position.y = -.06; bedFloor.receiveShadow = bedFloor.castShadow = true; cargoRoot.add(bedFloor);
  buildBedSides(T, cargoRoot, M, box);

  // ---- wheels (unsprung: children of group, not body)
  const wheels = [];
  for (const [z, dual] of [[zF, false], [zR, true]]) for (const sd of [1, -1]) {
    const wg = buildWheel(R, dual, sd, M);
    wg.position.set(sd * (dual ? xR : xF), R, z); group.add(wg); wheels.push(wg);
  }

  scene.add(group);
  ctx.truck = { spec: T, group, body, cargoRoot, bedFloor, wheels, mats: M, logoKey: null };
  applyLivery();
  return ctx.truck;
}

const hex = c => '#' + c.toString(16).padStart(6, '0');
// look colour key → materials it paints; slot → materials its metal / rough finish goes to
const LIVERY = { cab: ['paint'], railCap: ['railCap'], stripe: ['stripe'], rim: ['rim'], rail: ['rail'], trim: ['trim', 'trimD'], bumper: ['bumper'] };
const FINISH = { rim: ['rim', 'hub'], stripe: ['stripe'], bed: ['rail'], trim: ['trim', 'trimD'] };
/** Recolour the truck from a look (data/cosmetics.js truckLook(): equipped items, or a garage preview). */
export function applyLivery(look = truckLook()) {
  const t = ctx.truck; if (!t) return;
  const M = t.mats, C = look.colors;
  for (const [k, mats] of Object.entries(LIVERY)) if (C[k] != null) for (const m of mats) M[m].color.setHex(C[k]);
  M.hub.color.setHex(C.rim).multiplyScalar(.78);
  for (const [slot, mats] of Object.entries(FINISH)) {
    const f = look.finish[slot]; if (!f) continue;
    for (const m of mats) { if (f.metal != null) M[m].metalness = f.metal; if (f.rough != null) M[m].roughness = f.rough + (m === 'hub' ? .05 : 0); }
  }
  const key = look.name + '|' + C.logo;
  if (t.logoKey !== key) {
    const old = M.logo.map;
    M.logo.map = logoTex(look.name, hex(C.logo)); M.logo.needsUpdate = true; t.logoKey = key;
    old?.dispose();
  }
}

// ---------------------------------------------------------------- cab
function buildCab(T, D, body, M, box) {
  const { R, zF, frontZ } = D, rear = T.cabRear, top = T.cabTop, W = T.cabW;
  const bot = R * .5, belt = bot + (top - bot) * .47, run = Math.min(.5, T.cabLen * .27), a = R + ARCH_GAP;

  // side profile in (z, y), extruded across the width; the front wheel arch is cut out of it
  const s = new THREE.Shape();
  s.moveTo(rear, bot);
  s.lineTo(zF - a, bot); s.lineTo(zF - a, R); s.absarc(zF, R, a, Math.PI, 0, true); s.lineTo(zF + a, bot);
  s.lineTo(frontZ - .14, bot); s.quadraticCurveTo(frontZ, bot, frontZ, bot + .14);
  s.lineTo(frontZ, belt);
  s.lineTo(frontZ - run, top - .16); s.quadraticCurveTo(frontZ - run - .05, top, frontZ - run - .24, top);
  s.lineTo(rear + .1, top); s.quadraticCurveTo(rear, top, rear, top - .1);
  s.lineTo(rear, bot);
  const depth = W - 2 * BEVEL;
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 3, curveSegments: 18 });
  geo.rotateY(-Math.PI / 2).translate(depth / 2, 0, 0);       // shape x → world z, extrusion → world x
  const cab = new THREE.Mesh(geo, M.paint); cab.castShadow = cab.receiveShadow = true; body.add(cab);

  // dark wheel-house liner inside the arch
  const liner = new THREE.Mesh(new THREE.CylinderGeometry(a - BEVEL - .005, a - BEVEL - .005, W - .04, 20, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 1, side: THREE.DoubleSide }));
  liner.position.set(0, R, zF); body.add(liner);

  const fz = frontZ + BEVEL, sideX = W / 2;
  // windscreen (follows the slanted front)
  const p1 = new V3(0, belt + .07, frontZ), p2 = new V3(0, top - .2, frontZ - run * (top - .2 - belt) / (top - .16 - belt));
  const len = p1.distanceTo(p2), dz = p2.z - p1.z, dy = p2.y - p1.y, n = new V3(0, -dz, dy).normalize();
  const ws = box(W - .34, len - .04, .02, M.glass, 0, 0, 0);
  ws.position.copy(p1).add(p2).multiplyScalar(.5).addScaledVector(n, BEVEL + .006); ws.rotation.x = Math.atan2(dz, dy);
  const wsTrim = box(W - .26, len + .06, .015, M.trim, 0, 0, 0);
  wsTrim.position.copy(ws.position).addScaledVector(n, -.006); wsTrim.rotation.x = ws.rotation.x;

  // side windows + trim, both sides
  const slantZ = y => frontZ - (y - belt) / (top - .16 - belt) * run;
  const yB = belt + .1, yT = top - .2;
  const winShape = (g) => { const w = new THREE.Shape(); w.moveTo(rear + .2 - g, yB - g); w.lineTo(slantZ(yB) - .14 + g, yB - g); w.lineTo(slantZ(yT) - .14 + g, yT + g); w.lineTo(rear + .2 - g, yT + g); return new THREE.ShapeGeometry(w).rotateY(-Math.PI / 2); };
  const winG = winShape(0), trimG = winShape(.05);
  for (const sd of [1, -1]) {
    const g = new THREE.Mesh(winG, M.glass); g.position.x = sd * (sideX + .008); body.add(g);
    const t = new THREE.Mesh(trimG, M.trimD); t.position.x = sd * (sideX + .004); body.add(t);
    // belt-line stripe, door handle, mirror
    box(.01, .07, frontZ - rear - .1, M.stripe, sd * (sideX + .005), belt - .06, (frontZ + rear) / 2 - .05);
    box(.02, .04, .16, M.trim, sd * (sideX + .01), belt - .16, rear + .16);
    box(.3, .035, .035, M.trim, sd * (sideX + .15), belt + .3, slantZ(belt + .3) - .1);
    box(.06, .34, .17, M.trim, sd * (sideX + .3), belt + .36, slantZ(belt + .3) - .1);
    box(.012, .3, .13, M.glass, sd * (sideX + .3) - sd * .035, belt + .36, slantZ(belt + .3) - .1);
    // door logo between the arch and the belt line
    const lh = Math.min(.34, belt - .1 - (R + R + ARCH_GAP)), lw = lh * 2;
    if (lh > .12) {
      const logo = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), M.logo);
      logo.position.set(sd * (sideX + .008), (belt - .1 + 2 * R + ARCH_GAP) / 2, Math.min(zF, rear + .32 + lw / 2)); logo.rotation.y = sd * Math.PI / 2; body.add(logo);
    }
    // headlight with bezel, indicator
    const ly = bot + (belt - bot) * .6;
    box(.4, .24, .03, M.trim, sd * (sideX - .3), ly, fz + .005);
    box(.34, .18, .03, M.head, sd * (sideX - .3), ly, fz + .015);
    box(.1, .18, .03, M.amber, sd * (sideX - .06), ly, fz + .01);
    box(.14, .07, .03, M.amber, sd * (sideX - .2), top - .05, frontZ - run - .1);
  }
  // grille, stripe across the nose, bumper, roof beacon, rear window
  const gy = bot + (belt - bot) * .6;
  box(W - 1.0, (belt - bot) * .34, .03, M.trim, 0, gy, fz + .005);
  for (let k = -1; k <= 1; k++) box(W - 1.06, .025, .02, M.chrome, 0, gy + k * (belt - bot) * .09, fz + .02);
  box(W - .14, .07, .01, M.stripe, 0, belt - .06, fz + .002);
  box(W + .06, .22, .2, M.bumper, 0, bot + .06, fz + .03);
  box(W * .3, .05, .02, M.chrome, 0, bot + .11, fz + .14);
  box(.8, .1, .2, M.amber, 0, top + .06, (rear + frontZ - run) / 2);
  box(.84, .03, .24, M.trim, 0, top + .005, (rear + frontZ - run) / 2);
  box(W * .5, .36, .02, M.glass, 0, top - .45, rear - BEVEL - .005);
}

// ---------------------------------------------------------------- chassis
function buildChassis(T, D, body, M, box) {
  const { R, hw, zF, zR, xR, frontZ, rearZ } = D, rear = T.cabRear;
  const railTop = R + .12, floorBot = T.bedY - .12;
  // ladder frame
  for (const sd of [1, -1]) box(.1, .2, frontZ - .3 - rearZ, M.chassis, sd * .36, R + .02, (frontZ - .3 + rearZ) / 2);
  // sub-frame between the frame rails and the bed floor (narrower than the twin tyres' inner faces)
  const subH = floorBot - railTop;
  if (subH > .02) for (const sd of [1, -1]) box(.12, subH, T.l - .1, M.chassis, sd * .36, railTop + subH / 2, T.bedZ);
  // cross members, skipped over the rear wheels
  for (let z = rearZ + .3; z < rear - .1; z += .55) {
    if (Math.abs(z - zR) < R + FENDER_GAP + .12) continue;
    box(T.w - .1, .07, .08, M.chassis, 0, floorBot - .035, z);
  }
  // rear fenders (half shells over the twins) + mud flaps
  const fr = R + FENDER_GAP, fenderG = new THREE.CylinderGeometry(fr, fr, DUAL_W + .08, 18, 1, true, 0, Math.PI).rotateZ(Math.PI / 2);
  const fenderM = new THREE.MeshStandardMaterial({ color: PAINT.chassis, roughness: .7, side: THREE.DoubleSide });
  for (const sd of [1, -1]) {
    const f = new THREE.Mesh(fenderG, fenderM); f.position.set(sd * xR, R, zR); f.castShadow = true; body.add(f);
    box(DUAL_W + .06, R * 1.1, .025, M.chassis, sd * xR, R * .95, zR - fr - .04);
  }
  // fuel tank and battery box between cab and rear wheels, side under-run guards
  const gz0 = zR + R + FENDER_GAP + .12, gz1 = rear - .06;
  if (gz1 - gz0 > .4) {
    const tankL = Math.min(.9, gz1 - gz0 - .1), tz = (gz0 + gz1) / 2;
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(.21, .21, tankL, 16).rotateX(Math.PI / 2), M.chrome);
    tank.position.set(-(hw - .32), R + .08, tz); tank.castShadow = true; body.add(tank);
    box(.36, .3, tankL * .7, M.chassis, hw - .32, R + .08, tz);
    for (const sd of [1, -1]) for (const y of [R * .75, R * .75 + .2]) box(.04, .07, gz1 - gz0, M.chrome, sd * (hw - .03), y, (gz0 + gz1) / 2);
  }
  // rear under-ride bar and lights
  const ly = floorBot - .16;
  box(T.w - .2, .14, .12, M.bumper, 0, R * .85, rearZ + .04);
  box(T.w + .04, .2, .1, M.chassis, 0, ly, rearZ - .02);
  for (const sd of [1, -1]) {
    box(.26, .13, .04, M.red, sd * (hw - .2), ly, rearZ - .08);
    box(.1, .13, .04, M.amber, sd * (hw - .4), ly, rearZ - .08);
    box(.08, .13, .04, M.white, sd * (hw - .52), ly, rearZ - .08);
  }
}

// ---------------------------------------------------------------- bed sides
/**
 * Bed fence: side panels, tail gate and head board on a shared centre line,
 * joined by corner posts. No two parts may share a visible face plane (that
 * z-fights and flickers as the camera or truck moves), so:
 *  - every panel, cap and trim band ends inside a corner post,
 *  - corner posts are thicker than anything they join, on every side,
 *  - caps sit on top of the panels, and mid posts stop under the caps.
 * Tail gate and head board are mirror images (z = ±(L/2 + RAIL_OFF)).
 */
const RAIL_OFF = .03, PANEL_T = .05, CAP_W = .08, CAP_H = .05, BAND_W = .065, BAND_H = .025;
const POST = .1, POST_UP = .02, MID_POST = .075;   // mid posts stay narrower than the cap

function buildBedSides(T, root, M, box) {
  const hw = T.w / 2, rh = T.railH, L = T.l;
  const xs = hw + RAIL_OFF, zr = -(L / 2 + RAIL_OFF), zf = -zr;   // fence centre lines
  const spanX = 2 * xs, spanZ = 2 * zf;                            // post centre to post centre
  const bands = k => rh * k / 3;

  // one straight fence run between two corner posts, along x (end walls) or z (sides)
  const run = (alongX, c, len, h) => {
    const sz = (t, l) => alongX ? [l, t] : [t, l];
    const at = y => alongX ? [0, y, c] : [c, y, 0];
    const [pw, pd] = sz(PANEL_T, len); box(pw, h, pd, M.rail, ...at(h / 2), root);
    const [cw, cd] = sz(CAP_W, len); box(cw, CAP_H, cd, M.railCap, ...at(rh + CAP_H / 2), root);
    const [bw, bd] = sz(BAND_W, len);
    for (let k = 1; k < 3; k++) if (bands(k) < h) box(bw, BAND_H, bd, M.trim, ...at(bands(k)), root);
  };

  for (const sd of [1, -1]) {
    run(false, sd * xs, spanZ, rh);
    // intermediate posts tucked under the cap
    const n = Math.max(2, Math.round(L / 1.4));
    for (let i = 1; i < n; i++) box(MID_POST, rh - .005, MID_POST, M.trim, sd * xs, (rh - .005) / 2, zr + spanZ * i / n, root);
    // rear corner post (top stands just proud of the cap)
    const ph = rh + CAP_H + POST_UP;
    box(POST, ph, POST, M.trim, sd * xs, ph / 2, zr, root);
  }

  // tail gate
  run(true, zr, spanX, rh);

  // head board with window guard; its tall posts are the front corner posts
  const hb = 1.45, hbPanel = .55, top = hb + .04;
  box(spanX, hbPanel, PANEL_T, M.rail, 0, hbPanel / 2, zf, root);
  for (const sd of [1, -1]) box(POST, top, POST, M.trim, sd * xs, top / 2, zf, root);
  box(spanX, .07, .07, M.trim, 0, hb, zf, root);
  for (let i = 1; i < 7; i++) box(.03, hb - .6, .03, M.trim, -hw + T.w * i / 7, hbPanel + (hb - .6) / 2, zf, root);
}

// ---------------------------------------------------------------- wheels
/** Tyre (lathe with rounded shoulders) and rim, axis along x. */
function wheelGeos(R, w) {
  const h = w / 2, r0 = R * .62;
  const prof = [[r0, -h], [R - .05, -h], [R - .01, -h + .03], [R, -h + .07], [R, h - .07], [R - .01, h - .03], [R - .05, h], [r0, h]].map(([x, y]) => new THREE.Vector2(x, y));
  const tire = new THREE.LatheGeometry(prof, 26).rotateZ(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(r0, r0, w * .86, 22).rotateZ(Math.PI / 2);
  return { tire, rim };
}

function buildWheel(R, dual, sd, M) {
  const wg = new THREE.Group(), tireM = mat(0x1c1c1f, .92), rimM = M.rim, hubM = M.hub;
  const parts = dual ? [[-DUAL_W / 4, DUAL_W / 2 - .03], [DUAL_W / 4, DUAL_W / 2 - .03]] : [[0, TIRE_W]];
  for (const [ox, w] of parts) {
    const g = wheelGeos(R, w);
    const t = new THREE.Mesh(g.tire, tireM); t.position.x = ox; t.castShadow = true; wg.add(t);
    const r = new THREE.Mesh(g.rim, rimM); r.position.x = ox; wg.add(r);
  }
  // outer face: hub cap and lug nuts (make rotation readable)
  const outer = sd * (dual ? DUAL_W / 2 : TIRE_W / 2) * .86;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(R * .24, R * .28, .06, 14).rotateZ(Math.PI / 2), hubM); hub.position.x = outer + sd * .02; wg.add(hub);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, n = new THREE.Mesh(new THREE.BoxGeometry(.04, .045, .045), M.chrome);
    n.position.set(outer + sd * .03, Math.sin(a) * R * .38, Math.cos(a) * R * .38); wg.add(n);
  }
  return wg;
}

// ---------------------------------------------------------------- pose
const _mb = new THREE.Matrix4();
/** Place the truck at arc length s, applying suspension heave / pitch / roll. */
const _qy = new THREE.Quaternion(), _up = new V3(0, 1, 0);
export function setTruckPose(s) {
  const { group, body, wheels, spec } = ctx.truck;
  const { p, t } = roadSample(s); const fwd = t.clone().normalize();
  const left = new V3(0, 1, 0).cross(fwd).normalize(); const up = fwd.clone().cross(left).normalize();
  _mb.makeBasis(left, up, fwd); DS.quat.setFromRotationMatrix(_mb);
  // lane changes (road works): shift sideways and turn along the new path
  const C = ctx.course, y = C ? laneShift(C, s) : 0, dy = C ? laneShift(C, s + .5) - laneShift(C, s - .5) : 0;
  if (dy) DS.quat.multiply(_qy.setFromAxisAngle(_up, Math.atan(dy)));
  p.addScaledVector(left, -LANE + y); DS.pos.copy(p);
  group.position.copy(p); group.quaternion.copy(DS.quat);
  body.position.y = DS.heave; body.rotation.set(-DS.pitch, 0, DS.roll);
  // wheels follow the road input under them; travel relative to the sprung body is
  // limited so tyres stay clear of the arches and fenders
  if (DS.susp) DS.susp.forEach((c, i) => {
    const u = c.u ?? 0;
    wheels[i].position.y = spec.wheelR + Math.min(c.z + UP_MAX, Math.max(c.z - DOWN_MAX, u));
  });
  group.updateMatrixWorld(true);
}
