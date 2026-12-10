// Two Rapier worlds:
//  • local world  — the truck bed is static, the truck's motion is fed in as a
//                   fictitious gravity vector (see game/drive.js).
//  • fallen world — items that fell off tumble onto the road trimesh.
import * as THREE from 'three';
import RAPIER from './rapier.js';
import { ctx, DS } from '../core/ctx.js';
import { V3, Q, G, STEP } from '../core/util.js';
import { emit } from '../core/events.js';
import { MAT } from '../data/progression.js';
import { save } from '../systems/save.js';
import { scene } from '../render/stage.js';
import { disposeObj } from '../render/textures.js';
import { tanAt } from '../world/roadFrame.js';
import { bedFriction, localWorld } from '../mechanics/index.js';

const P = ctx.physics;

export function createLocalWorld() {
  if (P.lw) P.lw.free(); if (P.eq) P.eq.free();
  const lw = P.lw = new RAPIER.World({ x: 0, y: -G, z: 0 }); lw.timestep = STEP;
  // Rapier reports contact forces divided by the solver iteration count.
  P.solverIt = 1;
  try { lw.integrationParameters.numSolverIterations = 8; P.solverIt = lw.integrationParameters.numSolverIterations || 1; } catch { }
  P.eq = new RAPIER.EventQueue(true); P.colOwner = new Map();
  const T = ctx.truck.spec, hw = T.w / 2, hl = T.l / 2;
  const fr = MAT[save.upg.mat] * bedFriction(ctx.course);
  const fb = P.bed = lw.createRigidBody(RAPIER.RigidBodyDesc.fixed()); P.bedFriction = fr;   // equipment (dividers, pallets) attaches to the bed body
  const add = (hx, hy, hz, x, y, z) => lw.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(fr).setRestitution(.05), fb);
  add(hw + .1, .1, hl + .1, 0, -.1, 0);                                         // floor
  add(.04, T.railH / 2, hl + .08, hw + .04, T.railH / 2, 0);                    // side rails
  add(.04, T.railH / 2, hl + .08, -hw - .04, T.railH / 2, 0);
  add(hw + .08, T.railH / 2, .04, 0, T.railH / 2, -hl - .04);                   // tailgate
  add(hw + .08, .7, .04, 0, .7, hl + .04);                                      // headboard
  add(hw + .05, 1.3, T.cabLen / 2, 0, -.05, hl + .1 + T.cabLen / 2);            // cab
  localWorld(ctx.course, { lw, RAPIER, T, P });                                 // mechanics that put things in the bed world (tunnel ceilings)
}

export function createFallenWorld() {
  if (P.fw) P.fw.free();
  const fw = P.fw = new RAPIER.World({ x: 0, y: -G, z: 0 }); fw.timestep = STEP;
  const fb = fw.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const tm = ctx.course.trimesh;
  fw.createCollider(RAPIER.ColliderDesc.trimesh(tm.v, tm.i).setFriction(.8), fb);
  fw.createCollider(RAPIER.ColliderDesc.cuboid(3000, .5, 3000).setTranslation(0, ctx.course.H0 - .6, 0).setFriction(.8), fb);
}

export function createBody(world, it, pos, quat, local) {
  const d = it.def;
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation({ x: quat.x, y: quat.y, z: quat.z, w: quat.w })
    .setCcdEnabled(true).setLinearDamping(.05).setAngularDamping(.15).setCanSleep(!local));
  it.handles = [];
  for (const p of d.parts) {
    if (p.d) continue; let cd;
    if (p.t === 'box') cd = RAPIER.ColliderDesc.cuboid(p.s[0] / 2, p.s[1] / 2, p.s[2] / 2);
    else if (p.t === 'cyl') {
      cd = RAPIER.ColliderDesc.cylinder(p.h / 2, p.R);
      if (p.axis === 'x') cd.setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
      else if (p.axis === 'z') cd.setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 });
    } else cd = RAPIER.ColliderDesc.ball(p.r);
    cd.setTranslation(p.p[0], p.p[1], p.p[2]).setDensity(d.density * (p.w ?? 1)).setFriction(d.fric ?? .55).setRestitution(d.rest ?? .05);
    if (local) cd.setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(1);
    const c = world.createCollider(cd, body);
    if (local) { P.colOwner.set(c.handle, it); it.handles.push(c.handle); }
  }
  return body;
}

/** Remove an item's body + mesh from the truck. */
export function removeLocal(it) {
  for (const h of it.handles || []) P.colOwner.delete(h);
  if (it.body) P.lw.removeRigidBody(it.body); it.body = null;
  if (it.mesh) { it.mesh.parent?.remove(it.mesh); disposeObj(it.mesh); it.mesh = null; }
}

const _m4 = new THREE.Matrix4();
/** Half extents of an axis-aligned box enclosing `size` rotated by q. */
export function aabbHalf(q, size) {
  _m4.makeRotationFromQuaternion(q); const e = _m4.elements, hx = size.x / 2, hy = size.y / 2, hz = size.z / 2;
  return new V3(Math.abs(e[0]) * hx + Math.abs(e[4]) * hy + Math.abs(e[8]) * hz, Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz, Math.abs(e[2]) * hx + Math.abs(e[6]) * hy + Math.abs(e[10]) * hz);
}

/** Move an item that left the bed into the fallen world (world coordinates). */
export function dropToWorld(it) {
  const { cargoRoot } = ctx.truck;
  const b = it.body, t = b.translation(), r = b.rotation(), lv = b.linvel(), av = b.angvel();
  cargoRoot.updateMatrixWorld(true);
  const cq = cargoRoot.getWorldQuaternion(new Q());
  const wp = new V3(t.x, t.y, t.z).applyMatrix4(cargoRoot.matrixWorld);
  const wq = cq.clone().multiply(new Q(r.x, r.y, r.z, r.w));
  const wv = new V3(lv.x, lv.y, lv.z).applyQuaternion(cq).addScaledVector(tanAt(DS.s), DS.v);
  const wa = new V3(av.x, av.y, av.z).applyQuaternion(cq);
  for (const h of it.handles) P.colOwner.delete(h);
  P.lw.removeRigidBody(b);
  it.body = createBody(P.fw, it, wp, wq, false); it.body.setLinvel(wv, true); it.body.setAngvel(wa, true);
  scene.add(it.mesh); it.state = 'lost';
  emit('item:lost', it);
}

export function syncMesh(it) {
  if (!it.body || !it.mesh) return; const t = it.body.translation(), r = it.body.rotation();
  it.mesh.position.set(t.x, t.y, t.z); it.mesh.quaternion.set(r.x, r.y, r.z, r.w);
}
