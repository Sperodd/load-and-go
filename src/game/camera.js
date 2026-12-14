// Camera behaviour per game state, plus the four driving camera modes.
import * as THREE from 'three';
import { ctx, DS } from '../core/ctx.js';
import { V3 } from '../core/util.js';
import { camera, controls } from '../render/stage.js';
import { frameAt, LANE } from '../world/roadFrame.js';
import { sightBlocked } from '../mechanics/index.js';
import { updateTour } from './tour.js';

export const CAM_NAMES = ['추적 시점', '측면 시점', '적재함 시점', '영화 시점'];   // button label (input.js adds the icon)
const camLook = new V3();
let cin = null, menuAng = 0, menuR = 13;

export function resetCamLook(p) { camLook.copy(p); }
export function cycleCam() { ctx.camMode = (ctx.camMode + 1) % CAM_NAMES.length; cin = null; return CAM_NAMES[ctx.camMode]; }

export function updateCamera(dt) {
  const st = ctx.state, truck = ctx.truck;
  if (st === 'load') { controls.update(); return; }
  if (st === 'tour') { updateTour(dt); return; }
  const P = truck.group.position;
  if (st === 'menu') {
    menuAng += dt * .12;
    // garage 꾸미기 tab: closer, and the look point slides right so the truck sits left of the side panel
    const side = Math.min(.6, ctx.viewInsetR / innerWidth), r = side ? 10 : 13;
    menuR += (r - menuR) * (1 - Math.exp(-dt * 3));
    camera.position.set(P.x + Math.cos(menuAng) * menuR, P.y + (side ? 3.2 : 4.5), P.z + Math.sin(menuAng) * menuR);
    const want = P.clone().add(new V3(0, 1.5, 0));
    if (side) {
      const halfW = menuR * Math.tan(camera.fov * Math.PI / 360) * camera.aspect;
      want.addScaledVector(new V3(-Math.sin(menuAng), 0, Math.cos(menuAng)), -side * halfW);
    }
    camLook.lerp(want, 1 - Math.exp(-dt * 3)); camera.lookAt(camLook); return;
  }
  if (st === 'result') {
    menuAng += dt * .1;
    camera.position.lerp(new V3(P.x + Math.cos(menuAng) * 9, P.y + 6, P.z + Math.sin(menuAng) * 9), 1 - Math.exp(-dt * 2));
    camLook.lerp(P, 1 - Math.exp(-dt * 3)); camera.lookAt(camLook); return;
  }
  const q = DS.quat, T = truck.spec;
  const L = v => v.applyQuaternion(q).add(P);
  const chase = () => [L(new V3(3.2, 4.8, -11.5)), L(new V3(0, 1.5, 1))];
  let want, look;
  const mode = ctx.camMode;
  if (mode === 0) [want, look] = chase();
  else if (mode === 1) { want = L(new V3(9.5, 2.8, T.bedZ)); look = L(new V3(0, 1.4, T.bedZ)); }
  else if (mode === 2) { want = L(new V3(.01, 8.5, T.bedZ - 4.2)); look = L(new V3(0, T.bedY, T.bedZ)); }
  else {
    // cinematic: fixed roadside shots that leapfrog ahead of the truck, placed
    // only where nothing (trees, buildings, signs, terrain) blocks the view
    cin = updateCinematic(cin, dt, P);
    if (cin.pos) {
      camera.position.copy(cin.pos); camLook.lerp(P.clone().add(new V3(0, 1.4, 0)), 1 - Math.exp(-dt * 8)); camera.lookAt(camLook); return;
    }
    [want, look] = chase();   // no clear roadside spot: fall back to the chase camera for this stretch
  }
  camera.position.lerp(want, 1 - Math.exp(-dt * 4)); camLook.lerp(look, 1 - Math.exp(-dt * 7)); camera.lookAt(camLook);
}

// ---------------------------------------------------------------- cinematic shot selection
// Occluders are approximated by world-space bounding boxes in a coarse spatial grid, so
// testing a sight line costs a few box checks instead of triangle raycasts.
// Boxes are slightly larger than the objects, which only makes the camera more careful. Long thin pieces such as guard rails are ignored:
// they are lower than the line of sight and never hide the truck.
const CELL = 16, LONG = 40;
const _box = new THREE.Box3(), _m = new THREE.Matrix4(), _ray = new THREE.Ray(), _d = new V3(), _hit = new V3();
let occl = { course: null, grid: null };

function buildOccluders(C) {
  const grid = new Map(), add = (item, minX, minZ, maxX, maxZ) => {
    for (let gx = Math.floor(minX / CELL); gx <= Math.floor(maxX / CELL); gx++) for (let gz = Math.floor(minZ / CELL); gz <= Math.floor(maxZ / CELL); gz++) {
      const k = gx + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(item);
    }
  };
  C.props?.updateMatrixWorld(true);
  C.props?.traverse(o => {
    if (!o.isMesh || o.userData.noOcclude) return;
    if (o.userData.occluders) {   // a static batch (render/mergeStatic.js): the boxes of the props it was made of
      for (const b of o.userData.occluders) {
        if (b.isEmpty() || Math.max(b.max.x - b.min.x, b.max.z - b.min.z) > LONG) continue;
        add({ box: b }, b.min.x, b.min.z, b.max.x, b.max.z);
      }
    } else if (o.isInstancedMesh) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, _m); _m.premultiply(o.matrixWorld);
        const bx = { box: o.geometry.boundingBox.clone().applyMatrix4(_m) };
        add(bx, bx.box.min.x, bx.box.min.z, bx.box.max.x, bx.box.max.z);
      }
    } else {
      _box.setFromObject(o);
      if (_box.isEmpty() || Math.max(_box.max.x - _box.min.x, _box.max.z - _box.min.z) > LONG) return;
      const bx = { box: _box.clone() };
      add(bx, _box.min.x, _box.min.z, _box.max.x, _box.max.z);
    }
  });
  return grid;
}

/** True when the segment a→b hits any occluder volume. */
function hitsProp(a, b) {
  const C = ctx.course;
  if (occl.course !== C) occl = { course: C, grid: buildOccluders(C) };
  const len = a.distanceTo(b); _ray.set(a, _d.subVectors(b, a).normalize());
  const seen = new Set();
  const x0 = Math.floor(Math.min(a.x, b.x) / CELL), x1 = Math.floor(Math.max(a.x, b.x) / CELL);
  const z0 = Math.floor(Math.min(a.z, b.z) / CELL), z1 = Math.floor(Math.max(a.z, b.z) / CELL);
  for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
    const cell = occl.grid.get(gx + ',' + gz); if (!cell) continue;
    for (const it of cell) {
      if (seen.has(it)) continue; seen.add(it);
      if (_ray.intersectBox(it.box, _hit) && _hit.distanceTo(a) <= len + .5) return true;   // .5: just past the lens too
    }
  }
  return false;
}
/** Truck reference point (cab/bed centre height) when it is at arc length s. */
function truckPointAt(s, h = 1.3) {
  const f = frameAt(Math.max(0, Math.min(ctx.course.L, s)));
  return f.p.clone().addScaledVector(f.left, -LANE).add(new V3(0, h, 0));
}

/** True when the straight line a→b passes no prop or mechanic structure (tunnels) and stays above the terrain. */
function clearLine(a, b) {
  const C = ctx.course;
  for (let i = 1; i < 10; i++) {
    const t = i / 10, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
    if (C.heightAt(x, z) > y - .25) return false;
  }
  return !hitsProp(a, b) && !sightBlocked(C, a, b);
}

/** A camera spot is good if the truck is visible now, while passing, and just after. */
function shotIsClear(pos, sNow, sShot) {
  const C = ctx.course;
  if (C.heightAt(pos.x, pos.z) > pos.y - 1.2) return false;          // not buried in a hillside
  // the truck (low and high points) must stay visible for the whole time the shot is used
  for (let s = sNow; s <= sShot + 12; s += 4) for (const h of [.8, 2.1]) {
    if (!clearLine(truckPointAt(s, h), pos)) return false;
  }
  // nothing hugging the lens: the truck must also be visible from slightly offset spots
  const tp = truckPointAt(sNow), f = frameAt(sShot);
  for (const [ox, oy] of [[.7, 0], [-.7, 0], [0, .6]]) {
    const p = pos.clone().addScaledVector(f.t.clone().normalize(), ox).add(new V3(0, oy, 0));
    if (!clearLine(tp, p)) return false;
  }
  return true;
}

// Camera spots [sideways from the centre line (m), height (m)]. Roadside spots come first.
// While the truck is under a roof (a tunnel), the walls hide it from every roadside spot,
// so spots at the edge of the oncoming lane (the truck drives on the other side, at -LANE)
// are tried too: low enough to sit under the roof and film the truck inside.
const ROADSIDE = [[9, 2.2], [12, 3.2], [7, 2], [15, 5], [10, 7]];
const LANESIDE = [[3.4, 1.9]];
const _up = new V3();

/** True when a mechanic structure (tunnel roof) is over the truck somewhere between s0 and s1. */
function roofedBetween(s0, s1) {
  for (let s = s0; s <= s1; s += 4) { const p = truckPointAt(s); if (sightBlocked(ctx.course, p, _up.copy(p).setY(p.y + 30))) return true; }
  return false;
}

function pickShot(sNow, prevSide) {
  const C = ctx.course, passes = [[ROADSIDE, [-prevSide, prevSide]]];
  if (roofedBetween(sNow, Math.min(C.L, sNow + 48))) passes.push([LANESIDE, [1]]);
  for (const [spots, sides] of passes) for (const ahead of [40, 32, 48, 26]) {
    const sShot = Math.min(C.L + 8, sNow + ahead), f = frameAt(sShot);
    for (const sd of sides) for (const [dist, h] of spots) {
      const pos = f.p.clone().addScaledVector(f.left, sd * dist);
      pos.y = Math.max(f.p.y, C.heightAt(pos.x, pos.z)) + h;
      if (shotIsClear(pos, sNow, sShot)) return { s: sShot, sd, pos };
    }
  }
  return { s: Math.min(C.L + 8, sNow + 25), sd: -prevSide, pos: null };
}

const newShot = (sNow, prevSide) => ({ ...pickShot(sNow, prevSide), course: ctx.course, s0: sNow, fin: DS.finished, t: 0 });

function updateCinematic(cur, dt, P) {
  const sNow = DS.s;
  // new shot when none yet, a new drive started (other course or restarted), the truck passed it, or on arrival
  const needNew = !cur || cur.course !== ctx.course || sNow < cur.s0 || sNow > cur.s + 12 || (DS.finished && !cur.fin);
  if (needNew) return newShot(sNow, cur?.course === ctx.course ? cur.sd : -1);
  // re-check visibility a few times a second; cut away if something gets in the way
  cur.t += dt;
  if (cur.pos && cur.t > .1) {
    cur.t = 0;
    const blocked = [.8, 2.1].some(h => !clearLine(P.clone().add(new V3(0, h, 0)), cur.pos));
    if (blocked) return newShot(sNow, cur.sd);
  }
  return cur;
}
