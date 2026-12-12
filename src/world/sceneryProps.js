// Small scattered props a theme can sprinkle over its land (theme: scenery.props),
// drawn as one instanced mesh per kind. Each kind gives its geometry, material,
// how one spot is placed (`place`) and, optionally, a per-instance colour.
// `foot` = half size [across, along the road] of the ground it takes (default .8 × .8).
//   spot = [x, y, z, r (0..1 random), heading (road direction at that spot)]
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat } from '../render/textures.js';
import { rngOf } from '../core/util.js';

const shadeY = (geo, y0, y1, lo = .7, hi = 1) => {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = lo + (hi - lo) * THREE.MathUtils.clamp((p.getY(i) - y0) / (y1 - y0), 0, 1);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
};
const plain = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; };
const col = new THREE.Color();

export const SCATTER = {
  /** White wrapped silage bales lying in the fields ("dinosaur eggs"). */
  bale: {
    foot: [.95, .95],
    geo: () => new THREE.CylinderGeometry(.72, .72, 1.2, 16).rotateZ(Math.PI / 2).translate(0, .7, 0),
    mat: () => mat(0xf4f4f0, .35, .05),
    place: (d, [x, y, z, r]) => { d.position.set(x, y, z); d.rotation.set(0, r * 6.28, 0); d.scale.setScalar(1); },
  },
  /** A clipped tea hedge, lined up with the road (rows on the hillside). */
  teaRow: {
    foot: [4.2, 4.2],
    rows: 5, gap: 1.7,   // each spot becomes a small field of parallel rows
    geo: () => shadeY(plain(new THREE.CapsuleGeometry(.55, 6, 3, 8)).rotateX(Math.PI / 2).scale(1, .85, 1).translate(0, .45, 0), 0, 1, .55, 1.08),
    mat: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true, vertexColors: true }),
    place: (d, [x, y, z, r, h]) => { d.position.set(x, y - .1, z); d.rotation.set(0, h + (r - .5) * .2, 0); d.scale.set(1, 1, .7 + r * .6); },
    color: ([, , , r], th) => col.set(th.teaGreen ?? 0x4f9a3a).offsetHSL(0, 0, (r - .5) * .08),
  },
  /** Saguaro-style cactus with two arms. */
  cactus: {
    geo: () => {
      const seg = (r, h) => new THREE.CylinderGeometry(r, r * 1.05, h, 8);
      const parts = [seg(.28, 3.4).translate(0, 1.7, 0), new THREE.SphereGeometry(.28, 8, 5).translate(0, 3.4, 0),
        seg(.18, .7).rotateZ(Math.PI / 2).translate(.45, 1.5, 0), seg(.18, 1.2).translate(.8, 2.05, 0), new THREE.SphereGeometry(.18, 8, 5).translate(.8, 2.65, 0),
        seg(.16, .55).rotateZ(Math.PI / 2).translate(-.38, 2.1, 0), seg(.16, .9).translate(-.66, 2.5, 0), new THREE.SphereGeometry(.16, 8, 5).translate(-.66, 2.95, 0)];
      return shadeY(mergeGeometries(parts.map(plain)), 0, 3.6, .7, 1.05);
    },
    mat: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, flatShading: true, vertexColors: true }),
    place: (d, [x, y, z, r]) => { d.position.set(x, y - .05, z); d.rotation.set(0, r * 6.28, 0); d.scale.setScalar(.7 + r * .6); },
    color: ([, , , r]) => col.set(0x5f8f45).offsetHSL(0, 0, (r - .5) * .1),
  },
  /** Tall wind-carved rock pillar. */
  spire: {
    foot: [2.8, 2.8],
    geo: () => {
      const r = rngOf(5), g = plain(new THREE.CylinderGeometry(1.4, 2.6, 12, 7, 4)), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = 1 + (r() - .5) * .35; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
      g.computeVertexNormals(); return shadeY(g.translate(0, 5.6, 0), 0, 12, .75, 1.05);
    },
    mat: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, flatShading: true, vertexColors: true }),
    place: (d, [x, y, z, r]) => { d.position.set(x, y - .5, z); d.rotation.set(0, r * 6.28, 0); d.scale.set(.6 + r * .8, .5 + r * 1.1, .6 + r * .8); },
    color: ([, , , r], th) => col.set(th.spireColor ?? 0xb8724a).offsetHSL(0, 0, (r - .5) * .1),
  },
  /** Stack of big concrete drain pipes on a building site. */
  pipes: {
    foot: [1.7, 1.7],
    geo: () => {
      const pipe = (x, y) => new THREE.CylinderGeometry(.6, .6, 2.2, 14, 1, true).rotateX(Math.PI / 2).translate(x, y, 0);
      return mergeGeometries([pipe(-.65, .6), pipe(.65, .6), pipe(0, 1.65)].map(plain));
    },
    mat: () => { const m = mat(0xbdb8ae, .9); m.side = THREE.DoubleSide; return m; },
    place: (d, [x, y, z, r]) => { d.position.set(x, y, z); d.rotation.set(0, r * 6.28, 0); d.scale.setScalar(1); },
  },
  /** Traffic cone. */
  cone: {
    foot: [.3, .3],
    geo: () => mergeGeometries([new THREE.ConeGeometry(.22, .7, 10).translate(0, .4, 0), new THREE.BoxGeometry(.5, .05, .5).translate(0, .025, 0)].map(plain)),
    mat: () => mat(0xff6a1a, .6),
    place: (d, [x, y, z, r]) => { d.position.set(x, y, z); d.rotation.set(0, r * 6.28, 0); d.scale.setScalar(1); },
  },
  /** Slatted wooden snow fence panel, lined up with the road. */
  snowfence: {
    foot: [2.2, 2.2],
    geo: () => {
      const parts = [];
      for (const x of [-2, 0, 2]) parts.push(new THREE.BoxGeometry(.12, 2.2, .12).translate(x, 1.1, 0));
      for (let k = 0; k < 9; k++) parts.push(new THREE.BoxGeometry(.12, 1.5, .03).translate(-1.95 + k * .49, 1.15, .07));
      return mergeGeometries(parts.map(plain));
    },
    mat: () => mat(0x8a5a3a, .9),
    place: (d, [x, y, z, r, h]) => { d.position.set(x, y, z); d.rotation.set(0, h + Math.PI / 2 + (r - .5) * .3, (r - .5) * .1); d.scale.setScalar(1); },
  },
  /** Small stone lantern (temple grounds). */
  stoneLantern: {
    geo: () => mergeGeometries([new THREE.BoxGeometry(.5, .2, .5).translate(0, .1, 0), new THREE.CylinderGeometry(.1, .12, .7, 6).translate(0, .55, 0),
      new THREE.BoxGeometry(.4, .35, .4).translate(0, 1.07, 0), new THREE.ConeGeometry(.42, .3, 4).rotateY(Math.PI / 4).translate(0, 1.4, 0)].map(plain)),
    mat: () => mat(0x9c978d, .95),
    place: (d, [x, y, z, r]) => { d.position.set(x, y, z); d.rotation.set(0, r * 6.28, 0); d.scale.setScalar(1 + r * .3); },
  },
};
