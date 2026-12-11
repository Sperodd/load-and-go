// Builds a contract's course by composing the world modules:
//   terrain.js (heightfield) → road.js (surface + markings) →
//   roadside.js (signs, rails, lamps) → scenery.js (trees, buildings, sky props)
import * as THREE from 'three';
import { ctx, DBG } from '../core/ctx.js';
import { V3, rngOf } from '../core/util.js';
import { CONTRACTS } from '../data/contracts.js';
import { THEMES, checkThemes } from '../themes/index.js';
import { scene, applyEnv } from '../render/stage.js';
import { disposeObj } from '../render/textures.js';
import { mergeStatic } from '../render/mergeStatic.js';
import { buildTerrain } from './terrain.js';
import { buildRoad } from './road.js';
import { buildRoadside } from './roadside.js';
import { buildScenery, sceneryCenter } from './scenery.js';
import { setSnow, setRain, setNight } from './fx.js';
import { parseMechanics, checkContracts } from '../mechanics/index.js';

checkContracts(CONTRACTS);   // One Map = One Mechanic (docs/DEVELOPMENT.md)
checkThemes(CONTRACTS);

/** Route data derived from a contract definition (no meshes). */
function makeCourseData(idx) {
  const def = CONTRACTS[idx];
  const pts = def.pts.map(p => new V3(p[0], p[2] || 0, p[1]));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 4000;
  const L = curve.getLength();
  return {
    idx, def, curve, L, pts, TH: THEMES[def.theme], center: sceneryCenter(pts),
    mech: parseMechanics(def, L),   // { [mechanic id]: course data }, see src/mechanics/
  };
}

/** Merge geometries into one {v, i} trimesh for the fallen-items physics world. */
function mergeTrimesh(parts) {
  let nv = 0, ni = 0;
  for (const p of parts) { nv += p.v.length; ni += p.i.length; }
  const v = new Float32Array(nv), i = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const p of parts) {
    v.set(p.v, ov); const base = ov / 3;
    for (let k = 0; k < p.i.length; k++) i[oi + k] = p.i[k] + base;
    ov += p.v.length; oi += p.i.length;
  }
  return { v, i };
}

export function buildCourse(idx) {
  if (ctx.courseG) { scene.remove(ctx.courseG); disposeObj(ctx.courseG); }
  const group = ctx.courseG = new THREE.Group(); scene.add(group);
  const C = ctx.course = makeCourseData(idx), TH = C.TH;
  applyEnv(TH, C.pts.at(-1).clone().sub(C.pts[0]));   // overall heading: where a theme's moon goes
  const rng = rngOf(idx * 977 + 13);

  const terrain = buildTerrain(C);
  group.add(terrain.mesh);
  Object.assign(C, { heightAt: terrain.heightAt, roadDistAt: terrain.roadDistAt, H0: terrain.H0, vergeColor: terrain.vergeColor });

  // far ground / sea beyond the terrain grid
  if (TH.sea) {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ color: 0x2a86c2, roughness: .2, metalness: .1, transparent: true, opacity: .9 }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -.7; sea.userData.dynamic = true; group.add(sea); C.sea = sea;
  }
  // flat ground frame around (not under) the terrain grid, so it never pokes through dips
  const farM = new THREE.MeshStandardMaterial({ color: new THREE.Color(TH.terrain.cols.a).lerp(new THREE.Color(TH.terrain.cols.b), .5), roughness: 1 });
  const { x0, z0, x1, z1 } = terrain.size, BIG = 3000;
  for (const [ax, az, bx, bz] of [[x0 - BIG, z0 - BIG, x1 + BIG, z0], [x0 - BIG, z1, x1 + BIG, z1 + BIG], [x0 - BIG, z0, x0, z1], [x1, z0, x1 + BIG, z1]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(bx - ax, bz - az), farM);
    m.rotation.x = -Math.PI / 2; m.position.set((ax + bx) / 2, C.H0 - .02, (az + bz) / 2); m.receiveShadow = true; group.add(m);
  }

  const road = buildRoad(C, group);
  // roadside furniture and scenery live in their own group so cameras can test line of sight against them
  const props = new THREE.Group(); group.add(props); C.props = props;
  buildRoadside(C, props);
  buildScenery(C, props, rng);

  C.trimesh = mergeTrimesh([terrain.trimesh, ...road.solids.map(g => ({ v: g.attributes.position.array, i: g.index.array }))]);
  if (!DBG.noBatch) C.batching = mergeStatic(group, [group, props]);   // same-material static meshes → one draw call per area (__lg.DBG.noBatch: off, for A/B checks)
  setSnow(!!TH.snow); setRain(!!TH.rain); setNight(!!TH.night);
}

/** Per-frame course animation (sea swell, landmarks such as a turning Ferris wheel). */
export function updateCourse(now) {
  const C = ctx.course;
  if (C?.sea) C.sea.position.y = -.7 + Math.sin(now / 1400) * .05;
  for (const f of C?.anims || []) f(now);
}
