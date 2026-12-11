// Geometry helpers along the course centre line (arc length `s` in metres).
import * as THREE from 'three';
import { ctx } from '../core/ctx.js';
import { V3, clamp } from '../core/util.js';

export const ROAD_R = 3.6;   // half width of the asphalt
export const ROAD_S = 1.6;   // shoulder / sidewalk width beyond the asphalt
export const LANE = 1.8;     // truck drives this far right of the centre line

// Road hazards. The road meshes (world/road.js) and the wheel input
// (game/drive.js roadIn) both use these, so what you see is what you feel.
export const BUMP_LEN = 1.2, BUMP_H = .125;     // speed bump length along the road / height (m): wide enough to see from afar;
                                                // the extra 1.5 cm keeps the cargo kick close to the old 55 cm × 11 cm hump
export const POT_LEN = .9, POT_D = .1125;      // pothole length along the road / depth (m)
export const POT_W = .84;                      // pothole width across the road (m)

export function tanAt(s) { const C = ctx.course; return C.curve.getTangentAt(clamp(s / C.L, 0, 1)); }

/** Point + tangent at arc length s (extrapolated linearly past both ends). */
export function roadSample(s) {
  const C = ctx.course;
  if (s < 0) { const t = C.curve.getTangentAt(0); return { p: C.curve.getPointAt(0).addScaledVector(t, s), t }; }
  if (s > C.L) { const t = C.curve.getTangentAt(1); return { p: C.curve.getPointAt(1).addScaledVector(t, s - C.L), t }; }
  return { p: C.curve.getPointAt(s / C.L), t: C.curve.getTangentAt(s / C.L) };
}

/** Road frame: point, tangent, horizontal tangent, horizontal left vector. */
export function frameAt(s) {
  const { p, t } = roadSample(s); const th = new V3(t.x, 0, t.z).normalize(); const left = new V3(th.z, 0, -th.x);
  return { p, t, th, left };
}

/** Ground height at lateral offset `off` from the road point at s. */
export function groundAt(s, off, f = frameAt(s)) {
  const C = ctx.course, a = Math.abs(off);
  if (a <= ROAD_R) return f.p.y;
  if (a <= ROAD_R + ROAD_S) return f.p.y + (C.sidewalkH || 0);
  return C.heightAt(f.p.x + f.left.x * off, f.p.z + f.left.z * off);
}

/** Position an object beside the road, facing along it (plus `face` radians). */
export function placeOnRoad(obj, s, off, yAdd = 0, face = 0) {
  const f = frameAt(s); obj.position.copy(f.p).addScaledVector(f.left, off); obj.position.y = groundAt(s, off, f) + yAdd;
  obj.rotation.y = Math.atan2(f.th.x, f.th.z) + face;
  return f;
}

/** Orientation that lies flat on the road surface at s (follows the slope). */
export function roadQuat(s) {
  const f = frameAt(s), fwd = f.t.clone().normalize(), up = fwd.clone().cross(f.left).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.left, up, fwd));
}

/**
 * Build a ribbon that follows the road.
 * @param cols  lateral columns in ascending offset:
 *              { o, u, dy?: number | (s, frame, o) => number, c?: THREE.Color | (s, frame, o) => THREE.Color }
 * @param opts  { ds = 1, vScale = 1, vOffset = 0 }  →  v = (s - vOffset) / vScale
 */
export function buildStrip(cols, s0, s1, opts = {}) {
  const { ds = 1, vScale = 1, vOffset = 0 } = opts;
  const pos = [], uv = [], idx = [], col = [], hasCol = cols.some(c => c.c);
  const n = Math.max(1, Math.ceil((s1 - s0) / ds)), m = cols.length;
  for (let i = 0; i <= n; i++) {
    const s = s0 + (s1 - s0) * i / n, f = frameAt(s);
    for (const c of cols) {
      const dy = typeof c.dy === 'function' ? c.dy(s, f, c.o) : (c.dy || 0);
      pos.push(f.p.x + f.left.x * c.o, f.p.y + dy, f.p.z + f.left.z * c.o);
      uv.push(c.u, (s - vOffset) / vScale);
      if (hasCol) { const cc = typeof c.c === 'function' ? c.c(s, f, c.o) : c.c; col.push(cc.r, cc.g, cc.b); }
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) {
    const a = i * m + j, b = (i + 1) * m + j, c = a + 1, d = b + 1;
    idx.push(a, b, c, c, b, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (hasCol) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
