// Loading equipment registry (🪢 tie-down strap, 🧱 temporary divider, 🛞 shock-absorbing pallet,
// 🗄 two-tier shelf, 🥅 net fence extension).
//
// Equipment is something the PLAYER adds to the truck bed while loading, to
// hold or protect cargo. (Mechanics are what the ROAD does to the cargo:
// src/mechanics/.) Every tool lives in ONE file in this folder; the rest of
// the game only calls the helpers exported below.
//
// A contract hands out equipment with `equipment: { strap: 4, divider: 2, ... }`
// (how many of each the player may use). Every piece used costs its rental
// fee at settlement. Contracts without `equipment` show no equipment at all.
//
// ─── Tool definition ─────────────────────────────────────────────────────
// id, name, art, cost      shown in the loading HUD (art: a picture name from ui/art.js) · rental fee per piece (won)
// help                     one-line usage hint shown while the tool is held
// target                   'floor' = placed on the bed floor · 'item' = attached to a loaded item
// stacks                   floor tools only: a pointer on a shelf deck (support mesh) passes that piece as input.base
// makePreview(api)         translucent THREE object shown while the tool is held
// plan(input, api)         where the piece would go → { ok, why, ...params } or null
//                          floor tools: input = { x, z, rot } (bed-local point) · item tools: input = { item, rot }
// showPreview(obj, plan)   move / recolour the preview for a plan
// create(plan, api)        build it → instance (below)
// box(plan)                optional: space it takes, { c, h } or a list of them, in the bed frame (placement overlap tests)
//
// Instance: { id, item?, meshes, box?, column?, support?, under?, step?(dt, driving), sync?(), destroy(), broken? }
//   item     the cargo item it is attached to (removed together with that item)
//   box      occupied space, { c, h } or a list (other cargo and equipment may not overlap it)
//   support  meshes cargo can be set down on (shelf deck), besides the bed floor and other cargo
//   under    { c, h, top }: floor space under a deck; a pointer there places cargo below `top`
//   column   footprint nothing may be stacked above (pallet)
//   step     per physics step, before the world steps (forces); set `broken` to remove it
//   down     optional: force (N) with which it pulls its item down (not counted as crushing the item)
//   sync     per frame visual update
import * as THREE from 'three';
import RAPIER from '../physics/rapier.js';
import { ctx } from '../core/ctx.js';
import { V3, Q, G } from '../core/util.js';
import { overlap, overlapXZ, itemBox } from './shared.js';
import { emit } from '../core/events.js';
import { CONTRACTS } from '../data/contracts.js';
import { Snd } from '../systems/audio.js';
import { disposeObj } from '../render/textures.js';
import strap from './strap.js';
import divider from './divider.js';
import pallet from './pallet.js';
import shelf from './shelf.js';
import netFence from './netFence.js';
import { icon } from '../ui/icons.js';
import { headroom } from '../mechanics/index.js';

/** Order = order in the loading HUD. */
export const EQUIPMENT = [strap, divider, pallet, shelf, netFence];
export const EQUIP_BY_ID = Object.fromEntries(EQUIPMENT.map(e => [e.id, e]));

/** State of the held tool, readable by the UI. */
export const tool = { id: null, rot: 0, plan: null, preview: null };

const api = () => ({ T: ctx.truck.spec, root: ctx.truck.cargoRoot, P: ctx.physics, lw: ctx.physics.lw, bed: ctx.physics.bed, RAPIER, G, headroom: headroom(ctx.course, ctx.truck.spec) });

export { itemBox };

// ---- stock and cost
const contract = () => CONTRACTS[ctx.curIdx];
/** Equipment the current contract offers: [[tool, stock]], empty for most contracts. */
export const offered = () => EQUIPMENT.filter(e => contract().equipment?.[e.id]).map(e => [e, contract().equipment[e.id]]);
export const usedCount = id => ctx.equip.filter(e => e.id === id).length;
export const stockLeft = id => (contract().equipment?.[id] || 0) - usedCount(id);
/** Rental fee of everything in the truck. */
export const equipCost = () => ctx.equip.reduce((a, e) => a + EQUIP_BY_ID[e.id].cost, 0);

const boxesOf = e => !e.box ? [] : Array.isArray(e.box) ? e.box : [e.box];

/** The box rests on a shelf deck (above it, inside its footprint): what lies below cannot be loaded by it. */
const onDeck = box => ctx.equip.some(e => e.under && overlapXZ(box, e.under) && box.c.y - box.h.y >= e.under.top);

/** Meshes cargo can rest on besides the bed floor and other cargo (game/loading.js support rays). */
export const supportMeshes = () => ctx.equip.flatMap(e => e.support || []);
/**
 * Height the support rays start from at a bed point the pointer is on: under a shelf deck when the
 * point is below it (cargo goes under the deck), else null (from above every stack).
 */
export function underTop(p) {
  let top = null;   // the lowest deck above the point (stacked shelves share a footprint)
  for (const e of ctx.equip) {
    const u = e.under;
    if (u && Math.abs(p.x - u.c.x) < u.h.x && Math.abs(p.z - u.c.z) < u.h.z && p.y < u.top - .01 && (top === null || u.top < top)) top = u.top;
  }
  return top === null ? null : top - .005;
}

/**
 * Why a cargo box (bed frame) may not go here because of equipment, or ''.
 * Used by item placement in game/loading.js.
 */
export function equipBlocks(box) {
  for (const e of ctx.equip) {
    const hit = boxesOf(e).find(b => overlap(box, b));
    if (hit) return hit.k === 'deck' && box.c.y - box.h.y < hit.c.y ? `${EQUIP_BY_ID[e.id].name} 아래에 넣기엔 너무 높아요` : `${EQUIP_BY_ID[e.id].name}와(과) 겹쳐요`;
    if (e.column && overlapXZ(box, e.column) && box.c.y - box.h.y > e.column.top - .05 && !onDeck(box)) return '완충 팔레트 위 짐에는 다른 짐을 쌓을 수 없어요';
  }
  return '';
}
/** Boxes of loaded items, plus equipment boxes, for a tool's own overlap test. */
export function occupied(except = null) {
  const out = [];
  for (const it of ctx.items) if (it.state === 'loaded' && it !== except) out.push({ box: itemBox(it), what: it.def.name });
  for (const e of ctx.equip) for (const b of boxesOf(e)) out.push({ box: b, what: EQUIP_BY_ID[e.id].name });
  return out;
}

// ---- holding a tool
export function selectTool(id) {
  if (tool.preview) { tool.preview.parent?.remove(tool.preview); disposeObj(tool.preview); tool.preview = null; }
  tool.id = id && stockLeft(id) > 0 ? id : null; tool.rot = 0; tool.plan = null;
  if (tool.id) { tool.preview = EQUIP_BY_ID[tool.id].makePreview(api()); tool.preview.visible = false; ctx.truck.cargoRoot.add(tool.preview); }
}
export function rotateTool() { if (tool.id) tool.rot ^= 1; }

/**
 * Recompute the held tool's plan from the pointer ray (world space).
 * @param ray THREE.Raycaster already set from the camera
 */
export function updateTool(ray, onCanvas) {
  const t = EQUIP_BY_ID[tool.id]; if (!t) return;
  tool.plan = null; tool.preview.visible = false;
  if (!onCanvas) return;
  const root = ctx.truck.cargoRoot; root.updateMatrixWorld(true);
  let input = null;
  if (t.target === 'item') {
    const meshes = ctx.items.filter(i => i.state === 'loaded' && i.mesh).map(i => i.mesh);
    const hit = ray.intersectObjects(meshes, true)[0]; if (!hit) return;
    let o = hit.object; while (o && !o.userData.item) o = o.parent; if (!o) return;
    input = { item: o.userData.item, rot: tool.rot };
  } else {
    const deck = t.stacks && ray.intersectObjects(supportMeshes(), false)[0];
    const base = deck && ctx.equip.find(e => e.support?.includes(deck.object));
    if (base) { const lp = root.worldToLocal(deck.point.clone()); input = { x: lp.x, z: lp.z, rot: tool.rot, base }; }
    else {
      const n = new V3(0, 1, 0).applyQuaternion(root.getWorldQuaternion(new Q()));
      const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, root.getWorldPosition(new V3()));
      const pt = ray.ray.intersectPlane(pl, new V3()); if (!pt) return;
      const lp = root.worldToLocal(pt); input = { x: lp.x, z: lp.z, rot: tool.rot };
    }
  }
  const plan = t.plan(input, api()); if (!plan) return;
  if (plan.ok && t.box) {
    const bs = [t.box(plan)].flat(), hit = occupied(input.item).find(o => bs.some(b => overlap(b, o.box)));
    if (hit) { plan.ok = false; plan.why = `${hit.what}와(과) 겹쳐요`; }
  }
  tool.plan = plan; t.showPreview(tool.preview, plan); tool.preview.visible = true;
}

/** Use the held tool at its current plan. Returns true if a piece was placed. */
export function useTool() {
  const t = EQUIP_BY_ID[tool.id], plan = tool.plan; if (!t || !plan) return false;
  if (!plan.ok) { emit('toast', { msg: icon('ban') + ' ' + plan.why, cls: 'bad' }); return false; }
  const inst = t.create(plan, api()); inst.id = t.id; ctx.equip.push(inst);
  Snd.play(t.snd || 'impactMetal_medium', .7);
  if (stockLeft(t.id) <= 0) selectTool(null);
  emit('load:changed');
  return true;
}

// ---- removing
function destroy(inst) {
  if (!ctx.equip.includes(inst)) return;                              // already gone with the piece under it
  for (const e of ctx.equip.filter(e => e.base === inst)) destroy(e);   // a shelf takes the shelf stacked on it
  inst.destroy(api());
  for (const m of inst.meshes) { m.parent?.remove(m); disposeObj(m); }
  ctx.equip.splice(ctx.equip.indexOf(inst), 1);
}
/** Right-click: remove the equipment under the pointer ray. Returns true if one was removed. */
export function removeEquipAt(ray, maxDist = Infinity) {
  const list = ctx.equip.flatMap(e => e.meshes.map(m => [m, e])); if (!list.length) return false;
  const hit = ray.intersectObjects(list.map(([m]) => m), true)[0]; if (!hit || hit.distance > maxDist) return false;   // something nearer (an item) is in front
  let o = hit.object; const owner = () => list.find(([m]) => m === o)?.[1];
  while (o && !owner()) o = o.parent; if (!o) return false;
  destroy(owner()); Snd.play('impactGeneric_light', .8); emit('load:changed');
  return true;
}
/** An item leaves the bed (picked back, fell off): drop everything attached to it. */
export function detachItem(it) {
  for (const e of [...ctx.equip]) if (e.item === it) {
    if (e.keepWithoutItem && it.state === 'lost') e.item = null;   // pallet stays in the truck when its cargo falls off
    else destroy(e);
  }
}
export function clearEquip() { for (const e of [...ctx.equip]) destroy(e); selectTool(null); }

// ---- simulation
/** Per physics step, after item forces are reset and before the world steps. */
export function equipStep(dt, driving) {
  for (const e of [...ctx.equip]) {
    e.step?.(dt, driving, api());
    if (e.broken) { emit('equip:broken', { inst: e, tool: EQUIP_BY_ID[e.id] }); destroy(e); }
  }
}
/** Downward pull (N) of the equipment on an item, after the world step. */
export function equipDown(it) {
  let f = 0;
  for (const e of ctx.equip) if (e.item === it && e.down) f += e.down();
  return f;
}
/** Per frame visual update. */
export function syncEquip() { for (const e of ctx.equip) e.sync?.(); }
