// Scenery beyond the road: start/finish gates, client houses, trees,
// buildings, rocks, distant mountains and clouds.
import * as THREE from 'three';
import { V3 } from '../core/util.js';
import { mat, getTex, textTex } from '../render/textures.js';
import { ROAD_R, ROAD_S, frameAt, placeOnRoad } from './roadFrame.js';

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
  const trunks = [], crowns = [], caps = [];
  const addTree = (x, z, y, sc) => { trunks.push([x, y, z, sc]); crowns.push([x, y, z, sc, rng()]); if (theme === 'snow') caps.push([x, y, z, sc]); };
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
    if (theme === 'coast' && rng() < .3) {
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(.6 + rng() * 1.6, 0), mat(0x8d8a84, .95)); r.position.set(x, y + .2, z); r.rotation.set(rng() * 3, rng() * 3, 0); r.castShadow = true; group.add(r); continue;
    }
    addTree(x, z, y, .7 + rng() * .7);
  }

  // ---- instanced trees
  const dummy = new THREE.Object3D();
  const th = theme === 'coast' ? 5 : 2.2;
  const trunkGeo = new THREE.CylinderGeometry(.18, .28, th, 6);
  const crownGeo = theme === 'snow' ? new THREE.ConeGeometry(1.9, 5, 7) : theme === 'coast' ? new THREE.ConeGeometry(2.4, 1.2, 7) : new THREE.IcosahedronGeometry(2, 0);
  const tI = new THREE.InstancedMesh(trunkGeo, mat(0x6b4a2f, .9), trunks.length);
  const cI = new THREE.InstancedMesh(crownGeo, mat(0xffffff, .85), crowns.length);
  const greens = theme === 'snow' ? [0x2f5a3c, 0x2a4f37, 0x365f44] : [0x4c9a3e, 0x5fae48, 0x3f8a33, 0x77b84a, 0x4b8f5a];
  trunks.forEach(([x, y, z, sc], i) => { dummy.position.set(x, y + th / 2 * sc, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(sc); dummy.updateMatrix(); tI.setMatrixAt(i, dummy.matrix); });
  const col = new THREE.Color();
  crowns.forEach(([x, y, z, sc, r], i) => {
    const cy = theme === 'snow' ? th * sc + 2.2 * sc : theme === 'coast' ? th * sc + .3 : th * sc + 1.3 * sc;
    dummy.position.set(x, y + cy, z); dummy.rotation.set(0, r * 6, 0); dummy.scale.setScalar(sc); dummy.updateMatrix(); cI.setMatrixAt(i, dummy.matrix);
    cI.setColorAt(i, col.set(greens[Math.floor(r * greens.length)]));
  });
  tI.castShadow = cI.castShadow = true; group.add(tI, cI);
  if (caps.length) {
    const kI = new THREE.InstancedMesh(new THREE.ConeGeometry(1.1, 2.2, 7), mat(0xffffff, .9), caps.length);
    caps.forEach(([x, y, z, sc], i) => { dummy.position.set(x, y + th * sc + 3.6 * sc, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(sc); dummy.updateMatrix(); kI.setMatrixAt(i, dummy.matrix); });
    group.add(kI);
  }

  // ---- distant mountains & clouds
  const ctr = C.center;
  const mtnCol = new THREE.Color(theme === 'snow' ? 0xb9c6d4 : theme === 'coast' ? 0x6f9aa6 : 0x6a9a7c).lerp(new THREE.Color(TH.bot), .45);
  const capCol = new THREE.Color(0xffffff).lerp(new THREE.Color(TH.bot), .3);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + rng() * .2, r = 560 + rng() * 200, h = 70 + rng() * 110;
    const m = new THREE.Mesh(new THREE.ConeGeometry(h * 1.6, h, 5), new THREE.MeshBasicMaterial({ color: mtnCol.clone().offsetHSL(0, 0, (rng() - .5) * .06), fog: false }));
    m.position.set(ctr.x + Math.cos(a) * r, h / 2 - 8, ctr.z + Math.sin(a) * r); m.rotation.y = rng() * 3; group.add(m);
    if (theme !== 'coast' && h > 110) { const cap = new THREE.Mesh(new THREE.ConeGeometry(h * 1.6 * .28, h * .28, 5), new THREE.MeshBasicMaterial({ color: capCol, fog: false })); cap.position.set(m.position.x, h - 8 - h * .14 + .3, m.position.z); cap.rotation.y = m.rotation.y; group.add(cap); }
  }
  const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .92 });
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group(); const n = 3 + Math.floor(rng() * 4);
    for (let k = 0; k < n; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + rng() * 8, 1), cloudM); m.position.set(k * 10 - n * 5, rng() * 4, rng() * 8); m.scale.y = .55; g.add(m); }
    g.position.set(ctr.x + (rng() - .5) * 700, 90 + rng() * 60, ctr.z + (rng() - .5) * 700); group.add(g);
  }
}

export const sceneryCenter = pts => new THREE.Box3().setFromPoints(pts).getCenter(new V3());
