// Town structures a theme can ask for: shop houses (a `blocks` style),
// landmarks placed along the route (`scenery.landmarks`), classic street lamps
// (`roadside.lamps.style`) and pennant bunting across the road (`roadside.bunting`).
// Each builder returns a THREE.Group with its origin on the ground; the front
// faces local +z. Builders are generic: the theme decides which ones a map uses.
//
// A builder may put `update(now)` in group.userData; course.js calls it every
// frame (e.g. the Ferris wheel turning).
import * as THREE from 'three';
import { rngOf } from '../core/util.js';
import { mat, canvasTex } from '../render/textures.js';

const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const cyl = (rt, rb, h, m, seg = 10) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.castShadow = true; return o; };

const texCache = {};
/** Striped awning canvas (two colours). */
const stripeTex = (a, b) => texCache['st' + a + b] ??= canvasTex(128, 32, (g, w, h) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / 8, 0, w / 8, h); }
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h - 5, w, 5);
});
/** Shop sign board: text on a coloured plate with a thin frame. */
const signTex = (text, bg, fg) => texCache['sg' + text + bg] ??= canvasTex(512, 128, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = fg; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3);
});
const hex = c => '#' + new THREE.Color(c).getHexString();

// ---- shop house ------------------------------------------------------------

const SHOP_NAMES = ['카페', '베이커리', '꽃집', '서점', '문구점', '분식', '사진관', '찻집', '빵집', '공방', '레코드', '안경원'];

/**
 * Two- to four-storey shop house: shopfront with glass and a striped awning and
 * sign on the ground floor, windows with sills above, a cornice and roof parapet.
 * opts: { w, d, h, seed, walls, awnings, signs }
 */
export function shopHouse({ w = 8, d = 7, h = 9, seed = 1, walls, awnings, signs = SHOP_NAMES }) {
  const r = rngOf(seed), pick = l => l[Math.floor(r() * l.length)];
  const g = new THREE.Group(), wall = pick(walls), trim = new THREE.Color(wall).offsetHSL(0, -.1, .18).getHex();
  const wallM = mat(wall, .9), trimM = mat(trim, .8), darkM = mat(0x2b2f36, .4, .3);
  g.add(box(w, h + 3, d, wallM, 0, (h + 3) / 2 - 3, 0));                      // body (3 m sunk for slopes)
  g.add(box(w + .3, .35, d + .3, trimM, 0, h + .15, 0));                      // cornice
  g.add(box(w + .1, .5, .25, trimM, 0, h + .55, d / 2 - .12));                 // parapet front
  // ground-floor shopfront: glass, frame, door
  const glassM = new THREE.MeshStandardMaterial({ color: 0x3d5566, roughness: .08, metalness: .5, emissive: 0xffc070, emissiveIntensity: .18 });   // warm light inside
  g.add(box(w - 1.2, 2.3, .06, glassM, -.3, 1.45, d / 2 + .02));
  g.add(box(w - 1, .14, .12, darkM, -.3, 2.66, d / 2 + .05), box(w - 1, .14, .12, darkM, -.3, .25, d / 2 + .05));
  g.add(box(.9, 2.2, .08, mat(0x5a3a22, .7), w / 2 - .8, 1.1, d / 2 + .04));
  // awning: a sloped striped panel with side flaps
  const aw = pick(awnings), awM = new THREE.MeshStandardMaterial({ map: stripeTex(hex(aw), '#fff7ea'), roughness: .8, side: THREE.DoubleSide });
  const awn = box(w - .6, .06, 1.4, awM, 0, 3.05, d / 2 + .65); awn.rotation.x = .38; g.add(awn);
  // sign above the awning
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - 1.5, 4.2), .85), new THREE.MeshStandardMaterial({ map: signTex(pick(signs), hex(aw), '#fffaf0'), roughness: .6, emissive: 0xffffff, emissiveIntensity: .12, emissiveMap: signTex(pick(signs), hex(aw), '#fffaf0') }));
  sg.position.set(0, 3.95, d / 2 + .03); g.add(sg);
  // upper floors: windows with sills, some lit
  const floors = Math.max(1, Math.floor((h - 4.6) / 2.6)), cols = Math.max(2, Math.floor(w / 2.1));
  const winM = new THREE.MeshStandardMaterial({ color: 0x40566a, roughness: .15, metalness: .4 });
  const litM = new THREE.MeshStandardMaterial({ color: 0xffe2a8, roughness: .4, emissive: 0xffc46a, emissiveIntensity: .7 });
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const x = (c - (cols - 1) / 2) * (w / cols), y = 5.6 + f * 2.6;
    g.add(box(1.05, 1.45, .06, r() < .3 ? litM : winM, x, y, d / 2 + .02));
    g.add(box(1.3, .1, .22, trimM, x, y - .8, d / 2 + .1));
  }
  return g;
}

// ---- Ferris wheel ----------------------------------------------------------

/** Big Ferris wheel on an A-frame with coloured gondolas; it turns slowly (userData.update). */
export function ferrisWheel({ R = 22, gondolas = 16, speed = .035 } = {}) {
  const g = new THREE.Group(), steel = mat(0xf2f2f0, .45, .5), hub = R + 4;
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) {                       // A-frame legs
    const leg = cyl(.35, .5, Math.hypot(hub, R * .55), steel, 8);
    leg.position.set(sx * R * .27, hub / 2, sz * 2.2); leg.rotation.z = sx * Math.atan2(R * .55, hub); g.add(leg);
  }
  const wheel = new THREE.Group(); wheel.position.y = hub; g.add(wheel);
  for (const z of [-1.6, 1.6]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, .28, 6, 64), steel); rim.position.z = z; wheel.add(rim);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(R * .55, .16, 5, 48), steel); inner.position.z = z; wheel.add(inner);
    for (let k = 0; k < gondolas; k++) {
      const sp = cyl(.09, .09, R, steel, 5); const a = k / gondolas * Math.PI * 2;
      sp.position.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, z); sp.rotation.z = a - Math.PI / 2; wheel.add(sp);
    }
  }
  wheel.add(cyl(1.4, 1.4, 4, mat(0xd94f4f, .5, .3), 16).rotateX(Math.PI / 2));
  const cols = [0xe85d5d, 0xf2b33d, 0x4fb3d9, 0x7cc66b, 0xb57ce0, 0xff8a5c], cars = [];
  for (let k = 0; k < gondolas; k++) {
    const a = k / gondolas * Math.PI * 2, car = new THREE.Group();
    const body = box(2, 1.8, 2.2, mat(cols[k % cols.length], .55, .1), 0, -1.3, 0);
    const roof = cyl(.2, 1.3, .6, mat(0xf7f7f2, .5), 8); roof.position.y = -.15;
    const winBand = box(2.05, .6, 2.25, new THREE.MeshStandardMaterial({ color: 0xbfe2f0, roughness: .1, metalness: .3 }), 0, -1.05, 0);
    car.add(body, winBand, roof); car.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wheel.add(car); cars.push(car);
  }
  g.add(box(R * .9, .6, 7, mat(0x8d7a66, .9), 0, .3, 0));                      // platform
  g.userData.update = now => {
    const a = now / 1000 * speed; wheel.rotation.z = a;
    for (const c of cars) c.rotation.z = -a;                                    // gondolas hang upright
  };
  return g;
}

// ---- clock tower -----------------------------------------------------------

const clockTex = () => texCache.clock ??= canvasTex(256, 256, (g, w) => {
  const c = w / 2; g.fillStyle = '#fbf5e6'; g.beginPath(); g.arc(c, c, c - 6, 0, 7); g.fill();
  g.lineWidth = 10; g.strokeStyle = '#2b2f36'; g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lineWidth = i % 3 ? 5 : 10; g.beginPath(); g.moveTo(c + Math.sin(a) * (c - 22), c - Math.cos(a) * (c - 22)); g.lineTo(c + Math.sin(a) * (c - 44), c - Math.cos(a) * (c - 44)); g.stroke(); }
  g.lineCap = 'round'; g.lineWidth = 11; g.beginPath(); g.moveTo(c, c); g.lineTo(c + 52, c + 30); g.stroke();   // ~4 o'clock: late afternoon
  g.lineWidth = 7; g.beginPath(); g.moveTo(c, c); g.lineTo(c - 8, c - 86); g.stroke();
});

/** Brick clock tower with a clock face on all four sides and a copper spire. */
export function clockTower({ h = 26 } = {}) {
  const g = new THREE.Group(), brick = mat(0xa8553f, .9), stone = mat(0xe8dcc4, .8);
  g.add(box(6, h + 3, 6, brick, 0, (h + 3) / 2 - 3, 0));
  for (const y of [3, h * .45, h - 6]) g.add(box(6.5, .5, 6.5, stone, 0, y, 0));
  g.add(box(6.8, 5.5, 6.8, stone, 0, h - 2.75, 0));
  const face = new THREE.MeshStandardMaterial({ map: clockTex(), roughness: .5, emissive: 0xfff2d0, emissiveIntensity: .25, emissiveMap: clockTex() });
  for (let k = 0; k < 4; k++) {
    const c = new THREE.Mesh(new THREE.CircleGeometry(2.1, 32), face), a = k * Math.PI / 2;
    c.position.set(Math.sin(a) * 3.42, h - 2.75, Math.cos(a) * 3.42); c.rotation.y = a; g.add(c);
  }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.6, 9, 4), mat(0x4e9a86, .55, .4)); spire.rotation.y = Math.PI / 4; spire.position.y = h + 4.5; spire.castShadow = true; g.add(spire);
  const tip = cyl(.06, .06, 3, mat(0xd9b44a, .3, .8), 6); tip.position.y = h + 10.2; g.add(tip);
  for (let k = 0; k < 4; k++) {                                                  // tall arched windows (dark slits)
    const a = k * Math.PI / 2, wv = box(1.1, 6, .1, mat(0x2b2f36, .4), 0, h * .45 + 5, 0);
    wv.position.x = Math.sin(a) * 3.02; wv.position.z = Math.cos(a) * 3.02; wv.rotation.y = a; g.add(wv);
  }
  return g;
}

// ---- the client's café -----------------------------------------------------

/** Corner café with a big sign, a terrace of parasol tables and planters out front. */
export function cafe({ name = '카페 모퉁이' } = {}) {
  const g = shopHouse({ w: 11, d: 8, h: 7.5, seed: 77, walls: [0xf3e6cf], awnings: [0x2f7a5a], signs: ['COFFEE'] });
  const big = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 1.3), new THREE.MeshStandardMaterial({ map: signTex(name, '#2f7a5a', '#fffaf0'), emissive: 0xffffff, emissiveIntensity: .2, emissiveMap: signTex(name, '#2f7a5a', '#fffaf0') }));
  big.position.set(0, 8.4, 4.2); g.add(big);
  const wood = mat(0x8a5a36, .7), white = mat(0xfaf7ef, .6), green = mat(0x4f8f3a, .9);
  const cloth = [0xf07c4f, 0xf7f2e4, 0x2f7a5a];
  for (let k = 0; k < 3; k++) {
    const t = new THREE.Group(), x = -3.6 + k * 3.6;
    t.add(cyl(.45, .45, .06, white, 14).translateY(.75), cyl(.04, .04, .75, white, 6).translateY(.37));
    t.add(cyl(.035, .035, 2.4, white, 6).translateY(1.2));
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.5, .55, 8, 1, true), new THREE.MeshStandardMaterial({ color: cloth[k], roughness: .8, side: THREE.DoubleSide }));
    umb.position.y = 2.35; umb.castShadow = true; t.add(umb);
    for (const s of [-1, 1]) t.add(box(.42, .06, .42, wood, s * .75, .45, 0), box(.42, .5, .05, wood, s * .75 + s * .2, .7, 0));
    t.position.set(x, 0, 6.3); g.add(t);
  }
  for (const x of [-5, 5]) {                                                      // planters with a small shrub
    g.add(box(1.2, .6, .6, wood, x, .3, 8.6));
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 1), green); b.position.set(x, .95, 8.6); b.castShadow = true; g.add(b);
  }
  return g;
}

/** Landmark builders by `kind` (theme: scenery.landmarks). */
export const LANDMARKS = { ferris: ferrisWheel, clocktower: clockTower, cafe };

// ---- roadside: classic lamp and bunting -------------------------------------

/** Black cast-iron lamp post with a glowing globe and a small base. Origin at the base. */
export function classicLamp(poleM) {
  const g = new THREE.Group(), black = mat(0x22262b, .45, .5);
  g.add(cyl(.2, .24, .6, black, 10).translateY(.3), cyl(.07, .09, 4, poleM ?? black, 10).translateY(2.4));
  g.add(cyl(.16, .1, .3, black, 10).translateY(4.45));
  const globe = new THREE.Mesh(new THREE.SphereGeometry(.32, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffd58a, emissiveIntensity: 1.3, roughness: .3 }));
  globe.position.y = 4.85; g.add(globe);
  g.add(cyl(.05, .18, .2, black, 10).translateY(5.2));
  return g;
}

/** A sagging line of triangle pennants between two poles `span` m apart (along local x). */
export function bunting(span, colors, seed = 1) {
  const r = rngOf(seed), g = new THREE.Group(), poleM = mat(0x5a4a3a, .7), H = 5.6, sag = 1.1;
  for (const s of [-1, 1]) g.add(cyl(.06, .08, H + .2, poleM, 6).translateX(s * span / 2).translateY((H + .2) / 2));
  const at = t => new THREE.Vector3((t - .5) * span, H - sag * 4 * t * (1 - t), 0);
  const pts = []; for (let i = 0; i <= 24; i++) pts.push(at(i / 24));
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x3a3a3a })));
  const n = Math.round(span / .7), pos = [], col = [], c = new THREE.Color();
  for (let i = 1; i < n; i++) {
    const a = at((i - .35) / n), b = at((i + .35) / n), tip = at(i / n).add(new THREE.Vector3(0, -.55, 0));
    pos.push(...a.toArray(), ...b.toArray(), ...tip.toArray());
    c.set(colors[Math.floor(r() * colors.length)]); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const flags = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 })); flags.castShadow = true; g.add(flags);
  return g;
}

