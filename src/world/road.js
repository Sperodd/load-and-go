// Road surface: asphalt, shoulders/sidewalks and painted lane markings.
// Everything is a continuous ribbon that follows the centre line, so there
// are no seams or gaps; markings are separate decals.
// Mechanic surfaces (speed bumps, potholes, rough sections, crosswalks) are
// built by their own files in src/mechanics/ through the hooks used below.
import * as THREE from 'three';
import { getTex } from '../render/textures.js';
import '../render/envTextures.js';
import { ROAD_R, ROAD_S, buildStrip, frameAt } from './roadFrame.js';
import { VERGE } from './terrain.js';
import { asphaltHoles, markingCuts, buildRoadMechanics } from '../mechanics/index.js';

const R = ROAD_R, S = ROAD_S, RS = R + S;
const EXT0 = -60, EXT1 = 60;               // road continues past start / end
const DECAL = .008;                        // paint height above asphalt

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
  const TH = C.TH, RD = TH.road, s0 = EXT0, s1 = C.L + EXT1;
  const solids = [];                       // geometries that fallen items can land on
  const add = (geo, mat, { shadow = true, solid = false } = {}) => {
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = shadow; group.add(m);
    if (solid) solids.push(geo); return m;
  };

  // ---- asphalt (u spans the full width, 1 texture tile = 7.2 m along the road)
  //      Mechanics may cut pieces out of the ribbon and rebuild them (potholes).
  const asphaltM = RD.wet   // wet road: glossy, picks up the lights
    ? texMat(RD.tex, { color: RD.tint, roughness: .32, metalness: .15, envMapIntensity: 1.3 })
    : texMat(RD.tex, { color: RD.tint, roughness: .93, envMapIntensity: .45 });
  const asCol = o => ({ o, u: (o + R) / (2 * R) });
  const holes = asphaltHoles(C);
  for (const [a, b] of segments(s0, s1, holes.map(h => [h.s0, h.s1]))) {
    add(buildStrip([-R, -R / 2, 0, R / 2, R].map(asCol), a, b, { vScale: 2 * R }), asphaltM, { solid: true });
  }
  for (const h of holes) h.build({ add, asphaltM, asCol, buildStrip, R });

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

  // ---- shoulders: the theme picks the kind (content/themes/, road.shoulder)
  C.sidewalkH = 0;
  for (const sd of [-1, 1]) {
    const cols = (list) => (sd < 0 ? list.map(c => ({ ...c, o: -c.o })).reverse() : list);
    const SH = RD.shoulder;
    if (SH.kind === 'sidewalk') {
      const h = C.sidewalkH = .15;
      const curbM = texMat('concrete', { roughness: .85, side: THREE.DoubleSide });
      add(buildStrip([{ o: sd * R, dy: 0, u: 0 }, { o: sd * R, dy: h, u: .1 }], s0, s1, { vScale: 2 }), curbM);
      add(buildStrip(cols([{ o: R, dy: h, u: 0 }, { o: R + .2, dy: h, u: .2 }]), s0, s1, { vScale: 2 }), curbM, { solid: true });
      add(buildStrip(cols([{ o: R + .2, dy: h, u: 0 }, { o: RS, dy: h, u: (S - .2) / 2 }]), s0, s1, { vScale: 2 }), texMat('pavers', { roughness: .88, color: SH.tint ?? 0xffffff }), { solid: true });
      add(buildStrip([{ o: sd * RS, dy: h, u: 0 }, { o: sd * RS, dy: -.45, u: .3 }], s0, s1, { vScale: 2 }), curbM);
      verge(sd, RS, h - .03);
    } else if (SH.kind === 'flat') {
      add(buildStrip(cols([{ o: R, dy: -.015, u: 0 }, { o: RS, dy: -.06, u: S / 2 }]), s0, s1, { vScale: 2 }), texMat(SH.tex, { color: SH.tint ?? 0xffffff }), { solid: true });
      verge(sd, RS, -.06);
    } else if (SH.kind === 'snowbank') {
      const snowM = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: .85, map: getTex('grain') });
      add(buildStrip(cols([{ o: R, dy: 0, u: 0 }, { o: R + S * .55, dy: .03, u: .4 }]), s0, s1, { vScale: 3 }), snowM, { solid: true });
      // rounded snowbank ploughed to the side
      add(buildStrip(cols([0, .3, .45, .35, .12, -.1].map((dy, i) => ({ o: R + S * .55 + i * .34, dy, u: i * .2 }))), s0, s1, { vScale: 3 }), snowM, { solid: true });
      verge(sd, R + S * .55 + 5 * .34, -.1);
    }
  }

  // ---- intervals where markings stop (crosswalks, rough sections, bumps, ...)
  const cuts = markingCuts(C);

  // ---- lane markings: double yellow centre line, white edge lines
  const paintTex = getTex('paint');
  const yellowM = new THREE.MeshStandardMaterial({ color: 0xf2c230, map: paintTex, roughness: .6, ...decalOpts });
  const whiteM = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, map: paintTex, roughness: .6, ...decalOpts });
  const line = (o, w, segs, m) => { for (const [a, b] of segs) add(buildStrip([{ o: o - w / 2, dy: DECAL, u: 0 }, { o: o + w / 2, dy: DECAL, u: 1 }], a, b, { vScale: 3 }), m); };
  const cSegs = segments(s0, s1, cuts.centre), eSegs = segments(s0, s1, cuts.edge);
  line(-.13, .12, cSegs, yellowM); line(.13, .12, cSegs, yellowM);
  line(-(R - .25), .15, eSegs, whiteM); line(R - .25, .15, eSegs, whiteM);

  // ---- mechanic surfaces: speed bumps, rough sections, crosswalks, ...
  buildRoadMechanics(C, { add, texMat, buildStrip, frameAt, group, R, road: RD, DECAL, decalOpts, whiteM });

  return { solids };
}
