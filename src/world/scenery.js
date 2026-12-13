// Scenery beyond the road: start/finish gates, client houses, trees,
// buildings, rocks, distant mountains and clouds. What grows and stands here
// comes from the theme's `scenery` recipe (content/themes/).
import * as THREE from 'three';
import { V3, rngOf } from '../core/util.js';
import { mat, getTex, textTex } from '../render/textures.js';
import { ROAD_R, ROAD_S, frameAt, placeOnRoad } from './roadFrame.js';
import { LANDMARKS as TOWN, shopHouse } from './landmarks.js';
import { MORE_LANDMARKS, glassTower, neonTower } from './landmarksMore.js';
import { KIT_LANDMARKS } from './landmarksKit.js';
import { CONTENT } from '../data/content.js';
import { jsonLandmark } from './kitModel.js';
import { SCATTER } from './sceneryProps.js';
import { Occupancy, placeSets } from './placement.js';
import { gfx, thin } from '../systems/graphics.js';

const LANDMARKS = { ...TOWN, ...MORE_LANDMARKS, ...KIT_LANDMARKS };
for (const [k, d] of Object.entries(CONTENT.landmarks)) LANDMARKS[k] = jsonLandmark(d);   // content/landmarks/<kind>.json
import { broadleafGeo, broadleafTrunkGeo, coniferGeo, coniferSnowGeo, palmCrownGeo, palmTrunkGeo, PALM_H, PALM_BEND, bushGeo, fernGeo, grassTuftGeo, rockGeo, cloudGeo, mountainRing, fruitGeo } from './props.js';

const RS = ROAD_R + ROAD_S;

export function buildScenery(C, group, rng) {
  const def = C.def, TH = C.TH, SC = TH.scenery;
  const H = (x, z) => C.heightAt(x, z), nearRoad = (x, z, d) => C.roadDistAt(x, z) < d;

  // ---- start / finish gates
  const gate = (s, text, color) => {
    const g = new THREE.Group(); const pm = mat(0x2c3656, .6);
    for (const sd of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.35, 6, .35), pm); p.position.set(sd * (ROAD_R + .8), 3, 0); p.castShadow = true; g.add(p); }
    const ban = new THREE.Mesh(new THREE.BoxGeometry(ROAD_R * 2 + 2, 1.4, .2), new THREE.MeshStandardMaterial({ map: textTex([text], color, '#fff', 1024, 160, 'bold 100px sans-serif') }));
    ban.position.y = 5.6; ban.castShadow = true; g.add(ban); placeOnRoad(g, s, 0); group.add(g);
  };
  gate(-22, 'LOAD & GO  출발', '#ff8a1f'); gate(C.L + 4, '🏁 도착 · ' + def.title, '#2c9a5a');

  // ---- client houses at start & end
  const occ = new Occupancy();   // ground already taken (world/placement.js)
  const house = (s, off, w, d, h, wallC, roofC, face) => {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, d), mat(wallC, .9)); wall.position.y = (h + 3) / 2 - 3; wall.castShadow = wall.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.08, h * .55, 4), mat(roofC, .8)); roof.rotation.y = Math.PI / 4; roof.position.y = h + h * .275; roof.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, .1), mat(0x5a3a22)); door.position.set(0, 1.05, d / 2 + .02);
    g.add(wall, roof, door); placeOnRoad(g, s, off, 0, face); group.add(g); occ.add(g.position.x, g.position.z, w / 2 + .6, d / 2 + .6, g.rotation.y);
  };
  house(-4, RS + 7, 8, 7, 4.5, 0xf2e3c6, 0x8c3b2a, -Math.PI / 2);
  const LM = SC.landmarks || [];
  if (!LM.some(l => l.at === 'finish')) house(C.L + 2, -(RS + 7), 9, 8, 5, 0xfdf6e8, 0x2f6f9a, Math.PI / 2);

  // ---- landmarks from the theme (src/world/landmarks.js), facing the road; scatter keeps clear of them
  //   { kind, at: 0..1 along the route | 'finish' (replaces the client house), side: 1 left / -1 right, dist: m beyond the shoulder, clear: m }
  const clear = [...(C.keepOut || [])];   // mechanics' keep-out circles (rail tracks, ...) + landmarks below
  for (const l of LM) {
    const g = LANDMARKS[l.kind](l), s = l.at === 'finish' ? C.L + 2 : l.at * C.L, side = l.at === 'finish' ? -1 : l.side;
    placeOnRoad(g, s, side * (RS + l.dist), 0, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    if (l.y != null) g.position.y = l.y;
    group.add(g); if (g.userData.update) (C.anims ||= []).push(g.userData.update);
    if (l.size) occ.add(g.position.x + Math.sin(g.rotation.y) * (l.size[2] ?? 0), g.position.z + Math.cos(g.rotation.y) * (l.size[2] ?? 0), l.size[0] / 2, l.size[1] / 2, g.rotation.y);
    else { clear.push([g.position.x, g.position.z, l.clear ?? 12]); occ.add(g.position.x, g.position.z, (l.clear ?? 12) * .75, undefined, g.rotation.y); }
  }
  for (const [x, z, r] of C.keepOut || []) occ.add(x, z, r * .9);
  placeSets(C, group, occ);
  const inClear = (x, z) => clear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);

  // ---- scatter
  const crowns = [], rocks = [], spots = {};   // spots: scattered props by kind (theme scenery.props)
  const pick = list => list.length > 1 ? list[Math.floor(rng() * list.length)] : list[0];   // single choice uses no random number
  /** Take the ground for something that was just drawn, or refuse if it would overlap (the random numbers are used either way). */
  const claim = (x, z, hx, hz, ry = 0, gap = .4) => { const ok = occ.free(x, z, hx, hz, ry, gap); if (ok) occ.add(x, z, hx, hz, ry); return ok; };
  const [stemR, crownR] = SC.trees.palm ? [1, 3.3] : [1.5, 2.2];   // × size: neighbouring crowns may touch, but a crown stays clear of everything else
  const addTree = (x, z, y, sc) => {
    const t = [x, y, z, sc, rng()];
    if (!occ.free(x, z, crownR * sc, undefined, 0, .1, 'tree') || !occ.free(x, z, stemR * sc, undefined, 0, .2)) return;
    occ.add(x, z, stemR * sc, undefined, 0, 'tree'); crowns.push(t);
  };
  const N = Math.floor(C.L / 3);
  for (let i = 0; i < N * 2; i++) {
    const s = rng() * (C.L + 60) - 30, side = rng() < .5 ? 1 : -1;
    const dist = RS + 3 + Math.pow(rng(), 1.4) * 60;
    const f = frameAt(s); const x = f.p.x + f.left.x * side * dist, z = f.p.z + f.left.z * side * dist;
    if (nearRoad(x, z, RS + 2.5)) continue;
    const y = H(x, z);
    if (TH.sea && y < -.4) continue;
    if (clear.length && inClear(x, z)) continue;
    if (SC.blocks && rng() < SC.blocks.chance && dist > 9) {
      if (s < 30 || s > C.L - 15) continue;
      const w = 6 + rng() * 9, d = 6 + rng() * 8, h = 6 + rng() * 20;
      if (nearRoad(x, z, RS + Math.max(w, d) * .7)) continue;
      const face = Math.atan2(f.th.x, f.th.z) + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
      if (SC.blocks.style === 'shops') {                 // shop houses, front to the road
        const seed = Math.floor(rng() * 1e6); if (!claim(x, z, w / 2 + .3, d / 2 + .9, face)) continue;
        const g = shopHouse({ w, d, h: Math.min(h, SC.blocks.maxH ?? 14), seed, walls: SC.blocks.colors, awnings: SC.blocks.awnings });
        g.position.set(x, y, z); g.rotation.y = face; group.add(g);
        continue;
      }
      if (SC.blocks.style === 'glass' || SC.blocks.style === 'neon') {   // glass towers (night: lit windows, neon signs)
        const seed = Math.floor(rng() * 1e6), hh = h * (SC.blocks.tall ?? 1.6), neon = SC.blocks.style === 'neon' && seed % 3 === 0;
        if (!claim(x, z, (neon ? Math.max(w, 11) : w) / 2 + .8, (neon ? Math.max(d, 11) : d) / 2 + .8, face)) continue;
        const g = neon ? neonTower({ h: hh, seed }) : glassTower({ h: hh, w, d, seed: seed % 7, lit: TH.night ? .45 : .12 });
        g.position.set(x, y, z); g.rotation.y = face; group.add(g);
        continue;
      }
      const wallC = pick(SC.blocks.colors); if (!claim(x, z, w / 2 + .4, d / 2 + .4, face)) continue;
      const tx = getTex('windows').clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 4)));
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, d), new THREE.MeshStandardMaterial({ map: tx, color: wallC, roughness: .85 }));
      m.position.set(x, y + (h + 3) / 2 - 3, z); m.rotation.y = face; m.castShadow = m.receiveShadow = true; group.add(m);
      if (SC.blocks.trim) {                              // roof edge, stair house on the roof, darker ground floor
        for (const [c, bw, bh, bd, by, bz] of [[0xf2f0ea, w + .5, .45, d + .5, h + .1, 0], [0xb9bdc2, Math.min(3, w * .4), 2, Math.min(3, d * .4), h + 1.2, -d * .15], [0x5c636b, w + .12, 2.9, d + .12, 1.4, 0], [0xf2f0ea, 2.8, .25, 1.4, 2.7, d / 2 + .6], [0x9fc4d6, 1.9, 2.3, .1, 1.2, d / 2 + .1]]) {
          const t = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat(c, .85)); t.position.set(x + Math.sin(face) * bz, y + by, z + Math.cos(face) * bz); t.rotation.y = face; t.castShadow = t.receiveShadow = true; group.add(t);
        }
      }
      continue;
    }
    if (SC.houses && rng() < SC.houses.chance && dist > 10) {
      const hh = new THREE.Group(); const w = 5 + rng() * 3, d = 5 + rng() * 3, h = 3.5 + rng() * 1.5;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, d), mat(pick(SC.houses.walls), .9)); wall.position.y = (h + 3) / 2 - 3; wall.castShadow = wall.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.08, h * .6, 4), mat(pick(SC.houses.roofs), .8)); roof.rotation.y = Math.PI / 4; roof.position.y = h + h * .3; roof.castShadow = true;
      hh.add(wall, roof); hh.position.set(x, y, z); hh.rotation.y = rng() * 6; if (claim(x, z, w / 2 + .6, d / 2 + .6, hh.rotation.y)) group.add(hh); continue;
    }
    if (rng() < SC.rocks.chance) { const k = [x, y, z, .5 + rng() * 1.4, rng()]; if (claim(x, z, k[3] * 1.1)) rocks.push(k); continue; }
    if (SC.props) {                                       // only themes with props draw these random numbers
      const p = SC.props.find(pp => rng() < pp.chance && (!pp.near || dist < pp.near) && (!pp.far || dist > pp.far));
      if (p) {
        const q = [x, y, z, rng(), Math.atan2(f.th.x, f.th.z)], [hx, hz] = SCATTER[p.kind]?.foot || [.8, .8];
        if (claim(x, z, hx, hz, q[4])) (spots[p.kind] ||= []).push(q);
        continue;
      }
    }
    if (SC.trees.chance != null && rng() > SC.trees.chance) continue;
    addTree(x, z, y, .7 + rng() * .7);
  }

  // ---- instanced trees (a few geometry variants each, coloured per instance)
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  // graphics preset: fewer trees, rocks and props on low / medium (each tree keeps its trunk and crown together)
  crowns.splice(0, crowns.length, ...thin(crowns)); rocks.splice(0, rocks.length, ...thin(rocks));
  for (const k in spots) spots[k] = thin(spots[k]);
  const instanced = (geo, material, list, place, colorOf) => {
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((it, i) => { place(it); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (colorOf) m.setColorAt(i, colorOf(it)); });
    m.castShadow = true; m.receiveShadow = true; group.add(m); return m;
  };
  // vegetation geometry carries a shade in its vertex colours; the instance colour adds the theme's green
  const leafM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true, vertexColors: true });
  const frondM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, side: THREE.DoubleSide, flatShading: true, vertexColors: true });
  const barkM = mat(0x5e4330, .95);
  const VARIANTS = 3;
  const variantOf = c => Math.floor(c[4] * 97) % VARIANTS;
  const byVariant = (k, list = crowns) => list.filter(c => variantOf(c) === k);
  const atBase = ([x, y, z, sc, r]) => { dummy.position.set(x, y - .05, z); dummy.rotation.set(0, r * 6.283, 0); dummy.scale.setScalar(sc); };
  const TR = SC.trees, r2 = rngOf(C.idx * 7919 + 13);   // own random stream: extra greenery does not move the trees above
  if (TR.palm) {
    // clumps: some palms get one or two smaller neighbours leaning away from them
    for (const [x, y, z, sc] of crowns.slice()) {
      if (r2() > TR.clump) continue;
      for (let n = 1 + (r2() < .4 ? 1 : 0); n > 0; n--) {
        const a = r2() * 6.283, d = 1.3 + r2() * 1.4, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
        if (nearRoad(px, pz, RS + 2.5)) continue;
        const py = H(px, pz); if (TH.sea && py < -.4) continue;
        if (!occ.free(px, pz, .3, .3, 0, 0)) continue;
        crowns.push([px, py, pz, sc * (.6 + r2() * .3), r2()]);
      }
    }
    const lean = ([x, y, z, sc, r]) => { atBase([x, y, z, sc, r]); dummy.rotation.z = (r - .5) * .3; };
    const crown = c => { lean(c); dummy.updateMatrix(); dummy.position.copy(new V3(PALM_BEND, PALM_H, 0).applyMatrix4(dummy.matrix)); };
    instanced(palmTrunkGeo(), new THREE.MeshStandardMaterial({ color: 0x8f7354, roughness: .95, vertexColors: true }), crowns, lean, c => col.setScalar(.88 + c[4] * .2));
    for (let k = 0; k < VARIANTS; k++) {
      const list = byVariant(k), geo = palmCrownGeo(k + 1);
      instanced(geo.leaves, frondM, list, crown, c => col.set(TR.greens[Math.floor(c[4] * TR.greens.length)]).offsetHSL(0, 0, (c[4] * 17 % 1 - .5) * .08));
      instanced(geo.extras, new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, flatShading: true, vertexColors: true }), list, crown);
    }
  } else {
    // each tree gets the trunk of its own kind: a mixed forest (orchard, hill, temple…) used to give
    // every tree the short bare conifer trunk, leaving the broadleaf crowns floating above it
    const isCon = c => c[4] > TR.coniferAbove;
    instanced(new THREE.CylinderGeometry(.14, .24, 1.8, 6).translate(0, .9, 0), barkM, crowns.filter(isCon), atBase);
    instanced(broadleafTrunkGeo(2.4), barkM, crowns.filter(c => !isCon(c)), atBase);
    const greens = TR.broadleaf, conGreens = TR.conifer;
    for (let k = 0; k < VARIANTS; k++) {
      const list = byVariant(k);
      const broad = list.filter(c => !isCon(c)), con = list.filter(isCon);
      instanced(broadleafGeo(k + 1), leafM, broad, atBase, c => col.set(greens[Math.floor(c[4] * greens.length)]).offsetHSL(0, 0, (c[4] * 13 % 1 - .5) * .06));
      if (TR.fruit) instanced(fruitGeo(k + 1), mat(0xffffff, .5), broad, atBase, c => col.set(TR.fruit[Math.floor(c[4] * 7 % 1 * TR.fruit.length)]));
      instanced(coniferGeo(k + 1), leafM, con, atBase, c => col.set(conGreens[Math.floor(c[4] * conGreens.length)]));
      if (TR.snowCaps) instanced(coniferSnowGeo(), mat(0xf6f9ff, .8), con, atBase);
    }
  }
  // ---- undergrowth: bushes / ferns at tree feet and along the verge, beach grass on sand
  const SH = gfx().shrubs ? SC.shrubs : null;   // no undergrowth on the low preset
  if (SH) {
    const spots = [];
    for (const [x, y, z, sc] of crowns) if (r2() < SH.atTrees) { const a = r2() * 6.283, d = .9 + r2() * 1.3; spots.push([x + Math.cos(a) * d, z + Math.sin(a) * d, sc * (.7 + r2() * .5)]); }
    for (let i = Math.floor(C.L / 3 * SH.density); i > 0; i--) {
      const s = r2() * (C.L + 60) - 30, side = r2() < .5 ? 1 : -1, dist = RS + 2.2 + Math.pow(r2(), 1.6) * 45, f = frameAt(s);
      spots.push([f.p.x + f.left.x * side * dist, f.p.z + f.left.z * side * dist, .6 + r2() * .7]);
    }
    const ok = thin(spots).filter(([x, z, sc]) => !nearRoad(x, z, RS + 1.8) && occ.free(x, z, sc * 1.25, undefined, 0, 0, 'tree') && occ.free(x, z, sc * .4, undefined, 0, 0)).map(([x, z, sc]) => { const y = H(x, z); return [x, y, z, sc, r2()]; }).filter(c => !(TH.sea && c[1] < -.6));   // the sea is at -0.7
    const geoOf = k => SH.kind === 'fern' ? fernGeo(k + 1) : bushGeo(k + 1), M = SH.kind === 'fern' ? frondM : leafM;
    for (let k = 0; k < VARIANTS; k++) instanced(geoOf(k), M, byVariant(k, ok), atBase, c => col.set(SH.greens[Math.floor(c[4] * SH.greens.length)]).offsetHSL(0, 0, (c[4] * 11 % 1 - .5) * .1));
    if (SH.grass) {
      const tufts = [];
      for (let i = Math.floor(C.L / 1.5); i > 0; i--) {
        const s = r2() * (C.L + 40) - 20, side = r2() < .5 ? 1 : -1, dist = RS + 1.6 + Math.pow(r2(), 1.3) * 30, f = frameAt(s);
        const x = f.p.x + f.left.x * side * dist, z = f.p.z + f.left.z * side * dist;
        if (nearRoad(x, z, RS + 1.2)) continue;
        const y = H(x, z); if ((TH.sea && y < -.6) || !occ.free(x, z, .25, .25, 0, 0)) continue;
        tufts.push([x, y, z, .8 + r2() * .8, r2()]);
      }
      instanced(grassTuftGeo(1), frondM, thin(tufts), atBase, c => col.set(SH.grass).offsetHSL(0, 0, (c[4] - .5) * .12));
    }
  }

  // ---- scattered props (bales, tea rows, cacti, rock spires, ...)
  for (let [kind, list] of Object.entries(spots)) {
    const K = SCATTER[kind]; if (!K) { console.warn('unknown scenery prop', kind); continue; }
    if (K.rows) list = list.flatMap(([x, , z, r, h]) => Array.from({ length: K.rows }, (_, k) => {   // a field of parallel rows
      const o = (k - (K.rows - 1) / 2) * K.gap, xx = x + Math.cos(h) * o, zz = z - Math.sin(h) * o;
      return nearRoad(xx, zz, RS + 2) ? null : [xx, H(xx, zz), zz, (r + k * .37) % 1, h];
    }).filter(Boolean));
    instanced(K.geo(), K.mat(), list, sp => K.place(dummy, sp), K.color ? sp => K.color(sp, SC) : null);
  }

  instanced(rockGeo(3), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, flatShading: true }), rocks,
    ([x, y, z, sc, r]) => { dummy.position.set(x, y + sc * .2, z); dummy.rotation.set(0, r * 6.283, (r - .5) * .4); dummy.scale.set(sc * (1 + r * .5), sc, sc); },
    ([, , , , r]) => col.set(SC.rocks.color).offsetHSL(0, 0, (r - .5) * .1));

  // ---- distant mountain ranges (two layers for depth) & clouds
  const ctr = C.center;
  const MT = SC.mountains, ranges = MT.cols;
  const sky = o => { o.userData.noOcclude = true; group.add(o); };
  sky(mountainRing({ center: ctr, radius: 820, depth: 320, height: MT.far.height, seed: 3 + C.idx, cols: ranges, haze: TH.bot, hazeAmt: .4, snowLine: MT.far.snowLine }));
  if (MT.near) sky(mountainRing({ center: ctr, radius: 560, depth: 200, height: MT.near.height, seed: 11 + C.idx, cols: ranges, haze: TH.bot, hazeAmt: .22, snowLine: MT.near.snowLine }));
  // daytime clouds glow white; at night they are dim blue-grey, picked out only by the moonlight
  const cloudM = new THREE.MeshLambertMaterial({ color: TH.night ? 0x5a6680 : 0xffffff, emissive: TH.night ? 0x141a28 : 0x8a96a6, flatShading: true, fog: false, transparent: true, opacity: .95 });
  for (let i = 0; i < gfx().clouds; i++) {
    const m = new THREE.Mesh(cloudGeo(i * 31 + C.idx), cloudM), a = rng() * 6.283, r = 250 + rng() * 450;
    m.position.set(ctr.x + Math.cos(a) * r, 110 + rng() * 70, ctr.z + Math.sin(a) * r); m.rotation.y = rng() * 6;
    m.scale.setScalar(.8 + rng() * .8); sky(m);
  }
}
export const sceneryCenter = pts => new THREE.Box3().setFromPoints(pts).getCenter(new V3());
