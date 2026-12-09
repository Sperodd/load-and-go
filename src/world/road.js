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

  // ---- potholes in the truck's wheel path (real recessed bowls, see buildPotholes)
  buildPotholes(C, group);

  // ---- rough sections: broken asphalt patches over the full width
  const dirtM = texMat(style === 'snow' ? 'snowRough' : 'dirtRoad', { transparent: true, depthWrite: false, roughness: 1, ...decalOpts });
  for (const [a, b] of roughS) add(buildStrip([{ o: -R - .05, dy: DECAL * .5, u: 0 }, { o: R + .05, dy: DECAL * .5, u: 2 * R / 5 }], a - 2, b + 2, { vScale: 5 }), dirtM);

  return { solids };
}

// ---------------------------------------------------------------- potholes
// The asphalt is one continuous ribbon, so a pothole cannot be cut into it.
// Instead each hole is drawn after all other opaque geometry in two passes:
//  1. MASK: the hole's opening, laid on the road surface. It writes no colour,
//     only marks the stencil buffer where the road itself is visible (anything
//     in front, such as a wheel, already hides it).
//  2. BOWL: the pit below the surface, drawn only on marked pixels and allowed
//     to overwrite the asphalt's depth, so it shows through the road and later
//     transparent objects still sort against its real depth.
// The opening is an ellipse (convex), so the bowl's inner faces never overlap
// on screen. The jagged look comes from the rim decal of crumbled asphalt.
const POT_LEN = .9, POT_D = .075;          // must match game/drive.js roadIn()
const POT_A = POT_LEN / 2, POT_B = .36;    // opening half-length along / across the road
const POT_SEG = 28;
const RENDER_MASK = 10, RENDER_BOWL = 11;  // after all default (0) opaque meshes

/** Bowl rings: [radius fraction of the opening, depth fraction, shade]. */
const BOWL_RINGS = [[1, 0, .9], [.94, .55, .62], [.82, .86, .5], [.55, .98, .46], [.22, 1, .44], [0, 1, .44]];

function potholeGeos(rand) {
  // opening ellipse in road-local axes: x across, z along
  const ring = (k, f) => { const a = k / POT_SEG * Math.PI * 2; return [Math.cos(a) * POT_B * f, Math.sin(a) * POT_A * f]; };

  // mask: flat fan over the opening
  const mp = [0, 0, 0], mi = [];
  for (let k = 0; k < POT_SEG; k++) { const [x, z] = ring(k, 1); mp.push(x, 0, z); }
  for (let k = 0; k < POT_SEG; k++) mi.push(0, 1 + (k + 1) % POT_SEG, 1 + k);
  const mask = new THREE.BufferGeometry(); mask.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3)); mask.setIndex(mi);

  // bowl: rings stepping down, with broken-edge jitter below the lip; faces point up / inward
  const pos = [], col = [], uv = [], idx = [], R = BOWL_RINGS.length;
  for (let r = 0; r < R; r++) {
    const [f, d, shade] = BOWL_RINGS[r];
    for (let k = 0; k < POT_SEG; k++) {
      const j = r === 0 || f === 0 ? 1 : 1 + (rand() - .5) * .1, [x, z] = ring(k, f * j);
      const y = -POT_D * d * (r === 0 ? 1 : 1 + (rand() - .5) * .12);
      pos.push(x, y, z); uv.push(x * 2, z * 2);
      const c = shade * (.92 + rand() * .16); col.push(c, c, c * .97);
    }
  }
  for (let r = 0; r < R - 1; r++) for (let k = 0; k < POT_SEG; k++) {
    const a = r * POT_SEG + k, b = r * POT_SEG + (k + 1) % POT_SEG, c = a + POT_SEG, e = b + POT_SEG;
    idx.push(a, c, b, b, c, e);
  }
  const bowl = new THREE.BufferGeometry();
  bowl.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bowl.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  bowl.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  bowl.setIndex(idx); bowl.computeVertexNormals();

  // rim: ring of crumbled asphalt from the opening out to a jagged edge
  // (lighter broken lip at the opening, fading out to the asphalt at the jagged edge)
  const rp = [], rc = [], ri = [];
  for (let k = 0; k < POT_SEG; k++) {
    const [x0, z0] = ring(k, 1), [x1, z1] = ring(k, 1.16 + rand() * .34);
    rp.push(x0, 0, z0, x1, 0, z1);
    const lip = .95 + rand() * .1; rc.push(lip, lip, lip, .5, .5, .5);
  }
  for (let k = 0; k < POT_SEG; k++) { const a = 2 * k, b = 2 * ((k + 1) % POT_SEG); ri.push(a, b, a + 1, a + 1, b, b + 1); }
  const rim = new THREE.BufferGeometry(); rim.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  rim.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); rim.setIndex(ri); rim.computeVertexNormals();
  return { mask, bowl, rim };
}

function buildPotholes(C, group) {
  if (!C.potS.length) return;
  const maskM = new THREE.MeshBasicMaterial({
    colorWrite: false, depthWrite: false, ...decalOpts,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  });
  const bowlM = new THREE.MeshStandardMaterial({
    vertexColors: true, color: 0x5a554e, map: getTex('grain'), roughness: 1, flatShading: true,   // faceted broken asphalt
    depthFunc: THREE.AlwaysDepth, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc,
    stencilZPass: THREE.ZeroStencilOp,         // clear the mark once drawn, so holes never share it
  });
  const rimM = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x4c4945, map: getTex('grain'), roughness: 1, ...decalOpts });
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  for (const p of C.potS) {
    const s = p.s + POT_A, off = -LANE + p.side * .9, f = frameAt(s), q = roadQuat(s);
    const { mask, bowl, rim } = potholeGeos(rand);
    for (const [geo, m, dy, order] of [[rim, rimM, DECAL, 0], [mask, maskM, DECAL, RENDER_MASK], [bowl, bowlM, 0, RENDER_BOWL]]) {
      const mesh = new THREE.Mesh(geo, m); mesh.quaternion.copy(q); mesh.position.copy(f.p).addScaledVector(f.left, off);
      mesh.position.y += dy; mesh.renderOrder = order; mesh.receiveShadow = true; group.add(mesh);
    }
  }
}
