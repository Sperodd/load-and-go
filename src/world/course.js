// Builds a contract's course: route curve, terrain, road, hazards, scenery.
import * as THREE from 'three';
import { ctx } from '../core/ctx.js';
import { V3, rngOf } from '../core/util.js';
import { CONTRACTS } from '../data/contracts.js';
import { THEMES } from '../data/themes.js';
import { scene, applyEnv } from '../render/stage.js';
import { mat, getTex, textTex, disposeObj } from '../render/textures.js';
import { ROAD_R, ROAD_S, ROAD_E, LANE, frameAt, groundY, placeOnRoad } from './roadFrame.js';
import { setSnow } from './fx.js';

export function buildCourse(idx) {
  const def = CONTRACTS[idx];
  if (ctx.courseG) { scene.remove(ctx.courseG); disposeObj(ctx.courseG); }
  const courseG = ctx.courseG = new THREE.Group(); scene.add(courseG);
  const pts = def.pts.map(p => new V3(p[0], p[2] || 0, p[1]));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 4000;
  const L = curve.getLength();
  const C = ctx.course = { idx, def, curve, L, TH: THEMES[def.theme], snow: !!def.snow };
  C.bumpS = (def.bumps || []).map(f => f * L);
  C.potS = (def.potholes || []).map(([f, side]) => ({ s: f * L, side }));
  C.roughS = (def.rough || []).map(([a, b, amp]) => [a * L, b * L, amp]);
  C.windS = (def.wind || []).map(([a, b, v, dir]) => [a * L, b * L, v, dir]);
  const TH = C.TH; applyEnv(TH);
  const rng = rngOf(idx * 977 + 13);

  // ---- terrain + road strips
  const offs = [-ROAD_E, -ROAD_R - ROAD_S - .7, -ROAD_R - ROAD_S, -ROAD_R, ROAD_R, ROAD_R + ROAD_S, ROAD_R + ROAD_S + .7, ROAD_E];
  const tv = [], tc = [], ti = [], rv = [], ruv = [], ri = [];
  const gcol = new THREE.Color(TH.ground), scol = new THREE.Color(TH.shoulder);
  const s0 = -40, s1 = L + 50, st = 2; let rows = 0;
  C.samples = [];
  for (let s = s0; s <= s1 + .01; s += st) {
    const f = frameAt(s);
    if (s % 4 === 0) C.samples.push([f.p.x, f.p.z]);
    for (let j = 0; j < offs.length; j++) {
      const o = offs[j]; const y = Math.abs(o) >= ROAD_E ? TH.edgeY : groundY(f.p.y, o) - .02;
      tv.push(f.p.x + f.left.x * o, y, f.p.z + f.left.z * o);
      const c = Math.abs(o) > ROAD_R + ROAD_S + .01 ? gcol : scol; tc.push(c.r, c.g, c.b);
    }
    for (const o of [-ROAD_R, ROAD_R]) { rv.push(f.p.x + f.left.x * o, f.p.y + .02, f.p.z + f.left.z * o); ruv.push(o < 0 ? 0 : 1, s / 9); }
    rows++;
  }
  const nc = offs.length;
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = (i + 1) * nc + j, c = i * nc + j + 1, d = (i + 1) * nc + j + 1; ti.push(a, b, c, c, b, d); }
    const a = i * 2, b = (i + 1) * 2, c = i * 2 + 1, d = (i + 1) * 2 + 1; ri.push(a, b, c, c, b, d);
  }
  const tGeo = new THREE.BufferGeometry(); tGeo.setAttribute('position', new THREE.Float32BufferAttribute(tv, 3)); tGeo.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); tGeo.setIndex(ti); tGeo.computeVertexNormals();
  const terr = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); terr.receiveShadow = true; courseG.add(terr);
  const rGeo = new THREE.BufferGeometry(); rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rv, 3)); rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2)); rGeo.setIndex(ri); rGeo.computeVertexNormals();
  const road = new THREE.Mesh(rGeo, new THREE.MeshStandardMaterial({ map: getTex('asphalt'), color: TH.road, roughness: .9 })); road.receiveShadow = true; courseG.add(road);
  C.trimesh = { v: new Float32Array(tv), i: new Uint32Array(ti) };

  // ---- ground / sea
  if (TH.sea) {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0x2a86c2, roughness: .25, metalness: .1 }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -.7; courseG.add(sea); C.sea = sea;
  } else {
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: TH.ground, roughness: 1 }));
    gr.rotation.x = -Math.PI / 2; gr.position.y = TH.groundY; gr.receiveShadow = true; courseG.add(gr);
  }
  const nearRoad = (x, z, d) => { const d2 = d * d; for (const [sx, sz] of C.samples) { const dx = x - sx, dz = z - sz; if (dx * dx + dz * dz < d2) return true; } return false; };

  // ---- bumps, potholes, signs
  const stripeM = new THREE.MeshStandardMaterial({ map: getTex('stripes'), roughness: .7 });
  const signM = new THREE.MeshStandardMaterial({ map: textTex(['⚠ 과속방지턱'], '#ffd21f', '#1b1b1b', 512, 160, 'bold 66px sans-serif'), roughness: .6 });
  const postM = mat(0x8c939b, .5, .6);
  const sign = (s, side, m) => {
    const g = new THREE.Group(); const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.4), postM); post.position.y = 1.2; post.castShadow = true;
    const pl = new THREE.Mesh(new THREE.BoxGeometry(1.6, .5, .04), m); pl.position.y = 2.3; pl.castShadow = true; g.add(post, pl);
    placeOnRoad(g, s, side * (ROAD_R + ROAD_S + .4)); courseG.add(g);
  };
  for (const b of C.bumpS) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ROAD_R * 2, .07, .55), stripeM); m.castShadow = m.receiveShadow = true;
    placeOnRoad(m, b + .275, 0, .055); courseG.add(m); sign(b - 22, -1, signM);
  }
  const potM = new THREE.MeshStandardMaterial({ color: 0x1f1f22, roughness: 1 });
  for (const p of C.potS) { const m = new THREE.Mesh(new THREE.CircleGeometry(.5, 14), potM); placeOnRoad(m, p.s + .45, -LANE + p.side * .9, .03); m.rotation.x = -Math.PI / 2; m.rotation.z = rng() * 3; m.scale.set(1, .75, 1); courseG.add(m); }
  for (const r of C.roughS) {
    const rs = new THREE.MeshStandardMaterial({ map: textTex(['〰 비포장 구간'], '#ff8a1f', '#fff', 512, 160, 'bold 62px sans-serif') }); sign(r[0] - 20, -1, rs);
    const dm = new THREE.MeshStandardMaterial({ color: 0x7a6a55, roughness: 1 });
    for (let s = r[0]; s < r[1]; s += 2.2) { const m = new THREE.Mesh(new THREE.CircleGeometry(.6 + rng() * .5, 7), dm); placeOnRoad(m, s, (rng() - .5) * 6, .03); m.rotation.x = -Math.PI / 2; courseG.add(m); }
  }
  for (const w of C.windS) {
    const ws = new THREE.MeshStandardMaterial({ map: textTex(['💨 강풍 주의'], '#2a86c2', '#fff', 512, 160, 'bold 66px sans-serif') }); sign(w[0] - 25, -1, ws);
    const g = new THREE.Group(); const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 5), postM); post.position.y = 2.5;
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(.35, .15, 1.6, 10, 1, true), new THREE.MeshStandardMaterial({ map: getTex('stripes'), side: THREE.DoubleSide, color: 0xffaaaa }));
    sock.rotation.z = -Math.PI / 2 * w[3]; sock.position.set(.8 * w[3], 4.8, 0); g.add(post, sock); placeOnRoad(g, w[0] + 10, (ROAD_R + ROAD_S + 1) * (w[3] > 0 ? -1 : 1)); courseG.add(g);
  }

  // ---- gates
  const gate = (s, text, color) => {
    const g = new THREE.Group(); const pm = mat(0x2c3656, .6);
    for (const sd of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.35, 6, .35), pm); p.position.set(sd * (ROAD_R + .8), 3, 0); p.castShadow = true; g.add(p); }
    const ban = new THREE.Mesh(new THREE.BoxGeometry(ROAD_R * 2 + 2, 1.4, .2), new THREE.MeshStandardMaterial({ map: textTex([text], color, '#fff', 1024, 160, 'bold 100px sans-serif') }));
    ban.position.y = 5.6; ban.castShadow = true; g.add(ban); placeOnRoad(g, s, 0); courseG.add(g);
  };
  gate(-22, 'LOAD & GO  출발', '#ff8a1f'); gate(L + 4, '🏁 도착 · ' + def.title, '#2c9a5a');

  // ---- houses at start & end
  const house = (s, off, w, d, h, wallC, roofC, face = 0) => {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, d), mat(wallC, .9)); wall.position.y = (h + 3) / 2 - 3; wall.castShadow = wall.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.08, h * .55, 4), mat(roofC, .8)); roof.rotation.y = Math.PI / 4; roof.position.y = h + h * .275; roof.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, .1), mat(0x5a3a22)); door.position.set(0, 1.05, d / 2 + .02);
    g.add(wall, roof, door); const f = placeOnRoad(g, s, off, 0, face); g.position.y = groundY(f.p.y, off); courseG.add(g); return g;
  };
  house(-4, ROAD_R + ROAD_S + 7, 8, 7, 4.5, 0xf2e3c6, 0x8c3b2a, -Math.PI / 2);
  house(L + 2, -(ROAD_R + ROAD_S + 7), 9, 8, 5, 0xfdf6e8, 0x2f6f9a, Math.PI / 2);

  // ---- scenery
  const trunks = [], crowns = [], caps = [];
  const theme = def.theme;
  const addTree = (x, z, y, sc) => { trunks.push([x, y, z, sc]); crowns.push([x, y, z, sc, rng()]); if (theme === 'snow') caps.push([x, y, z, sc]); };
  const N = Math.floor(L / 3);
  for (let i = 0; i < N * 2; i++) {
    const s = rng() * (L + 60) - 30, side = rng() < .5 ? 1 : -1;
    const dist = ROAD_R + ROAD_S + 3 + Math.pow(rng(), 1.4) * 60;
    const f = frameAt(s); const x = f.p.x + f.left.x * side * dist, z = f.p.z + f.left.z * side * dist;
    if (nearRoad(x, z, ROAD_R + ROAD_S + 2.5)) continue;
    const y = groundY(f.p.y, dist);
    if (TH.sea && y < -.4) continue;
    if (theme === 'city' && rng() < .45 && dist > 9) {
      if (s < 30 || s > L - 15) continue;
      const w = 6 + rng() * 9, d = 6 + rng() * 8, h = 6 + rng() * 20;
      if (nearRoad(x, z, ROAD_R + ROAD_S + Math.max(w, d) * .7)) continue;
      const tx = getTex('windows').clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 4)));
      const pal = [0xe8d7c0, 0xc9d6e3, 0xf0c9a8, 0xd9e4cf, 0xbfc6d1, 0xf3e1a6];
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, d), new THREE.MeshStandardMaterial({ map: tx, color: pal[Math.floor(rng() * pal.length)], roughness: .85 }));
      m.position.set(x, y + (h + 3) / 2 - 3, z); m.rotation.y = Math.atan2(f.th.x, f.th.z); m.castShadow = m.receiveShadow = true; courseG.add(m);
      continue;
    }
    if ((theme === 'hill' || theme === 'snow') && rng() < .08 && dist > 10) {
      const hh = new THREE.Group(); const w = 5 + rng() * 3, d = 5 + rng() * 3, h = 3.5 + rng() * 1.5;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, d), mat([0xf4ead5, 0xe9d3b5, 0xdfe7ee, 0xc9a27a][Math.floor(rng() * 4)], .9)); wall.position.y = (h + 3) / 2 - 3; wall.castShadow = wall.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.08, h * .6, 4), mat(theme === 'snow' ? 0xffffff : [0xa63d2a, 0x3a5f8a, 0x6b4a32][Math.floor(rng() * 3)], .8)); roof.rotation.y = Math.PI / 4; roof.position.y = h + h * .3; roof.castShadow = true;
      hh.add(wall, roof); hh.position.set(x, y, z); hh.rotation.y = rng() * 6; courseG.add(hh); continue;
    }
    if (theme === 'coast' && rng() < .3) {
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(.6 + rng() * 1.6, 0), mat(0x8d8a84, .95)); r.position.set(x, y + .2, z); r.rotation.set(rng() * 3, rng() * 3, 0); r.castShadow = true; courseG.add(r); continue;
    }
    addTree(x, z, y, .7 + rng() * .7);
  }
  // instanced trees
  const dummy = new THREE.Object3D();
  const trunkGeo = new THREE.CylinderGeometry(.18, .28, theme === 'coast' ? 5 : 2.2, 6);
  const crownGeo = theme === 'snow' ? new THREE.ConeGeometry(1.9, 5, 7) : theme === 'coast' ? new THREE.ConeGeometry(2.4, 1.2, 7) : new THREE.IcosahedronGeometry(2, 0);
  const tI = new THREE.InstancedMesh(trunkGeo, mat(0x6b4a2f, .9), trunks.length);
  const cI = new THREE.InstancedMesh(crownGeo, mat(0xffffff, .85), crowns.length);
  const greens = theme === 'snow' ? [0x2f5a3c, 0x2a4f37, 0x365f44] : [0x4c9a3e, 0x5fae48, 0x3f8a33, 0x77b84a, 0x4b8f5a];
  const th = theme === 'coast' ? 5 : 2.2;
  trunks.forEach(([x, y, z, sc], i) => { dummy.position.set(x, y + th / 2 * sc, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(sc); dummy.updateMatrix(); tI.setMatrixAt(i, dummy.matrix); });
  const col = new THREE.Color();
  crowns.forEach(([x, y, z, sc, r], i) => {
    const cy = theme === 'snow' ? th * sc + 2.2 * sc : theme === 'coast' ? th * sc + .3 : th * sc + 1.3 * sc;
    dummy.position.set(x, y + cy, z); dummy.rotation.set(0, r * 6, 0); dummy.scale.setScalar(sc); dummy.updateMatrix(); cI.setMatrixAt(i, dummy.matrix);
    cI.setColorAt(i, col.set(greens[Math.floor(r * greens.length)]));
  });
  tI.castShadow = cI.castShadow = true; courseG.add(tI, cI);
  if (caps.length) {
    const kI = new THREE.InstancedMesh(new THREE.ConeGeometry(1.1, 2.2, 7), mat(0xffffff, .9), caps.length);
    caps.forEach(([x, y, z, sc], i) => { dummy.position.set(x, y + th * sc + 3.6 * sc, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(sc); dummy.updateMatrix(); kI.setMatrixAt(i, dummy.matrix); });
    courseG.add(kI);
  }
  // road-side poles / lamps
  const lampM = mat(0x5d6670, .5, .6), headM = mat(0xfff6d8, .4, 0, 0xfff0c0), poleM = mat(0xff4040, .6), poleW = mat(0xffffff, .6);
  for (let s = 8; s < L; s += theme === 'city' ? 26 : 14) {
    for (const sd of [1, -1]) {
      if (theme === 'city') {
        if (sd < 0 && (s / 26 | 0) % 2) continue;
        const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 6), lampM); p.position.y = 3; p.castShadow = true;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, 1.6), lampM); arm.position.set(0, 5.9, 0); const hd = new THREE.Mesh(new THREE.BoxGeometry(.3, .12, .5), headM); hd.position.set(0, 5.82, .7);
        g.add(p, arm, hd); placeOnRoad(g, s, sd * (ROAD_R + ROAD_S + .5), 0, sd > 0 ? -Math.PI / 2 : Math.PI / 2); courseG.add(g);
      } else if (theme === 'snow' || theme === 'coast') {
        const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.2), theme === 'snow' ? poleM : poleW); p.position.y = .6;
        const b = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .2), theme === 'snow' ? poleW : poleM); b.position.y = 1.0; g.add(p, b);
        placeOnRoad(g, s, sd * (ROAD_R + ROAD_S - .2)); courseG.add(g);
      }
    }
  }
  // mountains & clouds
  const bb = new THREE.Box3().setFromPoints(pts); const ctr = bb.getCenter(new V3());
  C.center = ctr;
  const mtnCol = new THREE.Color(theme === 'snow' ? 0xb9c6d4 : theme === 'coast' ? 0x6f9aa6 : 0x6a9a7c).lerp(new THREE.Color(TH.bot), .45);
  const capCol = new THREE.Color(0xffffff).lerp(new THREE.Color(TH.bot), .3);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + rng() * .2, r = 560 + rng() * 200, h = 70 + rng() * 110;
    const m = new THREE.Mesh(new THREE.ConeGeometry(h * 1.6, h, 5), new THREE.MeshBasicMaterial({ color: mtnCol.clone().offsetHSL(0, 0, (rng() - .5) * .06), fog: false }));
    m.position.set(ctr.x + Math.cos(a) * r, h / 2 - 8, ctr.z + Math.sin(a) * r); m.rotation.y = rng() * 3; courseG.add(m);
    if (theme !== 'coast' && h > 110) { const cap = new THREE.Mesh(new THREE.ConeGeometry(h * 1.6 * .28, h * .28, 5), new THREE.MeshBasicMaterial({ color: capCol, fog: false })); cap.position.set(m.position.x, h - 8 - h * .14 + .3, m.position.z); cap.rotation.y = m.rotation.y; courseG.add(cap); }
  }
  const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .92 });
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group(); const n = 3 + Math.floor(rng() * 4);
    for (let k = 0; k < n; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + rng() * 8, 1), cloudM); m.position.set(k * 10 - n * 5, rng() * 4, rng() * 8); m.scale.y = .55; g.add(m); }
    g.position.set(ctr.x + (rng() - .5) * 700, 90 + rng() * 60, ctr.z + (rng() - .5) * 700); courseG.add(g);
  }
  setSnow(theme === 'snow');
}

/** Per-frame course animation (sea swell). */
export function updateCourse(now) {
  const C = ctx.course;
  if (C?.sea) C.sea.position.y = -.7 + Math.sin(now / 1400) * .05;
}
