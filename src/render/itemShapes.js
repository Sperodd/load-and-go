// Extra shapes for detailed cargo models (content/items/*.json). They are drawn only:
// the physics always uses the plain box / cyl / sph parts of the same item, so every part
// made with these shapes is decor (d: 1). Positions are relative to p.p like other parts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = a => new THREE.Vector3(...a), UP = new THREE.Vector3(0, 1, 0);
/** A cylinder-like geometry built along y, turned to lie along `axis`. */
const along = (geo, axis) => axis === 'x' ? geo.rotateZ(Math.PI / 2) : axis === 'z' ? geo.rotateX(Math.PI / 2) : geo;

/** Surface through a grid of (m + 1) × (n + 1) points: at(i, j) → [x, y, z], uvAt(point) → [u, v]. */
function sheet(m, n, at, uvAt = null) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const q = at(i, j); pos.push(...q); uv.push(...(uvAt ? uvAt(q) : [j / n, i / m])); }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals(); return geo;
}

/**
 * Surface bumps as data (so a model can live in JSON): a list of waves added to 1.
 *   { amp, k: [ku, kv], phase, cos: 1, abs: 1, ramp: [start, length], peak: [centre, slope] }
 *   wave  amp × sin(ku·u + kv·v + phase)   (cos: 1 → cos, abs: 1 → its absolute value)
 *   ramp  the wave grows from 0 to full as v goes from start to start + length
 *   peak  the wave is full at v = centre and fades by `slope` per unit of v
 * lathe: u = angle round the axis (radians), v = height · pillow: u = x, v = z.
 * A function lump(u, v) still works too.
 */
const clamp01 = x => Math.max(0, Math.min(1, x));
function lumpOf(l) {
  if (!Array.isArray(l)) return l;
  return (u, v) => {
    let f = 1;
    for (const w of l) {
      const x = w.k[0] * u + w.k[1] * v + (w.phase ?? 0); let y = w.cos ? Math.cos(x) : Math.sin(x); if (w.abs) y = Math.abs(y);
      let e = w.amp;
      if (w.ramp) e *= clamp01((v - w.ramp[0]) / w.ramp[1]);
      if (w.peak) e *= Math.max(0, 1 - Math.abs(v - w.peak[0]) * w.peak[1]);
      f += e * y;
    }
    return f;
  };
}

const SHAPES = {
  /** Straight rod along the vector v (from r at the start to r2 at the end). */
  bar: p => new THREE.CylinderGeometry(p.r2 ?? p.r, p.r, Math.hypot(...p.v), p.seg ?? 10)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, V(p.v).normalize())),
  /** Bent tube through pts (a smooth curve; closed: 1 joins the ends). */
  tube: p => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.pts.map(V), !!p.closed, 'catmullrom', p.ten ?? .5), p.seg ?? p.pts.length * 6, p.r, p.rad ?? 8, !!p.closed),
  /** Torus: r to the middle of the tube, tr the tube's own radius. */
  ring: p => along(new THREE.TorusGeometry(p.r, p.tr, p.rad ?? 8, p.seg ?? 40).rotateX(Math.PI / 2), p.axis),
  /** Open strip of a cylinder wall, from angle a0 to a1 (radians; axis x: from +z towards +y, upright: from +z towards +x). */
  band: p => along(new THREE.CylinderGeometry(p.r, p.r, p.w, p.seg ?? 24, 1, true, p.a0, p.a1 - p.a0), p.axis),
  /** Box with rounded edges. */
  rbox: p => new RoundedBoxGeometry(...p.s, p.seg ?? 3, p.r),
  /** Stretched ball: s = the three radii. */
  ball: p => new THREE.SphereGeometry(1, p.seg ?? 18, p.seg ?? 12).scale(...p.s),
  /** Side outline [[z, y], …] given a thickness w along x, with bevelled edges. */
  prof: p => {
    const b = p.bevel ?? .008, s = new THREE.Shape(p.pts.map(([z, y]) => new THREE.Vector2(z, y)));
    return new THREE.ExtrudeGeometry(s, { depth: p.w - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 2, bevelOffset: -b })
      .translate(0, 0, b - p.w / 2).rotateY(-Math.PI / 2);
  },
  /** Outline [[radius, y], …] spun round y. lump(angle, y) multiplies the radius (folds, dents). */
  lathe: p => {
    const seg = p.seg ?? 40, n = p.pts.length, geo = new THREE.LatheGeometry(p.pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg);
    const pos = geo.attributes.position, uv = geo.attributes.uv, ys = p.pts.map(q => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), lump = lumpOf(p.lump);
    for (let i = 0; i <= seg; i++) for (let j = 0; j < n; j++) {
      const k = i * n + j, y = pos.getY(k);
      if (lump) { const f = lump(i % seg / seg * Math.PI * 2, y); pos.setX(k, pos.getX(k) * f); pos.setZ(k, pos.getZ(k) * f); }
      if (!p.flatUv) uv.setY(k, (y - y0) / (y1 - y0));          // the print follows the height, not the number of points
    }
    if (p.lump) {
      geo.computeVertexNormals();
      const nm = geo.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
      for (let j = 0; j < n; j++) {                             // no visible seam where the surface closes
        const e = seg * n + j; a.fromBufferAttribute(nm, j).add(b.fromBufferAttribute(nm, e)).normalize();
        nm.setXYZ(j, a.x, a.y, a.z); nm.setXYZ(e, a.x, a.y, a.z);
      }
    }
    return geo;
  },
  /** Skin stretched over n + 1 cross-sections: sec(t) gives the points [[x, y, z], …] of the one at t (-1 … 1),
   *  or rows lists them all ([row 0 … row n], as JSON can hold no function). */
  loft: p => { const rows = p.rows ?? Array.from({ length: p.n + 1 }, (_, i) => p.sec(-1 + 2 * i / p.n)); return sheet(rows.length - 1, rows[0].length - 1, (i, j) => rows[i][j]); },
  /** Filled sack lying flat, s = [width, height, length]; pw = how square it is across / along; lump(x, z) multiplies the height. */
  pillow: p => {
    const [w, h, d] = p.s, [a, b] = p.pw, nx = 16, nz = 22, lump = lumpOf(p.lump), ease = v => Math.sin(v * Math.PI / 2);   // finer towards the edges
    const half = e => sheet(nz, nx, (i, j) => {
      const u = ease(j / nx * 2 - 1) * e, v = ease(i / nz * 2 - 1), x = u * w / 2, z = v * d / 2;
      return [x, e * h / 2 * Math.sqrt(Math.max(0, (1 - Math.abs(u) ** a) * (1 - Math.abs(v) ** b))) * (lump?.(x * e, z) ?? 1), z];
    }, ([x, , z]) => [.5 - e * x / w, .5 + z / d]);                                                  // the print reads from behind the truck
    return mergeGeometries([half(1), half(-1)]);
  },
  /** Many small pointed leaves: at = [[x, y, z, turn, tilt, size], …]. */
  leaves: p => {
    const pos = [], uv = [], idx = [], e = new THREE.Euler(), q = new THREE.Vector3();
    const L = [[0, 0, 0], [.2, .05, .3], [.22, .06, .55], [0, 0, 1], [-.22, .06, .55], [-.2, .05, .3], [0, -.02, .5]];
    for (const [x, y, z, turn, tilt, s] of p.at) {
      const o = pos.length / 3; e.set(tilt, turn, 0, 'YXZ');
      for (const v of L) { q.set(v[0] * s, v[1] * s, (v[2] - .5) * s).applyEuler(e); pos.push(q.x + x, q.y + y, q.z + z); uv.push(0, 0); }
      for (let k = 0; k < 6; k++) idx.push(o + 6, o + (k + 1) % 6, o + k);
    }
    const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals(); return geo;
  },
};

/**
 * Geometry of one part, not yet moved to p.p. Options for every shape: sc [x, y, z] stretches it,
 * flat: 1 gives it hard edges, then rot ([x, y, z] radians, order YXZ) turns it.
 */
export function partGeometry(p) {
  let geo;
  if (p.t === 'box') geo = new THREE.BoxGeometry(...p.s);
  else if (p.t === 'cyl') geo = along(new THREE.CylinderGeometry(p.rt ?? p.r, p.rb ?? p.r, p.h, 22), p.axis);
  else if (p.t === 'sph') geo = new THREE.SphereGeometry(p.r, 18, 12);
  else geo = SHAPES[p.t](p);
  if (p.sc) geo.scale(...p.sc);
  if (p.flat) { geo = geo.toNonIndexed(); geo.computeVertexNormals(); }
  if (p.rot) geo.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...p.rot, 'YXZ')));
  if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);   // so it can merge with the others
  return geo;
}
