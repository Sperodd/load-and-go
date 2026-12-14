// Gameplay mechanics registry.
//
// A mechanic is an environmental element on the route that changes how the
// cargo is shaken, pushed or slid (speed bumps, potholes, strong wind, ...).
// Every mechanic lives in ONE file in this folder and plugs into the game
// through the optional hooks below. The rest of the game never names a
// mechanic directly: it calls the helpers at the bottom of this file.
//
// Adding a mechanic = write `src/mechanics/<name>.js`, add it to MECHANICS,
// and use its `key` in a contract (content/maps/<id>.json).
// Rules for maps and mechanics: docs/DEVELOPMENT.md.
//
// ─── Mechanic definition ─────────────────────────────────────────────────
// id          unique id, used in a contract's `mechanic` / `support` fields
// key         contract field holding this mechanic's raw data
// name, icon  shown to the player (icon: a name from ui/icons.js)
// gameplay    false = decoration only (no physical effect); never counts as a map's mechanic
// parse(raw, L)                     contract data → course data in metres (L = route length)
//
// Driving / physics (data = the parsed course data, C = ctx.course)
// speedLimit(data, s, vmax)         target speed cap (m/s) at arc length s, or Infinity
// brakeLimit(data, s)               braking the driver may use at s (m/s²), or 0 = normal (sudden stops)
// roadInput(data, s, side)          vertical road displacement (m) under a wheel (side ±1)
// laneShift(data, s)                the truck's path moves this far left (m) of its lane (lane changes)
// driveControl(data, s, t, v, dt)   take over the truck's speed for a while: return the speed (m/s, may be
//                                   negative = rolling back) or null to leave it to the speed profile (v)
// truckAccel(data, C, s, v, t)      extra acceleration (THREE.Vector3, world) felt by the truck, or null
// bedFriction(data)                 multiplier on the truck bed friction
// localWorld(data, api)             once when the truck-bed physics world is built: api { lw, RAPIER, T, P }
// cargoPre(data, s, t)              once per physics step while driving, before item forces
// cargoForce(data, item, body, T)   per loaded item per physics step while driving
// onDrive(data, ev)                 per drive step: ev = { s, prevS, T, warn(key, cond, msg) }
// fx(dt)                            per frame visual update (always called, even without a course)
// departCheck(data, items, T)       warning (html) shown before departing, or null (e.g. cargo above a height limit)
// sightBlocked(data, a, b)          true when the mechanic's structures hide world point b from a (cinematic camera;
//                                   e.g. tunnel walls and roof). Props marked userData.noOcclude are not tested otherwise
//
// World building
// asphaltHoles(data)                [{ s0, s1, build(api) }] pieces cut out of the asphalt and rebuilt
// markingCuts(data)                 { centre: [[a, b]], edge: [[a, b]] } where lane paint stops
// buildRoad(data, api)              road surface meshes (api: see world/road.js)
// buildRoadside(data, api)          signs and props beside the road (api: see world/roadside.js)
//                                   api.keepOut(x, z, r) keeps scenery (trees, buildings) out of that circle
// After building, static meshes sharing a material are merged (render/mergeStatic.js). Anything fx moves or
// shows/hides needs userData.dynamic on its group; materials fx recolours need material.userData.live, and
// ones it fades need material.userData.noMerge.
//
// UI
// tag(raw)                          contract card tag text, or null
// routeZones(data)                  [[from, to, colour]] bands on the route bar
// routeMarks(data)                  [[s, html]] markers on the route bar
import bump from './bump.js';
import pothole from './pothole.js';
import wind from './wind.js';
import rough from './rough.js';
import snow from './snow.js';
import crosswalk from './crosswalk.js';
import stoplight from './stoplight.js';
import tunnel from './tunnel.js';
import steep from './steep.js';
import rail from './rail.js';
import rubble from './rubble.js';
import dunes from './dunes.js';
import rain from './rain.js';
import works from './works.js';
import plates from './plates.js';
import parade from './parade.js';

/** Order matters only for display (card tags, route bar, warnings). */
export const MECHANICS = [bump, pothole, wind, rough, snow, stoplight, parade, tunnel, steep, rail, rubble, dunes, rain, works, plates, crosswalk];
export const MECHANIC_BY_ID = Object.fromEntries(MECHANICS.map(m => [m.id, m]));

const present = raw => Array.isArray(raw) ? raw.length > 0 : !!raw;

/** Mechanics a contract definition actually uses (has data for). */
export function mechanicsOf(def) { return MECHANICS.filter(m => present(def[m.key])); }

/** Parse every mechanic of a contract → { [id]: data }. */
export function parseMechanics(def, L) {
  const out = {};
  for (const m of mechanicsOf(def)) out[m.id] = m.parse(def[m.key], L);
  return out;
}

/** Active mechanics of the built course as [module, data] pairs. */
function active(C) { return C?.mech ? MECHANICS.filter(m => m.id in C.mech).map(m => [m, C.mech[m.id]]) : []; }

/** Course data of one mechanic, or null if the course does not use it. */
export const mechData = (C, id) => C?.mech?.[id] ?? null;

// ---- driving / physics
export function speedLimit(C, s, vmax) {
  let v = Infinity;
  for (const [m, d] of active(C)) if (m.speedLimit) v = Math.min(v, m.speedLimit(d, s, vmax));
  return v;
}
export function brakeLimit(C, s) {
  let a = 0;
  for (const [m, d] of active(C)) if (m.brakeLimit) a = Math.max(a, m.brakeLimit(d, s));
  return a;
}
export function roadInput(C, s, side) {
  let u = 0;
  for (const [m, d] of active(C)) if (m.roadInput) u += m.roadInput(d, s, side);
  return u;
}
export function driveControl(C, s, t, v, dt) {
  for (const [m, d] of active(C)) if (m.driveControl) { const u = m.driveControl(d, s, t, v, dt); if (u != null) return u; }
  return null;
}
export function laneShift(C, s) {
  let y = 0;
  for (const [m, d] of active(C)) if (m.laneShift) y += m.laneShift(d, s);
  return y;
}
export function localWorld(C, api) { for (const [m, d] of active(C)) if (m.localWorld) m.localWorld(d, api); }
export function departChecks(C, items, T) { return active(C).map(([m, d]) => m.departCheck ? m.departCheck(d, items, T) : null).filter(Boolean); }
export function truckAccel(C, s, v, t, out) {
  for (const [m, d] of active(C)) if (m.truckAccel) { const a = m.truckAccel(d, C, s, v, t); if (a) out.add(a); }
  return out;
}
/** Room (m) above the bed floor on this route (tunnel ceilings), Infinity when nothing limits it. */
export function headroom(C, T) {
  let h = Infinity;
  for (const [m, d] of active(C)) if (m.headroom) h = Math.min(h, m.headroom(d, T));
  return h;
}
export function bedFriction(C) {
  let k = 1;
  for (const [m, d] of active(C)) if (m.bedFriction) k *= m.bedFriction(d);
  return k;
}
export function cargoPre(C, s, t) { for (const [m, d] of active(C)) if (m.cargoPre) m.cargoPre(d, s, t); }
export function cargoForce(C, item, body, T) { for (const [m, d] of active(C)) if (m.cargoForce) m.cargoForce(d, item, body, T); }
export function onDrive(C, ev) { for (const [m, d] of active(C)) if (m.onDrive) m.onDrive(d, ev); }
export function sightBlocked(C, a, b) { return active(C).some(([m, d]) => m.sightBlocked?.(d, a, b)); }
export function mechanicsFX(dt) { for (const m of MECHANICS) if (m.fx) m.fx(dt); }

// ---- world building
export function asphaltHoles(C) { return active(C).flatMap(([m, d]) => m.asphaltHoles ? m.asphaltHoles(d) : []); }
export function markingCuts(C) {
  const out = { centre: [], edge: [] };
  for (const [m, d] of active(C)) if (m.markingCuts) { const c = m.markingCuts(d); out.centre.push(...(c.centre || [])); out.edge.push(...(c.edge || [])); }
  return out;
}
export function buildRoadMechanics(C, api) { for (const [m, d] of active(C)) if (m.buildRoad) m.buildRoad(d, api); }
export function buildRoadsideMechanics(C, api) { for (const [m, d] of active(C)) if (m.buildRoadside) m.buildRoadside(d, api); }

// ---- UI
export function contractTags(def) { return mechanicsOf(def).map(m => m.tag && m.tag(def[m.key])).filter(Boolean); }
export function routeZones(C) { return active(C).flatMap(([m, d]) => m.routeZones ? m.routeZones(d) : []); }
export function routeMarks(C) { return active(C).flatMap(([m, d]) => m.routeMarks ? m.routeMarks(d) : []); }

/** Places worth pointing out on the route (game/tour.js): [{ a, b, name, icon }], a = b for a single spot. */
export function routeStops(C) {
  return active(C).flatMap(([m, d]) => [...(m.routeZones?.(d) || []).map(([a, b]) => ({ a, b, name: m.name, icon: m.icon })), ...(m.routeMarks?.(d) || []).map(([s]) => ({ a: s, b: s, name: m.name, icon: m.icon }))]);
}

// ---- rule check: One Map = One Mechanic (docs/DEVELOPMENT.md)
/** Problems with a contract's `mechanic` / `support` declaration (empty = OK). */
export function checkContract(def) {
  const errs = [], used = mechanicsOf(def).filter(m => m.gameplay !== false).map(m => m.id);
  const main = def.mechanic, support = def.support || [];
  if (!main) errs.push('`mechanic`(대표 기믹)이 없습니다');
  else if (!MECHANIC_BY_ID[main]) errs.push(`알 수 없는 기믹 '${main}'`);
  else if (!used.includes(main)) errs.push(`대표 기믹 '${main}'의 데이터(${MECHANIC_BY_ID[main].key})가 없습니다`);
  for (const id of used) if (id !== main && !support.includes(id)) errs.push(`'${id}'를 쓰지만 대표 기믹도 아니고 support에도 없습니다`);
  for (const id of support) if (!used.includes(id)) errs.push(`support의 '${id}' 데이터가 없습니다`);
  return errs;
}

/** Log rule violations for every contract once at startup. */
export function checkContracts(list) {
  for (const def of list) for (const e of checkContract(def)) console.warn(`[계약 ${def.id} ${def.title}] ${e}`);
}
