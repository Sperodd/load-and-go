// Keeps scenery from overlapping, and places a theme's set pieces (scenery.sets).
//
// Everything that stands beside the road claims its footprint, a turned rectangle on
// the ground. Placement order (world/scenery.js): mechanics' keep-out circles and
// landmarks → set pieces → scattered buildings, trees, rocks and props. Whatever comes
// later only gets ground that is still free.
import * as THREE from 'three';
import { rngOf } from '../core/util.js';
import { thin } from '../systems/graphics.js';
import { ROAD_R, ROAD_S, frameAt } from './roadFrame.js';
import { SETS } from './sets.js';
import { kitMat } from './setKit.js';

const RS = ROAD_R + ROAD_S, SEA = -.7;

/** Footprints already taken. A footprint: centre x, z, half sizes hx (local x), hz (local z), turn ry. */
export class Occupancy {
  list = [];
  add(x, z, hx, hz = hx, ry = 0, tag = null) { this.list.push(rect(x, z, hx, hz, ry, tag)); }
  /** Is the rectangle free? `gap` = metres to keep from others; footprints tagged `skip` are ignored. */
  free(x, z, hx, hz = hx, ry = 0, gap = .4, skip = undefined) {
    const a = rect(x, z, hx + gap, hz + gap, ry);
    return !this.list.some(b => (skip === undefined || b.tag !== skip) && overlap(a, b));
  }
}
const rect = (x, z, hx, hz, ry, tag) => ({ x, z, hx, hz, c: Math.cos(ry), s: Math.sin(ry), r: Math.hypot(hx, hz), tag });
/** Separating-axis test of two rectangles on the ground. */
function overlap(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  if (dx * dx + dz * dz > (a.r + b.r) ** 2) return false;
  const cc = Math.abs(a.c * b.c + a.s * b.s), ss = Math.abs(a.s * b.c - a.c * b.s);   // |cos|, |sin| of the angle between them
  return Math.abs(dx * a.c - dz * a.s) < a.hx + b.hx * cc + b.hz * ss && Math.abs(dx * a.s + dz * a.c) < a.hz + b.hx * ss + b.hz * cc
    && Math.abs(dx * b.c - dz * b.s) < b.hx + a.hx * cc + a.hz * ss && Math.abs(dx * b.s + dz * b.c) < b.hz + a.hx * ss + a.hz * cc;
}

const boxOf = geo => { geo.computeBoundingBox(); const b = geo.boundingBox; return { hx: Math.max(-b.min.x, b.max.x), hz: Math.max(-b.min.z, b.max.z) }; };

/**
 * Place the theme's set pieces. A theme entry is one of
 *   { kind, every, near, far, side, at: [a, b], face, sea }   one about every `every` m of road
 *       near / far  metres of free ground between the shoulder and the piece (default 2 … 20)
 *       side        1 left, -1 right (our side), default: changes sides
 *       at          part of the route, 0..1 (default: all of it and a little before and after)
 *       face        'road' (default), 'along' (parallel to the road) or 'any'
 *       sea         true = floats on the sea
 *   { kind, run: true, side, dist, at: [a, b], step }          an unbroken line beside the road (fence, pipeline);
 *       dist        metres beyond the shoulder; step = length of one piece along its local z
 */
export function placeSets(C, group, occ) {
  const sets = C.TH.scenery.sets || [], rng = rngOf(C.idx * 4801 + 7), dummy = new THREE.Object3D(); dummy.rotation.order = 'YXZ';
  const material = kitMat(), H = C.heightAt;
  let flip = 1;
  for (const p of sets) {
    const K = SETS[p.kind]; if (!K) { console.warn('unknown set piece', p.kind); continue; }
    const geos = Array.from({ length: K.variants || 1 }, (_, v) => K.geo(v)), { hx, hz } = geos.map(boxOf).reduce((a, b) => ({ hx: Math.max(a.hx, b.hx), hz: Math.max(a.hz, b.hz) }));
    const [s0, s1] = p.at ? [p.at[0] * C.L, p.at[1] * C.L] : [-18, C.L + 16];
    let spots = [];
    if (p.run) {
      const step = p.step ?? 4, off = p.side * (RS + p.dist), pt = s => { const f = frameAt(s); return [f.p.x + f.left.x * off, f.p.z + f.left.z * off]; };
      let a = pt(s0), n = 0;
      for (let s = s0; s < s1; s += .25) {
        const b = pt(s), len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < step) continue;
        const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, ry = Math.atan2(b[0] - a[0], b[1] - a[1]), ya = H(...a), yb = H(...b), tag = p.kind + p.side + n;
        a = b;
        if (Math.abs(yb - ya) > (K.slope ?? .8) || Math.min(ya, yb) < (C.TH.sea ? SEA + .3 : -Infinity) || C.roadDistAt(x, z) < RS + 1.6) continue;
        if (!occ.free(x, z, hx, step / 2 - .3, ry, .1)) continue;
        occ.add(x, z, hx, step / 2 - .3, ry, tag); n++;
        spots.push({ x, y: (ya + yb) / 2, z, ry, rx: -Math.atan2(yb - ya, len), sz: len / step, v: 0 });
      }
    } else {
      const near = Math.max(p.near ?? 2, 2), far = p.far ?? 20;
      for (let s = s0; s <= s1; s += p.every) for (let k = 0; k < 8; k++) {
        const ss = s + (rng() - .5) * p.every * .8, side = p.side ?? (flip = -flip), f = frameAt(ss), road = Math.atan2(f.th.x, f.th.z) + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
        const ry = p.face === 'any' ? rng() * 6.283 : p.face === 'along' ? road + Math.PI / 2 : road + (rng() - .5) * .12;
        const depth = p.face === 'along' ? hx : p.face === 'any' ? Math.max(hx, hz) : hz;
        const off = side * (RS + depth + near + Math.pow(rng(), 1.3) * (far - near)), x = f.p.x + f.left.x * off, z = f.p.z + f.left.z * off;
        const c = Math.cos(ry), q = Math.sin(ry), edge = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0], [0, 0]].map(([i, j]) => [x + i * hx * c + j * hz * q, z - i * hx * q + j * hz * c]);
        if (edge.some(([a, b]) => C.roadDistAt(a, b) < RS + near - .6)) continue;
        const ys = edge.map(([a, b]) => H(a, b)), lo = Math.min(...ys), hi = Math.max(...ys);
        if (p.sea ? hi > SEA - .7 : hi - lo > (K.slope ?? .8) || (C.TH.sea && lo < SEA + .35)) continue;
        if (!occ.free(x, z, hx, hz, ry)) continue;
        occ.add(x, z, hx, hz, ry, p.kind);
        spots.push({ x, y: p.sea ? SEA - .25 : (lo + ys[8]) / 2, z, ry, rx: 0, sz: 1, v: Math.floor(rng() * geos.length) });
        break;
      }
      spots = thin(spots);      // fewer on the low / medium graphics presets
    }
    geos.forEach((geo, v) => {
      const list = spots.filter(q => q.v === v); if (!list.length) { geo.dispose(); return; }
      const m = new THREE.InstancedMesh(geo, material, list.length); m.castShadow = m.receiveShadow = true;
      list.forEach((q, i) => { dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(q.rx, q.ry, 0); dummy.scale.set(1, 1, q.sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
      m.userData.set = p.kind; group.add(m);
    });
  }
}
