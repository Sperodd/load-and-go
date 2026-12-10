// Reusable low-poly prop geometry for scenery: trees, palms, shrubs, rocks,
// a distant mountain range and clouds. Everything here is pure geometry/material
// construction; placement lives in scenery.js.
//
// Vegetation carries a 'color' attribute used as a shade (darker inside and
// underneath, lighter on top). Scenery multiplies it by a per-instance theme
// colour, so one geometry serves every theme's greens.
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

/**
 * Shade a geometry by height (and distance from its axis): lo at y0, hi at y1,
 * outer surfaces a little lighter than the inside. Adds the 'color' attribute.
 */
function shade(geo, y0, y1, lo = .72, hi = 1, cx = 0, cz = 0, rOut = 0) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    let v = lo + (hi - lo) * THREE.MathUtils.clamp((p.getY(i) - y0) / (y1 - y0), 0, 1);
    if (rOut) v *= .9 + .1 * Math.min(1, Math.hypot(p.getX(i) - cx, p.getZ(i) - cz) / rOut);
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}
/** Give a geometry one flat colour (as a 'color' attribute) so it can merge with shaded parts. */
function paint(geo, hex) {
  const p = geo.attributes.position, c = new THREE.Color(hex), a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

/** Round broadleaf tree: a full crown of lumpy blobs, shaded dark underneath. Origin at the trunk base, ~1 unit = 1 m. */
export function broadleafGeo(seed = 1) {
  const r = rngOf(seed * 13 + 5), blobs = [[0, 3.5, 0, 1.6], [.1, 4.5, .1, 1.2]];
  for (let k = 0; k < 6; k++) {                        // a ring of side blobs around the core
    const a = k / 6 * Math.PI * 2 + r() * .6, d = 1 + r() * .35;
    blobs.push([Math.cos(a) * d, 2.9 + r() * 1.1, Math.sin(a) * d, .85 + r() * .4]);
  }
  const geo = mergeGeometries(blobs.map(([x, y, z, rad], i) => jitter(clean(new THREE.IcosahedronGeometry(rad, 1)), rad * .3, seed * 7 + i).translate(x, y, z)));
  return shade(geo, 2, 5.4, .62, 1.05, 0, 0, 2.2);
}

/** Fruit dotted over a broadleaf crown (apples, persimmons): small balls just outside the crown surface. */
export function fruitGeo(seed = 1) {
  const r = rngOf(seed * 31 + 7), parts = [];
  for (let k = 0; k < 16; k++) {
    const a = r() * Math.PI * 2, y = 2.6 + r() * 1.8, rad = 1.75 - Math.abs(y - 3.5) * .35;
    parts.push(new THREE.IcosahedronGeometry(.13, 0).translate(Math.cos(a) * rad, y, Math.sin(a) * rad));
  }
  return mergeGeometries(parts.map(clean));
}

/** Broadleaf trunk with two forked branches reaching into the crown. */
export function broadleafTrunkGeo(h = 2.4) {
  const trunk = new THREE.CylinderGeometry(.13, .24, h, 7).translate(0, h / 2, 0);
  const branch = (a, tilt) => new THREE.CylinderGeometry(.05, .1, 1.5, 5).translate(0, .75, 0).rotateZ(tilt).rotateY(a).translate(0, h - .3, 0);
  return mergeGeometries([trunk, branch(.4, .6), branch(2.6, .55), branch(4.4, .5)].map(g => clean(g)));
}

/** Conifer: three stacked, slightly offset cones, shaded darker at the bottom of each tier. */
export function coniferGeo(seed = 1) {
  const tiers = [[2.0, 2.6, 2.2], [1.55, 2.2, 3.6], [1.05, 1.9, 4.9]].map(([r, h, y], i) =>
    shade(jitter(clean(new THREE.ConeGeometry(r, h, 8, 1, true)), .18, seed * 5 + i), -h / 2, h / 2, .74, 1.04).translate(0, y, 0));
  return mergeGeometries(tiers);
}

/** Low leafy bush (a cluster of flattened blobs). Origin at the ground. */
export function bushGeo(seed = 1) {
  const r = rngOf(seed * 17 + 3), n = 3 + Math.floor(r() * 2), parts = [];
  for (let k = 0; k < n; k++) {
    const rad = .45 + r() * .35, a = r() * 6.283, d = k ? .4 + r() * .3 : 0;
    parts.push(jitter(clean(new THREE.IcosahedronGeometry(rad, 1)), rad * .3, seed * 11 + k).scale(1, .78, 1).translate(Math.cos(a) * d, rad * .6, Math.sin(a) * d));
  }
  return shade(mergeGeometries(parts), 0, 1.1, .62, 1.05);
}

/** Snow resting on conifer tiers (same layout as coniferGeo, slightly smaller, on top). */
export function coniferSnowGeo() {
  return mergeGeometries([[1.5, .9, 2.95], [1.15, .8, 4.2], [.75, .9, 5.5]].map(([r, h, y]) => clean(new THREE.ConeGeometry(r, h, 8, 1, true)).translate(0, y + .12, 0)));
}

// ---- palms ---------------------------------------------------------------

/**
 * One pinnate frond along +x: a thin midrib with pairs of narrow leaflets that
 * hang down and sweep forward. len metres long, droop = how far the tip falls.
 * Returns geometry with a shade 'color' (or dry = brown colours baked in).
 */
function frondGeo(len, droop, r, { pairs = 18, leaf = .78, dry = false } = {}) {
  const pos = [], col = [];
  const rib = t => new THREE.Vector3(t * len, t * len * .35 - droop * t * t, 0);
  const tri = (a, b, c, ca, cb, cc) => { pos.push(...a.toArray(), ...b.toArray(), ...c.toArray()); col.push(...ca, ...cb, ...cc); };
  const dark = dry ? [.42, .3, .17] : [.6, .6, .6], light = dry ? [.62, .48, .28] : [1, 1, 1], ribC = dry ? [.55, .42, .25] : [.95, .98, .75];
  // midrib: a narrow strip
  for (let i = 0; i < 10; i++) {
    const a = rib(i / 10), b = rib((i + 1) / 10), w = .035 * (1 - i / 10) + .01;
    tri(a.clone().setZ(-w), b.clone().setZ(-w * .8), b.clone().setZ(w * .8), ribC, ribC, ribC);
    tri(a.clone().setZ(-w), b.clone().setZ(w * .8), a.clone().setZ(w), ribC, ribC, ribC);
  }
  for (let i = 0; i < pairs; i++) {
    const t = .1 + .88 * (i + r() * .4) / pairs, base = rib(t), tan = rib(t + .02).sub(base).normalize();
    const l = leaf * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), .55) * (dry ? .8 : 1), w = .055;
    for (const sd of [-1, 1]) {
      const hang = dry ? .75 : .38 + r() * .12;
      const tip = base.clone().addScaledVector(tan, l * .45).add(new THREE.Vector3(0, -l * hang, sd * l * (dry ? .45 : .85)));
      const b0 = base.clone().addScaledVector(tan, -w), b1 = base.clone().addScaledVector(tan, w);
      tri(b0, b1, tip, dark, dark, sd > 0 ? light : light.map(v => v * .9));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Palm crown (origin where the trunk ends): two layers of arching fronds.
 * leaves  → green fronds, shaded; tint them per instance with the theme greens
 * extras  → dry brown fronds hanging under the crown, the crown bulb and coconuts (own colours)
 */
export function palmCrownGeo(seed = 1) {
  const r = rngOf(seed * 29 + 1), leaves = [], extras = [], GOLD = 2.39996;
  const layer = (n, lenA, lenB, pitchA, pitchB, droop, off) => {
    for (let k = 0; k < n; k++) {
      const len = lenA + r() * (lenB - lenA);
      const g = frondGeo(len, droop * len * (.8 + r() * .4), r);
      g.rotateX((r() - .5) * .5);                          // a little twist
      g.rotateZ(pitchA + r() * (pitchB - pitchA)); g.rotateY(off + k * GOLD + (r() - .5) * .3);
      leaves.push(g);
    }
  };
  layer(7, 2.9, 3.6, .25, .55, .55, 0);                  // upper fronds, rising then arching
  layer(7, 3.2, 3.9, -.25, .1, .7, 1.1);                 // lower fronds, drooping
  for (let k = 0; k < 3; k++) {                          // dead fronds hanging against the trunk
    const g = frondGeo(2.1 + r() * .5, .3, r, { pairs: 12, leaf: .5, dry: true });
    g.rotateZ(-1.15 - r() * .25); g.rotateY(k * 2.1 + r()); extras.push(g);
  }
  extras.push(paint(clean(new THREE.CylinderGeometry(.2, .26, .55, 8)).translate(0, -.15, 0), 0x6d5a37));   // crown shaft / bulb
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * 6.283 + r() * .5;
    extras.push(paint(clean(new THREE.IcosahedronGeometry(.15 + r() * .03, 0)).translate(Math.cos(a) * .24, -.32 - r() * .15, Math.sin(a) * .24), k % 2 ? 0x7a5a2c : 0x8a8a3a));
  }
  return { leaves: mergeGeometries(leaves), extras: mergeGeometries(extras) };
}

/** Curved, tapering palm trunk with leaf-scar rings and a flared foot (origin at the base, height H). */
export const PALM_H = 5.5, PALM_BEND = .9;               // crown sits at (PALM_BEND, PALM_H, 0)
export function palmTrunkGeo() {
  const g = new THREE.CylinderGeometry(.15, .25, PALM_H, 8, 36, true).translate(0, PALM_H / 2, 0), p = g.attributes.position;
  const c = new Float32Array(p.count * 3), ring = .3;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = y / PALM_H, ph = (y / ring) % 1;
    const bulge = 1 + .09 * Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 6) + .55 * Math.exp(-y * 2.6);   // ring ridges + flared foot
    p.setX(i, p.getX(i) * bulge + t * t * PALM_BEND); p.setZ(i, p.getZ(i) * bulge);
    const v = ph < .2 ? .68 : .9 + .1 * Math.sin(ph * 9);   // dark scar line at each ring
    c[i * 3] = v; c[i * 3 + 1] = v * .97; c[i * 3 + 2] = v * .92;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

/** Fern / young palm shrub: a low rosette of small fronds (origin at the ground). */
export function fernGeo(seed = 1) {
  const r = rngOf(seed * 41 + 9), parts = [];
  for (let k = 0; k < 9; k++) {
    const g = frondGeo(1.5 + r() * .6, .5, r, { pairs: 11, leaf: .45 });
    g.rotateZ(.45 + r() * .5); g.rotateY(k * 2.39996 + r() * .3); g.translate(0, .05, 0); parts.push(g);
  }
  return mergeGeometries(parts);
}

/** Tuft of beach grass: thin blades fanning out (origin at the ground). */
export function grassTuftGeo(seed = 1) {
  const r = rngOf(seed * 7 + 2), pos = [], col = [];
  for (let k = 0; k < 24; k++) {
    const a = r() * 6.283, h = .6 + r() * .55, lean = .2 + r() * .45, w = .035;
    const bx = Math.cos(a) * .08, bz = Math.sin(a) * .08, tx = Math.cos(a) * lean, tz = Math.sin(a) * lean;
    pos.push(bx - w * Math.sin(a), 0, bz + w * Math.cos(a), bx + w * Math.sin(a), 0, bz - w * Math.cos(a), tx, h, tz);
    col.push(.6, .6, .6, .6, .6, .6, 1.05, 1.05, .95);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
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
