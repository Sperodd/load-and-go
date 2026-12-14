// Set pieces and landmarks written as JSON part lists (content/sets, content/landmarks; docs/CONTENT.md).
// Each part becomes one shape of the painted kit (world/setKit.js), so a JSON model draws exactly
// like one written in code: one mesh, one shared material, colours in the vertices.
import * as THREE from 'three';
import { bx, cy, cn, bl, dome, roof, rod, join, kitMesh } from './setKit.js';

const O = [0, 0, 0];
/** Part type → kit shape. p = [x, y, z] with y the BOTTOM of the shape (ball, dome: centre / base). */
const SHAPES = {
  box:  (q, c) => bx(c, ...q.s, ...q.p, q.rot),                                        // s [w, h, d]
  cyl:  (q, c) => { const [rt, rb] = Array.isArray(q.r) ? q.r : [q.r, q.r]; return cy(c, rt, rb, q.h, ...q.p, q.seg ?? 8, q.rot); },   // r or [top, bottom]
  cone: (q, c) => cn(c, q.r, q.h, ...q.p, q.seg ?? 8, q.rot),
  ball: (q, c) => bl(c, q.r, ...q.p, q.scale ?? [1, 1, 1], q.detail ?? 1, q.rot),
  dome: (q, c) => dome(c, q.r, ...q.p, q.sy ?? 1),
  roof: (q, c) => roof(c, ...q.s, ...q.p, q.rot),                                       // ridge along x
  rod:  (q, c) => rod(c, q.r, q.a, q.b, q.seg ?? 5),                                    // bar from point a to b
};

/** Geometries of a part list. vars: values for "$name" colours (a set's variant, a landmark's options). */
function shapes(parts, vars, out = []) {
  for (const q of parts) {
    if (q.t === 'group') {         // parts moved / turned together: turn about the group origin, then move by p
      const sub = shapes(q.parts, vars), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(q.rot ?? O), 'YXZ')).setPosition(...(q.p ?? O));
      for (const g of sub) out.push(g.applyMatrix4(m));
      continue;
    }
    const f = SHAPES[q.t]; if (!f) { console.warn('알 수 없는 부품 종류', q.t); continue; }
    const c = typeof q.c === 'string' && q.c[0] === '$' ? vars[q.c.slice(1)] : q.c;
    out.push(f({ p: O, ...q }, c));
  }
  return out;
}

/** One geometry from a JSON part list. */
export const kitGeometry = (parts, vars = {}) => join(shapes(parts, vars));

/** A set piece entry for SETS (world/sets.js) from content/sets/<name>.json. */
export const jsonSet = d => ({ ...d, variants: d.vars?.length || 1, geo: v => kitGeometry(d.parts, d.vars?.[v]) });

/**
 * A landmark builder for LANDMARKS (world/scenery.js) from content/landmarks/<name>.json.
 * The theme's landmark entry (kind, at, side, …) is passed in: its keys override `options`.
 * `spin` = one part that keeps turning about its local z axis (sails, blades), or y with axis: 'y' (a carousel).
 */
export const jsonLandmark = d => (entry = {}) => {
  const o = { ...d.options, ...entry }, g = new THREE.Group();
  g.add(kitMesh(shapes(d.parts, o)));
  if (d.spin) {
    const pivot = new THREE.Group(), mesh = kitMesh(shapes(d.spin.parts, o)), speed = o.speed ?? d.spin.speed;
    pivot.position.set(...d.spin.p); pivot.add(mesh); pivot.userData.dynamic = true; g.add(pivot);
    const ax = d.spin.axis ?? 'z';
    g.userData.update = now => { mesh.rotation[ax] = now / 1000 * speed; };
  }
  return g;
};
