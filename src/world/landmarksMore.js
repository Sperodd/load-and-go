// Landmarks for maps 6-15 (theme: scenery.landmarks). Same rules as
// landmarks.js: each builder returns a group with its origin on the ground and
// its front facing local +z (towards the road); local x runs along the road.
// A builder may set userData.update(now) for animation (cranes, turbines, beams).
import * as THREE from 'three';
import { mat, canvasTex } from '../render/textures.js';
import { rngOf } from '../core/util.js';

const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const cyl = (rt, rb, h, m, seg = 12, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const glow = (c, k = 1.6) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .4 });
const cache = {};
const sign = (text, bg, fg, w = 512, h = 128) => cache[text + bg + fg] ??= canvasTex(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `bold ${Math.round(h * .5)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2);
});
const plane = (w, h, tex, x, y, z, em = .3) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: em, roughness: .5 })); o.position.set(x, y, z); return o; };
/** Glass curtain wall with mullions; lit = share of warm windows. */
const curtainTex = (lit, seed) => cache['cw' + lit + seed] ??= canvasTex(128, 256, (g, w, h) => {
  const r = rngOf(seed); g.fillStyle = '#2c4660'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 4; x++) { g.fillStyle = r() < lit ? '#ffdc8a' : (r() < .5 ? '#3d6283' : '#4e7aa0'); g.fillRect(x * 32 + 2, y * 16 + 2, 28, 12); }
}, true);

// ---- city / office ------------------------------------------------------------

/** Elevated expressway running parallel to the road on tall piers, with noise walls and traffic. */
export function overpassRoad({ len = 320, h = 10 } = {}) {
  const g = new THREE.Group(), con = mat(0xc4c1ba, .9), dark = mat(0x3c3f44, .9);
  g.add(box(len, 1.4, 14, con, 0, h, 0), box(len, .06, 12.5, dark, 0, h + .73, 0));
  for (const z of [-6.8, 6.8]) g.add(box(len, 2.2, .3, mat(0x9fb8c8, .3, .2), 0, h + 1.8, z));
  for (let x = -len / 2 + 15; x < len / 2; x += 32) { g.add(cyl(1.3, 1.5, h, con, 14, x, h / 2 - .4, 0)); g.add(box(3, 1.2, 12, con, x, h - 1, 0)); }
  const cars = [0xe8453c, 0xf2f2f0, 0x2d6fd1, 0x30343a, 0xf2c230, 0x8a8f96], r = rngOf(3);
  for (let k = 0; k < 14; k++) g.add(box(4.2, 1.4, 1.9, mat(cars[k % 6], .4, .3), -len / 2 + 10 + r() * (len - 20), h + 1.45, (r() < .5 ? -1 : 1) * (2 + r() * 2.5)));
  return g;
}

/** Glass office tower with a lit rooftop sign. */
export function glassTower({ h = 58, w = 18, d = 16, name = '', seed = 2, lit = .25 } = {}) {
  const g = new THREE.Group(), tex = curtainTex(lit, seed).clone(); tex.needsUpdate = true; tex.repeat.set(Math.round(w / 4), Math.round(h / 8));
  g.add(box(w, h, d, new THREE.MeshStandardMaterial({ map: tex, roughness: .15, metalness: .5, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .15 }), 0, h / 2, 0));
  g.add(box(w + .6, 1, d + .6, mat(0xd9dde2, .4, .5), 0, h + .5, 0), box(w + 1, 4, d + 1, mat(0xd9dde2, .5, .3), 0, 2, 0));
  if (name) g.add(plane(w * .8, 3, sign(name, '#1d2a3a', '#7fe0ff'), 0, h - 3, d / 2 + .05, 1.2));
  return g;
}

/** The client's data centre at the finish of map 6: low, wide, with cooling units and a lit sign. */
export function dataCenter({ name = '하늘 데이터센터' } = {}) {
  const g = new THREE.Group(), wall = mat(0xe4e7ea, .6, .2), grey = mat(0x8d949c, .5, .5);
  g.add(box(26, 9, 14, wall, 0, 4.5, 0), box(26.4, .8, 14.4, grey, 0, 9.4, 0));
  for (let x = -10; x <= 10; x += 5) { g.add(box(3.2, 1.6, 3.2, grey, x, 10.6, -2)); g.add(cyl(1.2, 1.2, .3, mat(0x2a2d33, .5), 16, x, 11.5, -2)); }
  g.add(box(6, 3.2, .2, mat(0x2c4660, .1, .6), 0, 1.6, 7.05), plane(12, 2, sign(name, '#103a5a', '#ffffff'), 0, 7, 7.12, 1));
  for (let x = -11; x <= 11; x += 3.6) if (Math.abs(x) > 4) g.add(box(2.4, 1.2, .1, mat(0x3d6283, .2, .4), x, 5.5, 7.05));
  return g;
}

// ---- countryside ---------------------------------------------------------------

/** Small rural train station: building, canopy, platform and a name board. */
export function station({ name = '과수원역' } = {}) {
  const g = new THREE.Group(), wall = mat(0xf2ead8, .8), roof = mat(0x3d6a8a, .6), wood = mat(0x7a5236, .8);
  g.add(box(12, 4, 6, wall, 0, 2, 0), box(13, .5, 7, roof, 0, 4.25, 0), box(10, 1.6, 5, roof, 0, 5.2, 0));
  g.add(box(26, .9, 4, mat(0xbdb8ae, .9), 0, .45, -6), box(26, .3, 3.5, roof, 0, 4, -6));
  for (let x = -11; x <= 11; x += 5.5) g.add(box(.2, 3.1, .2, wood, x, 2.45, -6));
  g.add(plane(5.5, 1.3, sign(name, '#ffffff', '#1d3f8a'), 0, 3.3, 3.03, .2), box(1.8, 2.6, .1, wood, -3.5, 1.3, 3.02));
  return g;
}

/** Red barn with a white trim and a tall feed silo. */
export function barn() {
  const g = new THREE.Group(), red = mat(0xa8342c, .8), white = mat(0xf2f0ea, .7);
  g.add(box(10, 5, 8, red, 0, 2.5, 0));
  for (const s of [-1, 1]) { const r = box(6.2, .3, 8.6, mat(0x5a5f66, .7), s * 2.6, 6.4, 0); r.rotation.z = -s * .5; g.add(r); }
  const gable = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-5, 5, 0), new THREE.Vector3(5, 5, 0), new THREE.Vector3(0, 7.8, 0)]), red); gable.geometry.computeVertexNormals();
  for (const z of [4.01, -4.01]) { const gg = gable.clone(); gg.position.z = z; if (z < 0) gg.rotation.y = Math.PI; g.add(gg); }
  g.add(box(3, 3.6, .2, white, 0, 1.8, 4.05), box(.25, 3.6, .25, white, -1.5, 1.8, 4.1), box(.25, 3.6, .25, white, 1.5, 1.8, 4.1));
  g.add(cyl(2.2, 2.2, 13, mat(0xc9ccd0, .4, .6), 16, 8, 6.5, -1), cyl(.1, 2.3, 1.6, mat(0xb0b4b9, .4, .6), 16, 8, 13.8, -1));
  return g;
}

// ---- temple ----------------------------------------------------------------------

/** Five-storey stone pagoda. */
export function pagoda({ floors = 5 } = {}) {
  const g = new THREE.Group(), stone = mat(0xa8a297, .95);
  g.add(box(5.4, 1.2, 5.4, stone, 0, .6, 0), box(4.2, 1, 4.2, stone, 0, 1.7, 0));
  let y = 2.2;
  for (let k = 0; k < floors; k++) {
    const w = 2.6 - k * .28; g.add(box(w, 1.5 - k * .1, w, stone, 0, y + .7, 0));
    y += 1.5 - k * .1;
    const roof = box(w + 1.6, .32, w + 1.6, stone, 0, y + .16, 0); g.add(roof); y += .4;
  }
  g.add(cyl(.12, .16, 2.4, mat(0x6a6255, .7, .3), 8, 0, y + 1.2, 0));
  return g;
}

/** Hip roof with flared eaves (temple halls, pavilions). */
function hipRoof(w, d, h, m) {
  const r = new THREE.Mesh(new THREE.CylinderGeometry(.08, 1, h, 4, 1), m); r.rotation.y = Math.PI / 4; r.scale.set(w * .72, 1, d * .72); r.castShadow = true; return r;
}
/** Temple hall: stone base, red columns, painted beams and a big dark tiled hip roof. */
export function templeHall({ name = '산사' } = {}) {
  const g = new THREE.Group(), stone = mat(0xb8b2a6, .95), red = mat(0x9a2f22, .7), green = mat(0x2f7a5a, .6), tile = mat(0x3b3f46, .7);
  g.add(box(18, 1.2, 11, stone, 0, .6, 0));
  for (let x = -7.5; x <= 7.5; x += 3) for (const z of [-3.8, 3.8]) g.add(cyl(.28, .3, 4.6, red, 10, x, 3.5, z));
  g.add(box(16, 4.2, 7, mat(0xe9d9b8, .8), 0, 3.3, 0), box(16.6, .8, 8.2, green, 0, 6, 0));
  const roof = hipRoof(24, 15, 5.2, tile); roof.position.y = 8.9; g.add(roof);
  g.add(plane(3.6, 1.1, sign(name, '#1d3f2a', '#f2d68a', 384, 128), 0, 5.6, 4.15, .2));
  for (let x = -4; x <= 4; x += 4) g.add(box(2, 2.8, .1, mat(0x7a3a26, .7), x, 2.6, 3.6));
  return g;
}

// ---- night city -------------------------------------------------------------------

/** Aquarium shop with a big glowing fish sign and blue windows (the night map's finish). */
export function aquariumShop({ name = '바다 수족관' } = {}) {
  const g = new THREE.Group(), wall = mat(0x2a3140, .6), trim = mat(0x4a5568, .5, .3);
  g.add(box(14, 10, 10, wall, 0, 5, 0), box(14.4, .6, 10.4, trim, 0, 10.3, 0));
  g.add(box(10, 3.4, .1, glow(0x2a9fd8, 1.1), 0, 2.2, 5.05));
  for (let x = -5; x <= 5; x += 2.5) g.add(box(1.6, 1.6, .1, glow(0x5fd0ff, .8), x, 6.8, 5.05));
  g.add(plane(9, 1.8, sign(name, '#081a2e', '#4fe0ff'), 0, 8.9, 5.12, 1.6));
  const fish = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), glow(0xff8a1f, 1.4)); fish.scale.set(1.6, .8, .3); fish.position.set(-6.2, 11.8, 4);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.8, 1.2, 3), glow(0xff8a1f, 1.4)); tail.rotation.z = Math.PI / 2; tail.position.set(-4.2, 11.8, 4); g.add(fish, tail);
  return g;
}

/** Tall building covered in vertical neon signs (night city skyline accent). */
export function neonTower({ h = 34, seed = 4 } = {}) {
  const g = new THREE.Group(), r = rngOf(seed), cols = [0xff3d8a, 0x3dd5ff, 0xffd23a, 0x7cff6a, 0xb57cff];
  const tex = curtainTex(.55, seed).clone(); tex.needsUpdate = true; tex.repeat.set(3, Math.round(h / 8));
  g.add(box(12, h, 12, new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .7, roughness: .4 }), 0, h / 2, 0));
  const words = ['노래방', '치킨', 'PC방', '호프', '약국', '편의점', '24시', '분식'];
  for (let k = 0; k < 4; k++) {
    const c = '#' + new THREE.Color(cols[Math.floor(r() * cols.length)]).getHexString();
    const t = canvasTex(128, 512, (gg, w, hh) => { gg.fillStyle = '#111'; gg.fillRect(0, 0, w, hh); gg.fillStyle = c; gg.font = 'bold 84px sans-serif'; gg.textAlign = 'center'; const word = words[Math.floor(r() * words.length)]; [...word].forEach((ch, i) => gg.fillText(ch, w / 2, 100 + i * 110)); });
    const p = plane(1.4, 5.5, t, -4.5 + k * 3, 6 + r() * (h - 14), 6.06, 1.8); g.add(p);
  }
  return g;
}

// ---- building site --------------------------------------------------------------------

/** Tower crane: lattice mast, turning jib with a counter-weight, hook. */
export function towerCrane({ h = 42, jib = 34, speed = .05, phase = 0 } = {}) {
  const g = new THREE.Group(), yel = mat(0xf2b31c, .55, .2), dark = mat(0x2a2d33, .6, .3);
  g.add(box(2, h, 2, new THREE.MeshStandardMaterial({ color: 0xf2b31c, roughness: .55, wireframe: false }), 0, h / 2, 0), box(5, 1.2, 5, mat(0xbdb8ae, .9), 0, .6, 0));
  for (let y = 3; y < h; y += 3) g.add(box(2.1, .12, 2.1, dark, 0, y, 0));
  const top = new THREE.Group(); top.position.y = h; g.add(top);
  top.add(box(jib, 1.2, 1.2, yel, jib / 2 - 6, .6, 0), box(2.4, 2.2, 2.4, mat(0xf4f4f0, .5), 0, -.3, 0), box(3, 2, 2.2, mat(0xbdb8ae, .9), -9, .1, 0));
  top.add(cyl(.05, .05, 12, dark, 4, jib - 12, -5.4, 0), box(.8, .6, .8, yel, jib - 12, -11.6, 0), cyl(.2, .6, 6, yel, 4, 0, 3.4, 0));
  g.userData.update = now => { top.rotation.y = phase + Math.sin(now / 1000 * speed) * 1.4; };
  return g;
}

/** Concrete frame of a block under construction, with scaffolding and green safety net. */
export function siteFrame({ floors = 6, w = 16, d = 12 } = {}) {
  const g = new THREE.Group(), con = mat(0xb9b5ac, .95), pipe = mat(0x8d949c, .4, .6);
  for (let f = 0; f <= floors; f++) g.add(box(w, .35, d, con, 0, f * 3.2 + .17, 0));
  for (let f = 0; f < floors; f++) for (let x = -w / 2 + .4; x <= w / 2; x += w / 4 - .2) for (const z of [-d / 2 + .4, d / 2 - .4]) g.add(box(.5, 3.2, .5, con, x, f * 3.2 + 1.8, z));
  const net = new THREE.MeshStandardMaterial({ color: 0x3f8f4a, transparent: true, opacity: .55, roughness: .9, side: THREE.DoubleSide });
  const nh = floors * 3.2 * .6; g.add(box(w + 1, nh, .05, net, 0, nh / 2, d / 2 + .8));
  for (let x = -w / 2 - .5; x <= w / 2 + .5; x += 2) g.add(cyl(.05, .05, floors * 3.2, pipe, 4, x, floors * 1.6, d / 2 + .7));
  for (let y = 2; y < floors * 3.2; y += 2) g.add(box(w + 1, .05, .05, pipe, 0, y, d / 2 + .7));
  return g;
}

// ---- desert -------------------------------------------------------------------------------

/** Desert resort: white domes around a pool, with an arched gate. */
export function resort({ name = '오아시스 리조트' } = {}) {
  const g = new THREE.Group(), white = mat(0xf6efe2, .8), sand = mat(0xe8c98a, .9);
  g.add(box(30, .3, 22, sand, 0, .15, -4));
  const pool = new THREE.Mesh(new THREE.BoxGeometry(12, .2, 7), new THREE.MeshStandardMaterial({ color: 0x3fc0e0, roughness: .05, metalness: .3 })); pool.position.set(0, .3, -2); g.add(pool);
  for (const [x, z, r] of [[-11, -8, 4.5], [10, -9, 5.5], [-1, -13, 6.5], [13, 2, 3.5], [-13, 2, 3.2]]) {
    g.add(cyl(r, r, 3, white, 20, x, 1.5, z));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), white); dome.position.set(x, 3, z); dome.castShadow = true; g.add(dome);
  }
  g.add(box(1, 5, 1, white, -3, 2.5, 6), box(1, 5, 1, white, 3, 2.5, 6), box(7, 1.2, 1, white, 0, 5.4, 6), plane(6.4, 1, sign(name, '#c96a2a', '#fff8e8'), 0, 5.4, 6.52, .2));
  return g;
}

/** Storage tanks with a flare stack (gas plant). The flame flickers. */
export function tankFarm() {
  const g = new THREE.Group(), white = mat(0xe9ebee, .5, .3), pipe = mat(0x8d949c, .4, .6);
  for (const [x, z, r, h] of [[-12, 0, 6, 10], [2, -4, 7, 12], [15, 3, 5, 9]]) { g.add(cyl(r, r, h, white, 24, x, h / 2, z), cyl(r * .3, r, 1.4, white, 24, x, h + .7, z)); }
  g.add(box(36, .6, .6, pipe, 0, 3, 8), box(.6, .6, 16, pipe, -6, 2, 0));
  g.add(cyl(.5, .7, 26, mat(0xc9332a, .5, .3), 10, 22, 13, -6));
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1, 3.5, 8), glow(0xffa030, 2.4)); flame.position.set(22, 27.6, -6); g.add(flame);
  g.userData.update = now => { const k = 1 + .2 * Math.sin(now / 90) + .1 * Math.sin(now / 37); flame.scale.set(k, 1 + .3 * Math.sin(now / 130), k); };
  return g;
}

// ---- snow plateau ---------------------------------------------------------------------------

/** Wind turbine: tower, nacelle and three turning blades. */
export function windTurbine({ h = 52, speed = .9, phase = 0 } = {}) {
  const g = new THREE.Group(), white = mat(0xf4f6f8, .5, .1);
  g.add(cyl(1, 1.8, h, white, 14, 0, h / 2, 0), box(2.2, 2.2, 5, white, 0, h + 1, -.5));
  const rotor = new THREE.Group(); rotor.position.set(0, h + 1, 2.2); g.add(rotor);
  rotor.add(new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), white));
  for (let k = 0; k < 3; k++) { const b = box(1.2, 24, .3, white, 0, 12.5, 0); const arm = new THREE.Group(); arm.rotation.z = k * Math.PI * 2 / 3; arm.add(b); rotor.add(arm); }
  g.userData.update = now => { rotor.rotation.z = phase + now / 1000 * speed; };
  return g;
}

/** Ski lodge: A-frame with a snowy roof, big glazed front and a lit sign. */
export function skiLodge({ name = '하얀봉 스키장' } = {}) {
  const g = new THREE.Group(), wood = mat(0x7a5236, .8), snow = mat(0xf6f9fc, .8);
  g.add(box(16, 5, 12, wood, 0, 2.5, 0));
  for (const s of [-1, 1]) { const r = box(9.6, .6, 13, snow, s * 4.2, 8.2, 0); r.rotation.z = -s * .78; g.add(r); }
  const front = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-7.6, 5, 0), new THREE.Vector3(7.6, 5, 0), new THREE.Vector3(0, 11.6, 0)]), glow(0xffd28a, .6)); front.geometry.computeVertexNormals(); front.position.z = 6.02; g.add(front);
  g.add(box(10, 3.4, .1, glow(0xffd28a, .5), 0, 2.2, 6.05), plane(7, 1.2, sign(name, '#1d3f8a', '#ffffff'), 0, 4.4, 6.1, .6));
  return g;
}

// ---- sea cliffs ---------------------------------------------------------------------------------

/** Red-and-white lighthouse with a turning lamp beam. */
export function lighthouse({ h = 22 } = {}) {
  const g = new THREE.Group(), red = mat(0xc9332a, .6), white = mat(0xf4f4f0, .6);
  for (let k = 0; k < 6; k++) g.add(cyl(1.9 - k * .14, 2 - k * .14, h / 6, k % 2 ? white : red, 16, 0, h / 12 + k * h / 6, 0));
  g.add(cyl(1.6, 1.6, .4, mat(0x2a2d33, .5, .4), 16, 0, h + .2, 0), cyl(1.1, 1.1, 2.2, new THREE.MeshStandardMaterial({ color: 0xfff6c8, emissive: 0xfff0b0, emissiveIntensity: 1.4 }), 16, 0, h + 1.5, 0));
  g.add(new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.6, 16), red).translateY(h + 3.4), box(6, 3.2, 5, white, 4.5, 1.6, 0));
  const beam = new THREE.Mesh(new THREE.ConeGeometry(3.5, 40, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.z = Math.PI / 2; beam.position.x = 20; const pivot = new THREE.Group(); pivot.position.y = h + 1.5; pivot.add(beam); g.add(pivot);
  g.userData.update = now => { pivot.rotation.y = now / 1000 * .8; };
  return g;
}

/** Hillside pavilion (jeongja) with a hip roof, at the tea farm. */
export function pavilion() {
  const g = new THREE.Group(), wood = mat(0x7a3a26, .7), tile = mat(0x3b3f46, .7), stone = mat(0xb8b2a6, .95);
  g.add(box(7, .6, 7, stone, 0, .3, 0), box(6.4, .25, 6.4, mat(0x9a6a3a, .8), 0, 1.2, 0));
  for (const x of [-2.9, 0, 2.9]) for (const z of [-2.9, 2.9]) g.add(cyl(.18, .2, 3.4, wood, 8, x, 2.3, z));
  g.add(box(6.8, .4, 6.8, mat(0x2f7a5a, .6), 0, 4.1, 0));
  const roof = hipRoof(10, 10, 2.6, tile); roof.position.y = 5.5; g.add(roof);
  return g;
}

export const MORE_LANDMARKS = {
  overpass: overpassRoad, tower: glassTower, datacenter: dataCenter,
  station, barn, pagoda, temple: templeHall, aquarium: aquariumShop, neonTower,
  crane: towerCrane, siteFrame, resort, tanks: tankFarm, turbine: windTurbine, lodge: skiLodge,
  lighthouse, pavilion,
};
