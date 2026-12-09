// Road surface: asphalt, shoulders/sidewalks, painted markings, crosswalks,
// speed bumps, potholes and broken-asphalt sections.
// Everything is a continuous ribbon that follows the centre line, so there
// are no seams or gaps; markings are separate decals that stop cleanly at
// crosswalks and rough sections.
import * as THREE from 'three';
import { getTex } from '../render/textures.js';
import '../render/envTextures.js';
import { ROAD_R, ROAD_S, LANE, buildStrip, frameAt, roadQuat } from './roadFrame.js';
import { VERGE } from './terrain.js';

const R = ROAD_R, S = ROAD_S, RS = R + S;
const EXT0 = -60, EXT1 = 60;               // road continues past start / end
const DECAL = .008;                        // paint height above asphalt
const CROSS_LEN = 4;                       // crosswalk length along the road (m)
const BUMP_LEN = .55, BUMP_H = .085;       // must match game/drive.js roadIn()

/** Shared material helpers. */
function texMat(key, opts = {}, rep) {
  let map = getTex(key);
  if (rep) { map = map.clone(); map.needsUpdate = true; map.repeat.set(...rep); }
  return new THREE.MeshStandardMaterial({ map, roughness: .9, ...opts });
}
const decalOpts = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };

/** Subtract `cuts` ([a, b] intervals) from [s0, s1]. */
function segments(s0, s1, cuts) {
  let out = [[s0, s1]];
  for (const [a, b] of cuts) out = out.flatMap(([x, y]) => (b <= x || a >= y) ? [[x, y]] : [[x, a], [b, y]].filter(([p, q]) => q - p > .3));
  return out;
}

export function buildRoad(C, group) {
  const TH = C.TH, style = TH.road.style, s0 = EXT0, s1 = C.L + EXT1;
  const solids = [];                       // geometries that fallen items can land on
  const add = (geo, mat, { shadow = true, solid = false } = {}) => {
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = shadow; group.add(m);
    if (solid) solids.push(geo); return m;
  };

  // ---- asphalt (u spans the full width, 1 texture tile = 7.2 m along the road)
  const asphaltM = texMat(TH.road.tex, { color: TH.road.tint, roughness: .93, envMapIntensity: .45 });
  add(buildStrip([-R, -R / 2, 0, R / 2, R].map(o => ({ o, u: (o + R) / (2 * R) })), s0, s1, { vScale: 2 * R }), asphaltM, { solid: true });

  // ---- verge: slopes from the shoulder edge down onto the terrain so the
  //      2 m terrain grid never pokes through or leaves gaps at the road edge
  const vergeM = new THREE.MeshStandardMaterial({ vertexColors: true, map: getTex('grain'), roughness: .97 });
  const cIn = C.vergeColor.clone().multiplyScalar(.9), cOut = C.vergeColor;
  const onTerrain = (s, f, o) => C.heightAt(f.p.x + f.left.x * o, f.p.z + f.left.z * o) - f.p.y + .03;
  function verge(sd, o0, dy0) {
    const o1 = RS + VERGE + .2;
    const list = [{ o: o0, dy: dy0, u: 0, c: cIn }, { o: (o0 + o1) / 2, dy: (s, f, o) => Math.max(onTerrain(s, f, o), (dy0 + onTerrain(s, f, sd * o1)) / 2), u: .5, c: cOut }, { o: o1, dy: onTerrain, u: 1, c: cOut }];
    const cl = sd < 0 ? list.map(c => ({ ...c, o: -c.o })).reverse() : list;
    add(buildStrip(cl, s0, s1, { vScale: 3 }), vergeM, { solid: true });
  }

  // ---- shoulders by style
  C.sidewalkH = 0;
  for (const sd of [-1, 1]) {
    const cols = (list) => (sd < 0 ? list.map(c => ({ ...c, o: -c.o })).reverse() : list);
    if (style === 'city') {
      const h = C.sidewalkH = .15;
      const curbM = texMat('concrete', { roughness: .85, side: THREE.DoubleSide });
      add(buildStrip([{ o: sd * R, dy: 0, u: 0 }, { o: sd * R, dy: h, u: .1 }], s0, s1, { vScale: 2 }), curbM);
      add(buildStrip(cols([{ o: R, dy: h, u: 0 }, { o: R + .2, dy: h, u: .2 }]), s0, s1, { vScale: 2 }), curbM, { solid: true });
      add(buildStrip(cols([{ o: R + .2, dy: h, u: 0 }, { o: RS, dy: h, u: (S - .2) / 2 }]), s0, s1, { vScale: 2 }), texMat('pavers', { roughness: .88 }), { solid: true });
      add(buildStrip([{ o: sd * RS, dy: h, u: 0 }, { o: sd * RS, dy: -.45, u: .3 }], s0, s1, { vScale: 2 }), curbM);
      verge(sd, RS, h - .03);
    } else if (style === 'rural' || style === 'coast') {
      const key = style === 'rural' ? 'gravel' : 'concrete', tint = style === 'rural' ? 0xffffff : 0xefe6cf;
      add(buildStrip(cols([{ o: R, dy: -.015, u: 0 }, { o: RS, dy: -.06, u: S / 2 }]), s0, s1, { vScale: 2 }), texMat(key, { color: tint }), { solid: true });
      verge(sd, RS, -.06);
    } else if (style === 'snow') {
      const snowM = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: .85, map: getTex('grain') });
      add(buildStrip(cols([{ o: R, dy: 0, u: 0 }, { o: R + S * .55, dy: .03, u: .4 }]), s0, s1, { vScale: 3 }), snowM, { solid: true });
      // rounded snowbank ploughed to the side
      add(buildStrip(cols([0, .3, .45, .35, .12, -.1].map((dy, i) => ({ o: R + S * .55 + i * .34, dy, u: i * .2 }))), s0, s1, { vScale: 3 }), snowM, { solid: true });
      verge(sd, R + S * .55 + 5 * .34, -.1);
    }
  }

  // ---- intervals where markings stop
  const crossS = C.crossS, roughS = C.roughS;
  const bumpCuts = C.bumpS.map(b => [b - .05, b + BUMP_LEN + .05]);
  const centreCuts = [...crossS.map(c => [c - 2.6, c + CROSS_LEN + 2.6]), ...roughS.map(r => [r[0] - 2, r[1] + 2]), ...bumpCuts];
  const edgeCuts = [...crossS.map(c => [c - .2, c + CROSS_LEN + .2]), ...roughS.map(r => [r[0] - 2, r[1] + 2]), ...bumpCuts];

  // ---- lane markings: double yellow centre line, white edge lines
  const paintTex = getTex('paint');
  const yellowM = new THREE.MeshStandardMaterial({ color: 0xf2c230, map: paintTex, roughness: .6, ...decalOpts });
  const whiteM = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, map: paintTex, roughness: .6, ...decalOpts });
  const line = (o, w, segs, m) => { for (const [a, b] of segs) add(buildStrip([{ o: o - w / 2, dy: DECAL, u: 0 }, { o: o + w / 2, dy: DECAL, u: 1 }], a, b, { vScale: 3 }), m); };
  const cSegs = segments(s0, s1, centreCuts), eSegs = segments(s0, s1, edgeCuts);
  line(-.13, .12, cSegs, yellowM); line(.13, .12, cSegs, yellowM);
  line(-(R - .25), .15, eSegs, whiteM); line(R - .25, .15, eSegs, whiteM);

  // ---- crosswalks (zebra bars run along the road) + stop lines
  for (const cw of crossS) {
    for (let o = -R + .35; o + .45 <= R - .3; o += .9) add(buildStrip([{ o, dy: DECAL, u: 0 }, { o: o + .45, dy: DECAL, u: 1 }], cw, cw + CROSS_LEN, { ds: 1, vScale: 2 }), whiteM);
    add(buildStrip([{ o: -R + .3, dy: DECAL, u: 0 }, { o: -.25, dy: DECAL, u: 1 }], cw - 2.4, cw - 2.0, { ds: .4 }), whiteM);           // our lane
    add(buildStrip([{ o: .25, dy: DECAL, u: 0 }, { o: R - .3, dy: DECAL, u: 1 }], cw + CROSS_LEN + 2.0, cw + CROSS_LEN + 2.4, { ds: .4 }), whiteM); // oncoming
  }

  // ---- speed bumps: real raised humps matching the physics profile
  const bumpM = texMat('bumpPaint', { roughness: .7 });
  for (const b of C.bumpS) {
    const hump = s => BUMP_H * (1 - Math.cos(2 * Math.PI * (s - b) / BUMP_LEN)) / 2 + .003;
    const cols = [{ o: -R + .05, dy: 0, u: 0 }, { o: -R + .2, dy: hump, u: .15 }, { o: R - .2, dy: hump, u: (2 * R - .25) / 1.4 }, { o: R - .05, dy: 0, u: (2 * R - .1) / 1.4 }];
    const m = add(buildStrip(cols, b, b + BUMP_LEN, { ds: BUMP_LEN / 12, vScale: BUMP_LEN, vOffset: b }), bumpM);
    m.castShadow = true;
  }

  // ---- potholes in the truck's wheel path
  const potM = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 1, ...decalOpts, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const rimM = new THREE.MeshStandardMaterial({ color: 0x55575b, roughness: 1, ...decalOpts });
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blob = (r, jag) => {
    const sh = new THREE.Shape(); const n = 16;
    for (let k = 0; k <= n; k++) { const a = k / n * Math.PI * 2, rr = r * (1 - jag + rand() * jag * 2); k ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * .75) : sh.moveTo(rr, 0); }
    return new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2);
  };
  for (const p of C.potS) {
    const s = p.s + .45, off = -LANE + p.side * .9, f = frameAt(s), q = roadQuat(s);
    for (const [geo, m, dy] of [[blob(.62, .25), rimM, DECAL], [blob(.46, .3), potM, DECAL + .002]]) {
      const mesh = new THREE.Mesh(geo, m); mesh.quaternion.copy(q); mesh.position.copy(f.p).addScaledVector(f.left, off);
      mesh.position.y += dy; mesh.receiveShadow = true; group.add(mesh);
    }
  }

  // ---- rough sections: broken asphalt patches over the full width
  const dirtM = texMat(style === 'snow' ? 'snowRough' : 'dirtRoad', { transparent: true, depthWrite: false, roughness: 1, ...decalOpts });
  for (const [a, b] of roughS) add(buildStrip([{ o: -R - .05, dy: DECAL * .5, u: 0 }, { o: R + .05, dy: DECAL * .5, u: 2 * R / 5 }], a - 2, b + 2, { vScale: 5 }), dirtM);

  return { solids };
}
