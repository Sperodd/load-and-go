// Scenery beyond the road: start/finish gates, client houses, trees,
// buildings, rocks, distant mountains and clouds.
import * as THREE from 'three';
import { V3 } from '../core/util.js';
import { mat, getTex, textTex } from '../render/textures.js';
import { ROAD_R, ROAD_S, frameAt, placeOnRoad } from './roadFrame.js';
import { broadleafGeo, coniferGeo, coniferSnowGeo, palmCrownGeo, palmTrunkGeo, rockGeo, cloudGeo, mountainRing } from './props.js';

const RS = ROAD_R + ROAD_S;

export function buildScenery(C, group, rng) {
  const def = C.def, theme = def.theme, TH = C.TH;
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
  const addTree = (x, z, y, sc) => crowns.push([x, y, z, sc, rng()]);
  const N = Math.floor(C.L / 3);
  for (let i = 0; i < N * 2; i++) {
    const s = rng() * (C.L + 60) - 30, side = rng() < .5 ? 1 : -1;
    const dist = RS + 3 + Math.pow(rng(), 1.4) * 60;
    const f = frameAt(s); const x = f.p.x + f.left.x * side * dist, z = f.p.z + f.left.z * side * dist;
    if (nearRoad(x, z, RS + 2.5)) continue;
    const y = H(x, z);
    if (TH.sea && y < -.4) continue;
    if (theme === 'city' && rng() < .45 && dist > 9) {
      if (s < 30 || s > C.L - 15) continue;
      const w = 6 + rng() * 9, d = 6 + rng() * 8, h = 6 + rng() * 20;
      if (nearRoad(x, z, RS + Math.max(w, d) * .7)) continue;
      const tx = getTex('windows').clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 4)));
      const pal = [0xe8d7c0, 0xc9d6e3, 0xf0c9a8, 0xd9e4cf, 0xbfc6d1, 0xf3e1a6];
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, d), new THREE.MeshStandardMaterial({ map: tx, color: pal[Math.floor(rng() * pal.length)], roughness: .85 }));
      m.position.set(x, y + (h + 3) / 2 - 3, z); m.rotation.y = Math.atan2(f.th.x, f.th.z); m.castShadow = m.receiveShadow = true; group.add(m);
      continue;
    }
    if ((theme === 'hill' || theme === 'snow') && rng() < .08 && dist > 10) {
      const hh = new THREE.Group(); const w = 5 + rng() * 3, d = 5 + rng() * 3, h = 3.5 + rng() * 1.5;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, d), mat([0xf4ead5, 0xe9d3b5, 0xdfe7ee, 0xc9a27a][Math.floor(rng() * 4)], .9)); wall.position.y = (h + 3) / 2 - 3; wall.castShadow = wall.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.08, h * .6, 4), mat(theme === 'snow' ? 0xffffff : [0xa63d2a, 0x3a5f8a, 0x6b4a32][Math.floor(rng() * 3)], .8)); roof.rotation.y = Math.PI / 4; roof.position.y = h + h * .3; roof.castShadow = true;
      hh.add(wall, roof); hh.position.set(x, y, z); hh.rotation.y = rng() * 6; group.add(hh); continue;
    }
    if (rng() < (theme === 'coast' ? .3 : .07)) { rocks.push([x, y, z, .5 + rng() * 1.4, rng()]); continue; }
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
  if (theme === 'coast') {
    const lean = ([x, y, z, sc, r]) => { atBase([x, y, z, sc, r]); dummy.rotation.z = (r - .5) * .25; };
    instanced(palmTrunkGeo(), mat(0x8a6a48, .95), crowns, lean);
    const crown = ([x, y, z, sc, r]) => { lean([x, y, z, sc, r]); dummy.updateMatrix(); dummy.position.copy(new V3(.9, 5.5, 0).applyMatrix4(dummy.matrix)); };
    const palmGreens = [0x3f9a3a, 0x58ad45, 0x4c8f34];
    instanced(palmCrownGeo(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, side: THREE.DoubleSide, flatShading: true }), crowns, crown, c => col.set(palmGreens[Math.floor(c[4] * 3)]));
  } else {
    const conifer = theme === 'snow' || theme === 'hill';
    const trunkGeo = new THREE.CylinderGeometry(.14, .24, conifer ? 1.8 : 2.4, 6).translate(0, conifer ? .9 : 1.2, 0);
    instanced(trunkGeo, barkM, crowns, atBase);
    const greens = theme === 'snow' ? [0x2d5a3e, 0x274f37, 0x335f45] : [0x4c9a3e, 0x5fae48, 0x3f8a33, 0x77b84a, 0x4b8f5a];
    const conGreens = [0x2f6b3c, 0x3a7a42, 0x285e36];
    for (let k = 0; k < VARIANTS; k++) {
      const list = byVariant(k);
      // hill mixes broadleaf and conifers; snow is all conifers
      const isCon = c => theme === 'snow' || (theme === 'hill' && c[4] > .62);
      const broad = list.filter(c => !isCon(c)), con = list.filter(isCon);
      instanced(broadleafGeo(k + 1), leafM, broad, atBase, c => col.set(greens[Math.floor(c[4] * greens.length)]).offsetHSL(0, 0, (c[4] * 13 % 1 - .5) * .06));
      instanced(coniferGeo(k + 1), leafM, con, atBase, c => col.set(theme === 'snow' ? greens[Math.floor(c[4] * 3)] : conGreens[Math.floor(c[4] * 3)]));
      if (theme === 'snow') instanced(coniferSnowGeo(), mat(0xf6f9ff, .8), con, atBase);
    }
  }
  instanced(rockGeo(3), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, flatShading: true }), rocks,
    ([x, y, z, sc, r]) => { dummy.position.set(x, y + sc * .2, z); dummy.rotation.set(0, r * 6.283, (r - .5) * .4); dummy.scale.set(sc * (1 + r * .5), sc, sc); },
    ([, , , , r]) => col.set(theme === 'snow' ? 0x7f858e : theme === 'coast' ? 0x9a938a : 0x8a857a).offsetHSL(0, 0, (r - .5) * .1));

  // ---- distant mountain ranges (two layers for depth) & clouds
  const ctr = C.center;
  const ranges = {
    city: { foot: 0x3f7a4a, rock: 0x6f7a7a, snow: 0xf4f7fb },
    hill: { foot: 0x3f7f3e, rock: 0x6f756c, snow: 0xf4f7fb },
    coast: { foot: 0x5d8a5a, rock: 0x8a8274, snow: 0xe8eef2 },
    snow: { foot: 0x9aa7b4, rock: 0x7e8794, snow: 0xf6f9fc },
  }[theme];
  const sky = o => { o.userData.noOcclude = true; group.add(o); };
  sky(mountainRing({ center: ctr, radius: 820, depth: 320, height: theme === 'coast' ? 120 : 210, seed: 3 + C.idx, cols: ranges, haze: TH.bot, hazeAmt: .4, snowLine: theme === 'snow' ? .3 : .55 }));
  if (theme !== 'coast') sky(mountainRing({ center: ctr, radius: 560, depth: 200, height: theme === 'snow' ? 110 : 70, seed: 11 + C.idx, cols: ranges, haze: TH.bot, hazeAmt: .22, snowLine: theme === 'snow' ? .25 : 2 }));
  const cloudM = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8a96a6, flatShading: true, fog: false, transparent: true, opacity: .95 });
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(cloudGeo(i * 31 + C.idx), cloudM), a = rng() * 6.283, r = 250 + rng() * 450;
    m.position.set(ctr.x + Math.cos(a) * r, 110 + rng() * 70, ctr.z + Math.sin(a) * r); m.rotation.y = rng() * 6;
    m.scale.setScalar(.8 + rng() * .8); sky(m);
  }
}
export const sceneryCenter = pts => new THREE.Box3().setFromPoints(pts).getCenter(new V3());
