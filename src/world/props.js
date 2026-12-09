// Reusable low-poly prop geometry for scenery: trees, rocks, a distant
// mountain range and clouds. Everything here is pure geometry/material
// construction; placement lives in scenery.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm2, rngOf } from '../core/util.js';

/** Randomly push vertices of a (non-indexed) geometry outwards for an organic look. */
function jitter(geo, amt, seed) {
  const r = rngOf(seed), p = geo.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let d = seen.get(key); if (!d) { d = [(r() - .5) * amt, (r() - .5) * amt, (r() - .5) * amt]; seen.set(key, d); }
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  geo.computeVertexNormals();
  return geo;
}

const clean = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; };

/** Round broadleaf tree: three overlapping lumpy blobs. Origin at the trunk base, ~1 unit = 1 m. */
export function broadleafGeo(seed = 1) {
  const blobs = [[0, 3.4, 0, 1.7], [.9, 2.9, .3, 1.25], [-.7, 3.0, -.5, 1.3], [.1, 4.3, .2, 1.15]].map(([x, y, z, r], i) =>
    jitter(clean(new THREE.IcosahedronGeometry(r, 1)), r * .28, seed * 7 + i).translate(x, y, z));
  return mergeGeometries(blobs);
}

/** Conifer: three stacked, slightly offset cones. */
export function coniferGeo(seed = 1) {
  const tiers = [[2.0, 2.6, 2.2], [1.55, 2.2, 3.6], [1.05, 1.9, 4.9]].map(([r, h, y], i) =>
    jitter(clean(new THREE.ConeGeometry(r, h, 8, 1, true)), .18, seed * 5 + i).translate(0, y, 0));
  return mergeGeometries(tiers);
}

/** Snow resting on conifer tiers (same layout as coniferGeo, slightly smaller, on top). */
export function coniferSnowGeo() {
  return mergeGeometries([[1.5, .9, 2.95], [1.15, .8, 4.2], [.75, .9, 5.5]].map(([r, h, y]) => clean(new THREE.ConeGeometry(r, h, 8, 1, true)).translate(0, y + .12, 0)));
}

/** Palm crown: drooping fronds radiating from the top of the trunk (origin at the crown). */
export function palmCrownGeo() {
  const fronds = [];
  for (let k = 0; k < 7; k++) {
    const g = new THREE.PlaneGeometry(3.2, .9, 6, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 1.6, y = p.getY(i);
      p.setXYZ(i, x, -.12 * x * x + Math.abs(y) * .35, y * (1 - x / 3.6));   // droop + V-fold + taper
    }
    g.rotateY(k / 7 * Math.PI * 2 + k * .3); g.rotateZ(.25);
    fronds.push(clean(g));
  }
  const nut = clean(new THREE.IcosahedronGeometry(.35, 0)).translate(0, -.2, 0);
  return mergeGeometries([...fronds, nut]);
}

/** Curved, tapering palm trunk (origin at the base, height ~5.5 m). */
export function palmTrunkGeo() {
  const g = new THREE.CylinderGeometry(.14, .24, 5.5, 7, 8).translate(0, 2.75, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 5.5; p.setX(i, p.getX(i) + t * t * .9); }
  g.computeVertexNormals();
  return g;
}

/** Lumpy boulder. */
export function rockGeo(seed = 1) {
  return jitter(clean(new THREE.DodecahedronGeometry(1, 1)), .45, seed).scale(1, .7, 1);
}

/** Puffy cloud made of a few flattened blobs. */
export function cloudGeo(seed = 1) {
  const r = rngOf(seed), n = 4 + Math.floor(r() * 3), parts = [];
  for (let k = 0; k < n; k++) {
    const s = 7 + r() * 8;
    parts.push(clean(new THREE.IcosahedronGeometry(s, 1)).scale(1, .55, .8).translate(k * 9 - n * 4.5, r() * 3 + (k % 2) * 2, (r() - .5) * 8));
  }
  return mergeGeometries(parts);
}

/**
 * Ring of mountains around a centre: a heightfield on a polar grid, coloured
 * from foothill → rock → snow and pre-blended towards the horizon colour so it
 * sits in the haze without needing fog.
 */
export function mountainRing({ center, radius, depth = 260, height = 150, seed = 1, cols, haze, hazeAmt = .45, snowLine = .62 }) {
  const SEG = 220, ROWS = 14;
  const pos = [], col = [], idx = [];
  const cFoot = new THREE.Color(cols.foot), cRock = new THREE.Color(cols.rock), cSnow = new THREE.Color(cols.snow), cHaze = new THREE.Color(haze), c = new THREE.Color();
  for (let i = 0; i <= SEG; i++) {
    const a = i / SEG * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    // peak height varies around the ring (wrap-safe: sample noise on a circle)
    const ridge = Math.pow(fbm2(ca * 2.2 + seed, sa * 2.2 - seed, 5), 1.6) * 2.1;
    for (let j = 0; j <= ROWS; j++) {
      const t = j / ROWS;                                  // 0 = inner foot, 1 = back
      const r = radius + t * depth;
      const prof = Math.sin(Math.min(1, t * 1.6) * Math.PI * .5) * (1 - Math.max(0, t - .7) / .3 * .35);
      const detail = fbm2(ca * 9 + t * 3 + seed, sa * 9 - t * 3, 4) - .5;
      const h = Math.max(0, height * ridge * prof * (1 + detail * .5));
      pos.push(center.x + ca * r, h - 6, center.z + sa * r);
      const k = h / (height * 1.5);
      c.copy(cFoot).lerp(cRock, THREE.MathUtils.smoothstep(k, .22, .5));
      if (k > snowLine - detail * .2) c.lerp(cSnow, THREE.MathUtils.smoothstep(k, snowLine - detail * .2, snowLine + .1));
      c.lerp(cHaze, hazeAmt + t * .15);
      col.push(c.r, c.g, c.b);
    }
  }
  const W = ROWS + 1;
  for (let i = 0; i < SEG; i++) for (let j = 0; j < ROWS; j++) {
    const a = i * W + j, b = (i + 1) * W + j;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const geo = g.toNonIndexed(); geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false }));
}
