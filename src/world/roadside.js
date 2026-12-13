// Road furniture: curve signs, street lamps, guardrails and delineator posts.
// Which furniture a map gets comes from its theme (content/themes/, roadside).
// Mechanic signs and props (bump / rough / wind warnings, wind socks, crosswalk
// signs) are built by their own files in src/mechanics/.
import * as THREE from 'three';
import { mat, getTex, canvasTex } from '../render/textures.js';
import '../render/envTextures.js';
import { ROAD_R, ROAD_S, LANE, placeOnRoad, frameAt, groundAt } from './roadFrame.js';
import { buildRoadsideMechanics, mechData } from '../mechanics/index.js';
import { classicLamp, bunting } from './landmarks.js';

const RS = ROAD_R + ROAD_S;

export function buildRoadside(C, group) {
  const RSD = C.TH.roadside;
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

  // curves are road geometry, not a mechanic
  for (const c of C.curveWarn || []) sign(c - 32, -1, 'warnCurve', .85, 1);

  C.keepOut = [];
  const keepOut = (x, z, r) => C.keepOut.push([x, z, r]);   // scenery stays out of these circles (rail tracks, ...)
  buildRoadsideMechanics(C, { sign, group, postM, RS, keepOut });

  if (RSD.lamps) streetLamps(C, group, darkM, RSD.lamps, C.TH.night);
  if (RSD.bunting) buntings(C, group, RSD.bunting);
  if (RSD.guardrail) guardrails(C, group, RSD.guardrail);
  if (RSD.delineators) delineators(C, group);
}

/** Street lamps on the sidewalk, alternating sides. style 'classic' = cast-iron posts with a globe, in pairs. */
function streetLamps(C, group, poleM, { style, start }, night) {
  const headM = mat(0xfff6d8, .3, 0, 0xfff0c0), capM = mat(0x2d3238, .5, .5);
  if (night) headM.emissiveIntensity = 4;
  /** Night: a warm pool of light on the ground under the lamp head and a soft halo round it. */
  const glow = night ? glowMats() : null;
  const pool = (g, head) => {
    if (!night) return;
    g.updateMatrixWorld(true); const p = g.localToWorld(head.clone());
    const disc = new THREE.Mesh(new THREE.CircleGeometry(5.5, 24).rotateX(-Math.PI / 2), glow.pool);
    disc.position.set(p.x, g.position.y - C.sidewalkH + .02, p.z); disc.userData.noOcclude = true; group.add(disc);   // lamps stand on the sidewalk
    const halo = new THREE.Sprite(glow.halo); halo.position.copy(p); halo.scale.setScalar(2.6); group.add(halo);
  };
  /** Modern lamp on the sidewalk (sd −1 = our side) with its head `reach` m out over the road. Returns the group and the head's place in it. */
  const modern = (s, sd, reach = 1.75) => {
    const g = new THREE.Group(), L = reach + .05, lens0 = new THREE.Vector3(0, 6.14, reach);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .11, 6.2, 10), poleM); p.position.y = 3.1; p.castShadow = true;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .5, 10), poleM); base.position.y = .25;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, L, 6), poleM); arm.rotation.x = Math.PI / 2 - .216 / L; arm.position.set(0, 6.1, L / 2 - .05);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.34, .1, .62), capM); head.position.set(0, 6.2, reach);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(.28, .02, .5), headM); lens.position.copy(lens0);
    g.add(p, base, arm, head, lens);
    placeOnRoad(g, s, sd * (RS - .45), 0, sd > 0 ? -Math.PI / 2 : Math.PI / 2); group.add(g); pool(g, lens0);
    return { g, lens: lens0 };
  };
  if (start) startLamp(group, modern);
  for (let s = 10, k = 0; s < C.L; s += 22, k++) {
    if ((mechData(C, 'crosswalk') || []).some(c => Math.abs(s - c - 2) < 6)) continue;   // keep crossings clear
    if (style === 'classic') {
      for (const sd of [1, -1]) { const g = classicLamp(); placeOnRoad(g, s, sd * (RS - .45)); group.add(g); pool(g, new THREE.Vector3(0, 4.85, 0)); }
      continue;
    }
    modern(s, k % 2 ? 1 : -1);
  }
}
/**
 * Lamp beside the loading spot. The other lamps only glow; this one is a real light, so the cargo is
 * easy to see while loading. Its long arm puts the head behind the truck on the road side, where it
 * also lights the faces of the cargo that the loading camera looks at.
 */
const START_LAMP = { s: -3, reach: RS - .45 - LANE + 1.1, color: 0xffe6c2, power: 150, angle: .85 };
function startLamp(group, modern) {
  const { g, lens } = modern(START_LAMP.s, -1, START_LAMP.reach), f = frameAt(-.6);
  g.updateMatrixWorld(true);
  const l = new THREE.SpotLight(START_LAMP.color, START_LAMP.power, 22, START_LAMP.angle, .7, 2);
  l.position.copy(g.localToWorld(lens.clone())); l.target.position.copy(f.p).addScaledVector(f.left, -LANE).y += 1;
  group.add(l, l.target);
}
/** Soft radial glow materials for night lamps (made once). */
let glowCache = null;
function glowMats() {
  if (glowCache) return glowCache;
  const map = canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  return glowCache = {
    pool: new THREE.MeshBasicMaterial({ map, color: 0xffc070, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    halo: new THREE.SpriteMaterial({ map, color: 0xffd8a0, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false }),
  };
}

/** Continuous W-beam guardrail with posts, both sides. */
function guardrails(C, group, { postColor }) {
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
  const inst = new THREE.InstancedMesh(postGeo, mat(postColor, .5, .6), posts.length);
  const d = new THREE.Object3D();
  posts.forEach(([x, y, z], i) => { d.position.set(x, y, z); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); });
  inst.castShadow = true; group.add(inst);
}

/** Red / white delineator posts marking the road edge. */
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

/** Pennant strings across the road every `every` m, kept clear of crossings and signals. */
function buntings(C, group, { every = 36, colors }) {
  const busy = [...(mechData(C, 'crosswalk') || []), ...(mechData(C, 'stoplight') || [])];
  for (let s = 18, k = 0; s < C.L - 10; s += every, k++) {
    if (busy.some(c => Math.abs(s - c - 2) < 9)) continue;
    const g = bunting(RS * 2 - .6, colors, k + 1); placeOnRoad(g, s, 0); group.add(g);   // local x runs across the road
  }
}