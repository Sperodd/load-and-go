// Road furniture: warning signs, crosswalk signs, wind socks, street lamps,
// guardrails and snow delineator posts.
import * as THREE from 'three';
import { mat, getTex } from '../render/textures.js';
import '../render/envTextures.js';
import { ROAD_R, ROAD_S, placeOnRoad, frameAt, groundAt } from './roadFrame.js';

const RS = ROAD_R + ROAD_S;

export function buildRoadside(C, group) {
  const style = C.TH.road.style;
  const postM = mat(0x9aa1a8, .45, .7), darkM = mat(0x3d434a, .5, .6);
  const signBack = mat(0xb9bec4, .5, .6);
  const signCache = {};
  const signMat = key => signCache[key] ??= new THREE.MeshStandardMaterial({ map: getTex(key), roughness: .55, transparent: true, alphaTest: .5 });

  /** Pole-mounted sign; `side` −1 = right (our side of the road). */
  const sign = (s, side, key, w = .9, h = 1.05) => {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.04, .045, 2.6, 8), postM); post.position.y = 1.3; post.castShadow = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(key)); face.position.set(0, 2.2, -.03); face.rotation.y = Math.PI; face.castShadow = true;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w * .98, h * .98), signBack); back.position.set(0, 2.2, -.025);
    g.add(post, face, back);
    placeOnRoad(g, s, side * (RS - .35)); group.add(g);
    return g;
  };

  for (const b of C.bumpS) sign(b - 24, -1, 'warnBump', .85, 1);
  for (const r of C.roughS) sign(r[0] - 22, -1, 'warnRough', .85, 1);
  for (const c of C.curveWarn || []) sign(c - 32, -1, 'warnCurve', .85, 1);

  // crosswalk signs on both sides, facing approaching traffic
  for (const cw of C.crossS) {
    for (const side of [-1, 1]) {
      const g = sign(cw + (side < 0 ? -.3 : 4.3), side, 'crossSign', .7, .7);
      if (side > 0) g.rotation.y += Math.PI;
    }
  }

  // wind zones: warning sign + striped wind sock leaning downwind
  for (const w of C.windS) {
    sign(w[0] - 26, -1, 'warnWind', .85, 1);
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 5, 8), postM); post.position.y = 2.5; post.castShadow = true;
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(.32, .14, 1.6, 12, 1, true), new THREE.MeshStandardMaterial({ map: getTex('stripes'), side: THREE.DoubleSide, color: 0xffb0a0, roughness: .8 }));
    sock.rotation.z = -Math.PI / 2 * w[3] * .9; sock.position.set(.8 * w[3], 4.75, 0); sock.castShadow = true;
    g.add(post, sock); placeOnRoad(g, w[0] + 10, (RS + 1.2) * (w[3] > 0 ? -1 : 1)); group.add(g);
  }

  if (style === 'city') streetLamps(C, group, darkM);
  if (style === 'coast' || style === 'snow') guardrails(C, group, style);
  if (style === 'snow') delineators(C, group);
}

/** Street lamps on the sidewalk, alternating sides. */
function streetLamps(C, group, poleM) {
  const headM = mat(0xfff6d8, .3, 0, 0xfff0c0), capM = mat(0x2d3238, .5, .5);
  for (let s = 10, k = 0; s < C.L; s += 22, k++) {
    if (C.crossS.some(c => Math.abs(s - c - 2) < 6)) continue;
    const sd = k % 2 ? 1 : -1, g = new THREE.Group();
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .11, 6.2, 10), poleM); p.position.y = 3.1; p.castShadow = true;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .5, 10), poleM); base.position.y = .25;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.8, 6), poleM); arm.rotation.x = Math.PI / 2 - .12; arm.position.set(0, 6.1, .85);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.34, .1, .62), capM); head.position.set(0, 6.2, 1.75);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(.28, .02, .5), headM); lens.position.set(0, 6.14, 1.75);
    g.add(p, base, arm, head, lens);
    placeOnRoad(g, s, sd * (RS - .45), 0, sd > 0 ? -Math.PI / 2 : Math.PI / 2); group.add(g);
  }
}

/** Continuous W-beam guardrail with posts, both sides. */
function guardrails(C, group, style) {
  const railM = mat(0xd3d8dd, .35, .85), postGeo = new THREE.BoxGeometry(.1, .75, .1);
  const posts = [];
  for (const sd of [-1, 1]) {
    const off = sd * (RS - .15);
    // beam = ribbon at two heights, built from frames
    const pos = [], idx = [], n = Math.ceil(C.L + 80);
    for (let i = 0; i <= n; i++) {
      const s = -40 + i, f = frameAt(s), y = groundAt(s, off, f);
      const x = f.p.x + f.left.x * off, z = f.p.z + f.left.z * off;
      pos.push(x, y + .45, z, x, y + .62, z, x + f.left.x * sd * .06, y + .7, z + f.left.z * sd * .06);
      if (i % 4 === 0) posts.push([x + f.left.x * sd * .08, y + .37, z + f.left.z * sd * .08]);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: railM.color, roughness: .35, metalness: .85, side: THREE.DoubleSide }));
    m.castShadow = true; group.add(m);
  }
  const inst = new THREE.InstancedMesh(postGeo, mat(style === 'snow' ? 0x6b7078 : 0x8d949b, .5, .6), posts.length);
  const d = new THREE.Object3D();
  posts.forEach(([x, y, z], i) => { d.position.set(x, y, z); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); });
  inst.castShadow = true; group.add(inst);
}

/** Red / white delineator posts marking the road edge in snow. */
function delineators(C, group) {
  const geo = new THREE.CylinderGeometry(.035, .035, 1.6, 6), stripeGeo = new THREE.CylinderGeometry(.04, .04, .25, 6);
  const list = [];
  for (let s = 6; s < C.L; s += 12) for (const sd of [-1, 1]) {
    const f = frameAt(s), off = sd * (ROAD_R + ROAD_S + .9);
    list.push([f.p.x + f.left.x * off, groundAt(s, off, f), f.p.z + f.left.z * off]);
  }
  const red = new THREE.InstancedMesh(geo, mat(0xd8262b, .55), list.length);
  const wh = new THREE.InstancedMesh(stripeGeo, mat(0xf6f6f6, .4, 0, 0x222222), list.length);
  const d = new THREE.Object3D();
  list.forEach(([x, y, z], i) => {
    d.position.set(x, y + .8, z); d.updateMatrix(); red.setMatrixAt(i, d.matrix);
    d.position.set(x, y + 1.35, z); d.updateMatrix(); wh.setMatrixAt(i, d.matrix);
  });
  red.castShadow = true; group.add(red, wh);
}
