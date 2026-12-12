// Building kit for map scenery: simple shapes with their colour painted into the
// vertices. Everything made with it shares ONE material, so a whole set piece is
// one mesh, all copies of a set piece are one draw call, and colours cost nothing.
//
// Every shape is (colour, sizes…, x, y, z): y is the BOTTOM of the shape (ball: its
// centre). `rot` [x, y, z] (radians) turns it about its own centre.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _c = new THREE.Color();
/** Flat-colour a geometry and put it in the common layout (position, normal, colour). */
export function paint(geo, c) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); _c.set(c);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const put = (geo, c, h, x, y, z, rot) => { if (rot) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot, 'YXZ'))); return paint(geo.translate(x, y + h / 2, z), c); };

export const bx = (c, w, h, d, x = 0, y = 0, z = 0, rot) => put(new THREE.BoxGeometry(w, h, d), c, h, x, y, z, rot);
export const cy = (c, rt, rb, h, x = 0, y = 0, z = 0, seg = 8, rot) => put(new THREE.CylinderGeometry(rt, rb, h, seg), c, h, x, y, z, rot);
export const cn = (c, r, h, x = 0, y = 0, z = 0, seg = 8, rot) => put(new THREE.ConeGeometry(r, h, seg), c, h, x, y, z, rot);
export const bl = (c, r, x = 0, y = 0, z = 0, s = [1, 1, 1], detail = 1, rot) => put(new THREE.IcosahedronGeometry(r, detail).scale(...s), c, 0, x, y, z, rot);
/** Half ball (dome) standing on y. */
export const dome = (c, r, x = 0, y = 0, z = 0, sy = 1) => put(new THREE.SphereGeometry(r, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, sy, 1), c, 0, x, y, z);
/** Gable roof: ridge along x, w long, d deep. */
export const roof = (c, w, h, d, x = 0, y = 0, z = 0, rot) => {
  const a = w / 2, b = d / 2, k = h / 2, P = [[-a, -k, -b], [a, -k, -b], [a, -k, b], [-a, -k, b], [-a, k, 0], [a, k, 0]];
  const F = [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 3, 4], [2, 1, 5], [0, 1, 2], [0, 2, 3]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(F.flat().flatMap(i => P[i]), 3)); g.computeVertexNormals();
  return put(g, c, h, x, y, z, rot);
};
/** Round bar from point a to point b. */
export const rod = (c, r, a, b, seg = 5) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return paint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c);
};
/** Join shapes (nested lists allowed) into one geometry. */
export const join = (...parts) => mergeGeometries(parts.flat(Infinity).filter(Boolean));
/** Move / turn a list of shapes as one: [x, y, z], turn about y. */
export const at = (parts, x, y, z, ry = 0) => [parts].flat(Infinity).filter(Boolean).map(g => g.rotateY(ry).translate(x, y, z));
export const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/** The one material of everything in the kit. */
export const kitMat = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, flatShading: true, vertexColors: true });
export const kitMesh = (...parts) => { const m = new THREE.Mesh(join(...parts), kitMat()); m.castShadow = m.receiveShadow = true; return m; };

// ---- things several sets share ---------------------------------------------------

/** Parked car, front to +z. */
export const car = (c, x = 0, z = 0, ry = 0) => at([bx(c, 1.75, .55, 4, 0, .38, 0), bx(0x2b3a48, 1.55, .5, 2.2, 0, .9, -.2), bx(c, 1.5, .08, 1.9, 0, 1.38, -.2),
  [[-.8, 1.2], [.8, 1.2], [-.8, -1.25], [.8, -1.25]].map(([a, b]) => cy(0x1b1c1f, .33, .33, .24, a, .21, b, 8, [0, 0, Math.PI / 2])),
  [-.6, .6].flatMap(a => [bx(0xfff3cf, .35, .16, .05, a, .62, 2), bx(0xc92b2b, .35, .16, .05, a, .62, -2)])], x, 0, z, ry);
/** Park bench, seat towards +z. */
export const bench = (x = 0, z = 0, ry = 0, c = 0x9a6a3e) => at([bx(c, 1.7, .07, .45, 0, .42, 0), bx(c, 1.7, .4, .06, 0, .55, -.24, [-.15, 0, 0]), [-.65, .65].map(a => bx(0x3a3f45, .08, .42, .42, a, 0, 0))], x, 0, z, ry);
/** Wall with windows on a house front: frame + pane, centre at x, bottom at y, on the face z. */
export const pane = (x, y, z, w = .9, h = 1, glass = 0x7fa6bd, frame = 0xffffff) => [bx(frame, w + .2, h + .2, .08, x, y - .1, z), bx(glass, w, h, .06, x, y, z + .03)];
/** Four-legged animal standing on the ground, head towards +z. */
export const beast = (c, { l = 1, h = .55, w = .42, legs = c, neck = .25, head = c } = {}) => [bx(c, w, w * 1.05, l, 0, h, 0),
  [-1, 1].flatMap(a => [-1, 1].map(b => bx(legs, .1, h + .05, .1, a * w * .32, 0, b * l * .38))), bx(c, w * .45, neck + .25, w * .5, 0, h + w * .6, l * .46, [.35, 0, 0]), bx(head, w * .5, w * .5, w * .95, 0, h + w * .75 + neck, l * .62)];
