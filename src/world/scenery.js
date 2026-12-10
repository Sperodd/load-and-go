// Scenery beyond the road: start/finish gates, client houses, trees,
// buildings, rocks, distant mountains and clouds. What grows and stands here
// comes from the theme's `scenery` recipe (src/themes/).
import * as THREE from 'three';
import { V3 } from '../core/util.js';
import { mat, getTex, textTex } from '../render/textures.js';
import { ROAD_R, ROAD_S, frameAt, placeOnRoad } from './roadFrame.js';
import { broadleafGeo, coniferGeo, coniferSnowGeo, palmCrownGeo, palmTrunkGeo, rockGeo, cloudGeo, mountainRing } from './props.js';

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
  const house = (s, off, w, d, h, wallC, roofC, face) => {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, d), mat(wallC, .9)); wall.position.y = (h + 3) / 2 - 3; wall.castShadow = wall.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.08, h * .55, 4), mat(roofC, .8)); roof.rotation.y = Math.PI / 4; roof.position.y = h + h * .275; roof.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, .1), mat(0x5a3a22)); door.position.set(0, 1.05, d / 2 + .02);
    g.add(wall, roof, door); placeOnRoad(g, s, off, 0, face); group.add(g);
  };
  house(-4, RS + 7, 8, 7, 4.5, 0xf2e3c6, 0x8c3b2a, -Math.PI / 2);
  house(C.L + 2, -(RS + 7), 9, 8, 5, 0xfdf6e8, 0x2f6f9a, Math.PI / 2);

  // ---- scatter
  const crowns = [], rocks = [];
  const pick = list => list.length > 1 ? list[Math.floor(rng() * list.length)] : list[0];   // single choice uses no random number
  const addTree = (x, z, y, sc) => crowns.push([x, y, z, sc, rng()]);
  const N = Math.floor(C.L / 3);
  for (let i = 0; i < N * 2; i++) {
    const s = rng() * (C.L + 60) - 30, side = rng() < .5 ? 1 : -1;
    const dist = RS + 3 + Math.pow(rng(), 1.4) * 60;
    const f = frameAt(s); const x = f.p.x + f.left.x * side * dist, z = f.p.z + f.left.z * side * dist;
    if (nearRoad(x, z, RS + 2.5)) continue;
    const y = H(x, z);
    if (TH.sea && y < -.4) continue;
    if (SC.blocks && rng() < SC.blocks.chance && dist > 9) {
      if (s < 30 || s > C.L - 15) continue;
      const w = 6 + rng() * 9, d = 6 + rng() * 8, h = 6 + rng() * 20;
      if (nearRoad(x, z, RS + Math.max(w, d) * .7)) continue;
      const tx = getTex('windows').clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 4)));
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, d), new THREE.MeshStandardMaterial({ map: tx, color: pick(SC.blocks.colors), roughness: .85 }));
      m.position.set(x, y + (h + 3) / 2 - 3, z); m.rotation.y = Math.atan2(f.th.x, f.th.z); m.castShadow = m.receiveShadow = true; group.add(m);
      continue;
    }
    if (SC.houses && rng() < SC.houses.chance && dist > 10) {
      const hh = new THREE.Group(); const w = 5 + rng() * 3, d = 5 + rng() * 3, h = 3.5 + rng() * 1.5;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, d), mat(pick(SC.houses.walls), .9)); wall.position.y = (h + 3) / 2 - 3; wall.castShadow = wall.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.08, h * .6, 4), mat(pick(SC.houses.roofs), .8)); roof.rotation.y = Math.PI / 4; roof.position.y = h + h * .3; roof.castShadow = true;
      hh.add(wall, roof); hh.position.set(x, y, z); hh.rotation.y = rng() * 6; group.add(hh); continue;
    }
    if (rng() < SC.rocks.chance) { rocks.push([x, y, z, .5 + rng() * 1.4, rng()]); continue; }
    addTree(x, z, y, .7 + rng() * .7);
  }

  // ---- instanced trees (a few geometry variants each, coloured per instance)
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  const instanced = (geo, material, list, place, colorOf) => {
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((it, i) => { place(it); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (colorOf) m.setColorAt(i, colorOf(it)); });
    m.castShadow = true; m.receiveShadow = true; group.add(m); return m;
  };
  const leafM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true });
  const barkM = mat(0x5e4330, .95);
  const VARIANTS = 3;
  const byVariant = k => crowns.filter(c => Math.floor(c[4] * 97) % VARIANTS === k);
  const atBase = ([x, y, z, sc, r]) => { dummy.position.set(x, y - .05, z); dummy.rotation.set(0, r * 6.283, 0); dummy.scale.setScalar(sc); };
  const TR = SC.trees;
  if (TR.palm) {
    const lean = ([x, y, z, sc, r]) => { atBase([x, y, z, sc, r]); dummy.rotation.z = (r - .5) * .25; };
    instanced(palmTrunkGeo(), mat(0x8a6a48, .95), crowns, lean);
    const crown = ([x, y, z, sc, r]) => { lean([x, y, z, sc, r]); dummy.updateMatrix(); dummy.position.copy(new V3(.9, 5.5, 0).applyMatrix4(dummy.matrix)); };
    instanced(palmCrownGeo(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, side: THREE.DoubleSide, flatShading: true }), crowns, crown, c => col.set(TR.greens[Math.floor(c[4] * TR.greens.length)]));
  } else {
    const conifer = TR.coniferAbove < 1;                 // conifer trunks are shorter
    const trunkGeo = new THREE.CylinderGeometry(.14, .24, conifer ? 1.8 : 2.4, 6).translate(0, conifer ? .9 : 1.2, 0);
    instanced(trunkGeo, barkM, crowns, atBase);
    const greens = TR.broadleaf, conGreens = TR.conifer;
    for (let k = 0; k < VARIANTS; k++) {
      const list = byVariant(k);
      const isCon = c => c[4] > TR.coniferAbove;
      const broad = list.filter(c => !isCon(c)), con = list.filter(isCon);
      instanced(broadleafGeo(k + 1), leafM, broad, atBase, c => col.set(greens[Math.floor(c[4] * greens.length)]).offsetHSL(0, 0, (c[4] * 13 % 1 - .5) * .06));
      instanced(coniferGeo(k + 1), leafM, con, atBase, c => col.set(conGreens[Math.floor(c[4] * conGreens.length)]));
      if (TR.snowCaps) instanced(coniferSnowGeo(), mat(0xf6f9ff, .8), con, atBase);
    }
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
  const cloudM = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8a96a6, flatShading: true, fog: false, transparent: true, opacity: .95 });
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(cloudGeo(i * 31 + C.idx), cloudM), a = rng() * 6.283, r = 250 + rng() * 450;
    m.position.set(ctr.x + Math.cos(a) * r, 110 + rng() * 70, ctr.z + Math.sin(a) * r); m.rotation.y = rng() * 6;
    m.scale.setScalar(.8 + rng() * .8); sky(m);
  }
}
export const sceneryCenter = pts => new THREE.Box3().setFromPoints(pts).getCenter(new V3());
