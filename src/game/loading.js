// Loading phase: item list, ghost preview placement and pick-back, and holding /
// using equipment (straps, dividers, pallets: src/equipment/).
import * as THREE from 'three';
import { ctx } from '../core/ctx.js';
import { V3, Q, clamp } from '../core/util.js';
import { emit } from '../core/events.js';
import { icon } from '../ui/icons.js';
import { ITEMS } from '../data/items.js';
import { Snd } from '../systems/audio.js';
import { camera } from '../render/stage.js';
import { buildItemVisual } from '../render/itemVisual.js';
import { disposeObj } from '../render/textures.js';
import { createBody, removeLocal, aabbHalf, syncMesh } from '../physics/worlds.js';
import { tool, selectTool, rotateTool, updateTool, useTool, removeEquipAt, detachItem, clearEquip, equipBlocks, supportMeshes, underTop } from '../equipment/index.js';

let nextId = 1;
export function makeItems(contract) {
  const out = [];
  for (const [type, count, req] of contract.items) for (let i = 0; i < count; i++)
    out.push({ id: nextId++, type, def: ITEMS[type], required: i < req, state: 'inv', damage: 0, pend: 0, pendT: 0, broken: false });
  return out;
}
export function clearItems() {
  clearEquip();
  for (const it of ctx.items) if (it.mesh) { it.mesh.parent?.remove(it.mesh); disposeObj(it.mesh); }
  ctx.items = [];
}
export const loadedMass = () => ctx.items.reduce((a, it) => a + (it.state === 'loaded' ? it.def.mass : 0), 0);

/** Ghost (placement preview) state, readable by the UI. */
export const ghost = { obj: null, type: null, q: new Q(), ok: false, shown: false, why: '' };
const ghostMat = new THREE.MeshStandardMaterial({ color: 0x3ccf7a, transparent: true, opacity: .45, depthWrite: false, emissive: 0x115522 });

/**
 * Default orientation when an item is picked: natural upright pose, turned 90°
 * if it is wider than the bed so it lies lengthwise. Players can rotate further.
 */
function autoOrientation(def) {
  const T = ctx.truck.spec, q = new Q(), fit = T.w - .02;
  if (def.size.x > fit && def.size.z <= fit) q.setFromAxisAngle(new V3(0, 1, 0), Math.PI / 2);
  return q;
}

export function selectType(type) {
  if (type) selectTool(null);
  if (ghost.obj) { ghost.obj.parent?.remove(ghost.obj); ghost.obj.traverse(o => o.geometry?.dispose()); ghost.obj = null; }
  ghost.type = type || null;
  if (ghost.type) ghost.q.copy(autoOrientation(ITEMS[ghost.type]));
  if (ghost.type) { ghost.obj = buildItemVisual(ITEMS[type], ghostMat); ghost.obj.visible = false; ctx.truck.cargoRoot.add(ghost.obj); }
  emit('load:changed');
}

/** Hold a piece of equipment (or null). Drops any held cargo item. */
export function selectEquip(id) {
  selectType(null); selectTool(id); emit('load:changed');
}

export const pointer = { ndc: new THREE.Vector2(), onCanvas: false };
const ray = new THREE.Raycaster(), ray2 = new THREE.Raycaster();
const RAY_TOP = 40;   // support rays start this high above the bed floor (above any stack)

function supportList() {
  const l = [ctx.truck.bedFloor];
  for (const it of ctx.items) if (it.state === 'loaded' && it.mesh) l.push(it.mesh);
  l.push(...supportMeshes());       // shelf decks
  return l;
}

/** Recompute ghost position from the pointer ray and validate it. */
export function updateGhost() {
  if (ctx.state !== 'load') return;
  if (tool.id) { ray.setFromCamera(pointer.ndc, camera); updateTool(ray, pointer.onCanvas); return; }
  if (!ghost.obj) return;
  const { cargoRoot, spec: T } = ctx.truck;
  ghost.shown = false; ghost.obj.visible = false;
  if (!pointer.onCanvas) return;
  cargoRoot.updateMatrixWorld(true);
  ray.setFromCamera(pointer.ndc, camera);
  const hits = ray.intersectObjects(supportList(), true);
  let pt = hits.length ? hits[0].point.clone() : null;
  if (!pt) {
    const n = new V3(0, 1, 0).applyQuaternion(cargoRoot.getWorldQuaternion(new Q()));
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, cargoRoot.getWorldPosition(new V3()));
    pt = ray.ray.intersectPlane(pl, new V3());
  }
  if (!pt) return;
  const lp = cargoRoot.worldToLocal(pt);
  const rayTop = underTop(lp) ?? RAY_TOP;   // pointer on the floor under a shelf deck: place below the deck
  const def = ITEMS[ghost.type], h = aabbHalf(ghost.q, def.size);
  const snap = v => Math.round(v / .05) * .05;
  const hw = T.w / 2, hl = T.l / 2;
  const x = h.x >= hw ? 0 : clamp(snap(lp.x), -hw + h.x + .005, hw - h.x - .005);
  const z = h.z >= hl ? 0 : clamp(snap(lp.z), -hl + h.z + .005, hl - h.z - .005);
  // support height: highest surface under a 4×4 grid of the footprint
  const cq = cargoRoot.getWorldQuaternion(new Q()), down = new V3(0, -1, 0).applyQuaternion(cq);
  let top = 0; const n = 4; const list = supportList();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const sx = x - h.x + .02 + (2 * h.x - .04) * i / (n - 1), sz = z - h.z + .02 + (2 * h.z - .04) * j / (n - 1);
    const o = cargoRoot.localToWorld(new V3(sx, rayTop, sz)); ray2.set(o, down);
    const hh = ray2.intersectObjects(list, true);
    if (hh.length) { const yl = cargoRoot.worldToLocal(hh[0].point.clone()).y; if (yl > top) top = yl; }
  }
  const y = top + h.y + .012;
  ghost.obj.position.set(x, y, z); ghost.obj.quaternion.copy(ghost.q); ghost.obj.visible = true; ghost.shown = true;
  ghost.ok = true; ghost.why = '';
  if (h.x > hw + .001 || h.z > hl + .001) { ghost.ok = false; ghost.why = '적재함보다 커서 실을 수 없어요'; }
  else if (loadedMass() + def.mass > T.payload) { ghost.ok = false; ghost.why = '최대 적재량 초과'; }
  else { const why = equipBlocks({ c: new V3(x, y, z), h }); if (why) { ghost.ok = false; ghost.why = why; } }
  ghostMat.color.set(ghost.ok ? 0x3ccf7a : 0xff4d4d); ghostMat.emissive.set(ghost.ok ? 0x115522 : 0x551111);
}

export function placeGhost() {
  if (tool.id) { useTool(); return; }
  if (!ghost.obj || !ghost.shown) return;
  if (!ghost.ok) { emit('toast', { msg: icon('ban') + ' ' + ghost.why, cls: 'bad' }); return; }
  const it = ctx.items.find(i => i.type === ghost.type && i.state === 'inv'); if (!it) return;
  it.state = 'loaded';
  it.body = createBody(ctx.physics.lw, it, ghost.obj.position, ghost.q, true);
  it.mesh = buildItemVisual(it.def); it.mesh.userData.item = it; ctx.truck.cargoRoot.add(it.mesh); syncMesh(it);
  Snd.play(it.def.snd.place, .9);
  if (!ctx.items.some(i => i.type === ghost.type && i.state === 'inv')) {
    const nx = ctx.items.find(i => i.state === 'inv'); selectType(nx ? nx.type : null);
  } else emit('load:changed');
}

export function pickBack() {
  ray.setFromCamera(pointer.ndc, camera);
  const list = ctx.items.filter(i => i.state === 'loaded').map(i => i.mesh);
  const hits = ray.intersectObjects(list, true);
  if (removeEquipAt(ray, hits.length ? hits[0].distance + .02 : Infinity)) return;   // whichever is nearer: equipment or cargo
  if (!hits.length) return;
  let o = hits[0].object; while (o && !o.userData.item) o = o.parent; if (!o) return;
  const it = o.userData.item; detachItem(it); removeLocal(it); it.state = 'inv'; it.damage = 0;
  Snd.play('impactGeneric_light', .8);
  if (!ghost.type) selectType(it.type); else emit('load:changed');
}

export function unloadAll() {
  clearEquip();
  for (const it of ctx.items) if (it.state === 'loaded') { removeLocal(it); it.state = 'inv'; }
  if (!ghost.type) selectType(ctx.items[0].type); else emit('load:changed');
}

/**
 * Rotation API, bound to Q/E/R/F in input.js (there is no on-screen rotation panel).
 *   'yl' / 'yr' : yaw ±90°   'tx' : tip forward (X axis)   'tz' : tip sideways (Z axis)
 */
export const ROTATIONS = ['yl', 'yr', 'tx', 'tz'];
export function rotateGhost(k) {
  if (tool.id) { if (k === 'yl' || k === 'yr') rotateTool(); updateGhost(); return; }
  if (!ghost.obj) return;
  const ax = k === 'yl' || k === 'yr' ? new V3(0, 1, 0) : k === 'tx' ? new V3(1, 0, 0) : new V3(0, 0, 1);
  const ang = k === 'yr' ? -Math.PI / 2 : Math.PI / 2;
  ghost.q.premultiply(new Q().setFromAxisAngle(ax, ang)).normalize();
  updateGhost();
}
/** Set the ghost orientation directly (e.g. from a saved layout). */
export function setGhostRotation(q) { ghost.q.copy(q).normalize(); updateGhost(); }
