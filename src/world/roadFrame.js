// Geometry helpers along the course centre line (arc length `s` in metres).
import { ctx } from '../core/ctx.js';
import { V3, clamp, lerp } from '../core/util.js';

export const ROAD_R = 3.6;   // half width of the asphalt
export const ROAD_S = 1.6;   // shoulder width beyond the asphalt
export const ROAD_E = 22;    // distance at which terrain reaches the theme's edge height
export const LANE = 1.8;     // truck drives this far right of the centre line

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

/** Terrain height at lateral offset `off` from a road point of height `py`. */
export function groundY(py, off) {
  const a = Math.abs(off), TH = ctx.course.TH;
  if (a <= ROAD_R + ROAD_S) return py;
  if (a >= ROAD_E) return TH.sea ? TH.edgeY : 0;
  return lerp(py, TH.edgeY, (a - ROAD_R - ROAD_S) / (ROAD_E - ROAD_R - ROAD_S));
}

/** Position an object beside the road, facing along it (plus `face` radians). */
export function placeOnRoad(obj, s, off, yAdd = 0, face = 0) {
  const f = frameAt(s); obj.position.copy(f.p).addScaledVector(f.left, off); obj.position.y = groundY(f.p.y, off) + yAdd;
  obj.rotation.y = Math.atan2(f.th.x, f.th.z) + face;
  return f;
}
