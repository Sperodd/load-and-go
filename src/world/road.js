// Road surface: asphalt, shoulders/sidewalks, painted markings, crosswalks,
// speed bumps, potholes and broken-asphalt sections.
// Everything is a continuous ribbon that follows the centre line, so there
// are no seams or gaps; markings are separate decals that stop cleanly at
// crosswalks and rough sections.
import * as THREE from 'three';
import { getTex } from '../render/textures.js';
import '../render/envTextures.js';
import { ROAD_R, ROAD_S, LANE, BUMP_LEN, BUMP_H, POT_LEN, POT_D, POT_W, buildStrip } from './roadFrame.js';
import { VERGE } from './terrain.js';

const R = ROAD_R, S = ROAD_S, RS = R + S;
const EXT0 = -60, EXT1 = 60;               // road continues past start / end
const DECAL = .008;                        // paint height above asphalt
const CROSS_LEN = 4;                       // crosswalk length along the road (m)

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
  //      Potholes are dug into the asphalt itself: the ribbon is split around
  //      each one and that short piece is rebuilt as a dense, dipped patch.
  const asphaltM = texMat(TH.road.tex, { color: TH.road.tint, roughness: .93, envMapIntensity: .45 });
  const asCol = o => ({ o, u: (o + R) / (2 * R) });
  const pots = C.potS.map((p, i) => potholeShape(p, i));
  for (const [a, b] of segments(s0, s1, pots.map(h => [h.s0, h.s1]))) {
    add(buildStrip([-R, -R / 2, 0, R / 2, R].map(asCol), a, b, { vScale: 2 * R }), asphaltM, { solid: true });
  }
  const potholeM = asphaltM.clone(); potholeM.vertexColors = true;
  for (const h of pots) {
    const cols = potholeColumns(h, R).map(o => ({ ...asCol(o), dy: h.dy, c: h.col }));
    add(buildStrip(cols, h.s0, h.s1, { ds: POT_STEP, vScale: 2 * R }), potholeM, { solid: true });
  }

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
  //      (vertex shade: darker at the foot, bright on the crest, so the hump reads as 3D)
  const bumpM = texMat('bumpPaint', { roughness: .7, vertexColors: true });
  const shade = new THREE.Color();
  for (const b of C.bumpS) {
    const k = s => (1 - Math.cos(2 * Math.PI * (s - b) / BUMP_LEN)) / 2;
    const hump = s => BUMP_H * k(s) + .003;
    const c = s => shade.setScalar(.5 + .55 * Math.sqrt(k(s))), cEnd = s => shade.setScalar(.5);
    const cols = [{ o: -R + .05, dy: 0, u: 0, c: cEnd }, { o: -R + .2, dy: hump, u: .15, c }, { o: R - .2, dy: hump, u: (2 * R - .25) / 1.4, c }, { o: R - .05, dy: 0, u: (2 * R - .1) / 1.4, c: cEnd }];
    const m = add(buildStrip(cols, b, b + BUMP_LEN, { ds: BUMP_LEN / 12, vScale: BUMP_LEN, vOffset: b }), bumpM);
    m.castShadow = true;
  }

  // ---- rough sections: broken asphalt patches over the full width
  const dirtM = texMat(style === 'snow' ? 'snowRough' : 'dirtRoad', { transparent: true, depthWrite: false, roughness: 1, ...decalOpts });
  for (const [a, b] of roughS) add(buildStrip([{ o: -R - .05, dy: DECAL * .5, u: 0 }, { o: R + .05, dy: DECAL * .5, u: 2 * R / 5 }], a - 2, b + 2, { vScale: 5 }), dirtM);

  return { solids };
}

// ---------------------------------------------------------------- potholes
// A pothole is a real dip in the asphalt mesh: steep, ragged walls down to
// an uneven floor, with a ring of lighter broken asphalt around the opening
// and a dark floor (vertex colours on the asphalt texture). It sits in one
// wheel path and is as deep as the dip the wheel feels (POT_D).
const POT_STEP = .03;                      // patch grid spacing (m)
const POT_MARGIN = .45;                    // patch extends this far past the hole (m)
const RIM = 1.55;                          // broken-asphalt ring, as a multiple of the hole radius
const WALL = .22;                           // wall width, as a fraction of the hole radius
const COL_RIM = 2.1, COL_LIP = .85, COL_FLOOR = .3;   // brightness relative to the asphalt

const smooth = t => t * t * (3 - 2 * t);

function potholeShape(p, i) {
  const A = POT_LEN / 2, B = POT_W / 2, cs = p.s + A, co = -LANE + p.side * .9;
  // ragged outline: a few low harmonics, different for every hole
  const ph = [1.3 + i * 2.1, 4.1 + i * 1.7, .7 + i * 3.3];
  const edge = th => 1 + .11 * Math.sin(3 * th + ph[0]) + .07 * Math.sin(5 * th + ph[1]) + .04 * Math.sin(8 * th + ph[2]);
  // r < 1 inside the hole, 1..RIM on the broken rim
  const rAt = (s, o) => { const x = (s - cs) / A, y = (o - co) / B; return Math.hypot(x, y) / edge(Math.atan2(y, x)); };
  const dy = (s, f, o) => {
    const r = rAt(s, o); if (r >= 1) return 0;
    const wall = smooth(Math.min(1, (1 - r) / WALL));
    const bumpy = 1 - .08 * (Math.sin(s * 23 + o * 7 + i) * Math.sin(o * 19 - s * 5) + 1) / 2;
    return -POT_D * wall * bumpy;
  };
  const c = new THREE.Color();
  const col = (s, f, o) => {
    const r = rAt(s, o);
    if (r >= RIM) return c.setScalar(1);
    if (r >= 1) return c.setScalar(1 + (COL_RIM - 1) * smooth((RIM - r) / (RIM - 1)));
    const t = smooth(Math.min(1, (1 - r) / WALL));
    return c.setScalar(COL_LIP + (COL_FLOOR - COL_LIP) * t);
  };
  const reach = (1 + .22) * RIM;           // max radius incl. outline wobble
  return { s0: cs - A * reach - POT_MARGIN / 2, s1: cs + A * reach + POT_MARGIN / 2, co, half: B * reach + POT_MARGIN / 2, dy, col };
}

/** Lateral columns for a pothole patch: dense around the hole, sparse elsewhere. */
function potholeColumns(h, R) {
  const lo = Math.max(-R + .05, h.co - h.half), hi = Math.min(R - .05, h.co + h.half);
  const n = Math.ceil((hi - lo) / POT_STEP), out = [-R];
  for (let k = 0; k <= n; k++) out.push(lo + (hi - lo) * k / n);
  out.push(R);
  return [...new Set(out)].sort((a, b) => a - b);
}
