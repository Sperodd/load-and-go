// Helpers shared by the equipment tools (kept apart from index.js so the tool
// files do not import the registry that imports them).
import * as THREE from 'three';
import { ctx } from '../core/ctx.js';
import { V3, Q } from '../core/util.js';
import { aabbHalf } from '../physics/worlds.js';

/** Axis-aligned box of a loaded item in the bed frame: { c, h } (centre, half extents). */
export function itemBox(it) {
  const t = it.body.translation(), r = it.body.rotation();
  return { c: new V3(t.x, t.y, t.z), h: aabbHalf(new Q(r.x, r.y, r.z, r.w), it.def.size) };
}
export const overlap = (a, b, eps = .005) =>
  Math.abs(a.c.x - b.c.x) < a.h.x + b.h.x - eps && Math.abs(a.c.y - b.c.y) < a.h.y + b.h.y - eps && Math.abs(a.c.z - b.c.z) < a.h.z + b.h.z - eps;
export const overlapXZ = (a, b, eps = .005) => Math.abs(a.c.x - b.c.x) < a.h.x + b.h.x - eps && Math.abs(a.c.z - b.c.z) < a.h.z + b.h.z - eps;

/** Loaded items other than `except`, with their boxes. */
export const otherItems = (except = null) => ctx.items.filter(i => i.state === 'loaded' && i !== except && i.body).map(it => ({ it, box: itemBox(it) }));

export const snap = (v, step) => Math.round(v / step) * step;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Translucent preview material, green when the plan is valid, red when not. */
export function previewMat() {
  return new THREE.MeshStandardMaterial({ color: 0x3ccf7a, emissive: 0x115522, transparent: true, opacity: .5, depthWrite: false });
}
export function setPreviewOk(obj, ok) {
  obj.traverse(o => { if (o.material?.emissive) { o.material.color.set(ok ? 0x3ccf7a : 0xff4d4d); o.material.emissive.set(ok ? 0x115522 : 0x551111); } });
}

/** Stretch a unit box mesh (1×1×1) between two points p → q (bed frame), with width w and thickness th. */
const _z = new V3(0, 0, 1), _d = new V3();
export function stretchBox(mesh, p, q, w, th) {
  _d.subVectors(q, p); const len = _d.length(); if (len < 1e-5) { mesh.visible = false; return; }
  mesh.visible = true; mesh.position.addVectors(p, q).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(_z, _d.multiplyScalar(1 / len)); mesh.scale.set(w, th, len);
}
