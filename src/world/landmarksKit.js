// Landmarks built with the painted kit (world/setKit.js): the body of each one is a
// single mesh, plus a sign and, for some, one moving part. Same rules as landmarks.js:
// origin on the ground, front towards local +z, optional userData.update(now).
import * as THREE from 'three';
import { canvasTex } from '../render/textures.js';
import { bx, cy, cn, bl, dome, roof, rod, at, rep, pane, kitMesh } from './setKit.js';

const PI = Math.PI, WHITE = 0xf7f7f2, WOOD = 0x8f6238, STEEL = 0x9aa1a8, SNOW = 0xf8fbff, LIT = 0xffd98a, GLASS = 0x5f8299;

/** Sign board with text, w × h m, centre at (x, y, z). */
function board(text, bg, fg, w, h, x, y, z, ry = 0) {
  const H = 128, W = Math.round(H * w / h), tex = canvasTex(W, H, g => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(9, 9, W - 18, H - 18);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 66px sans-serif'; g.fillText(text, W / 2, H / 2 + 4, W - 50);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .2, roughness: .6 }));
  m.position.set(x, y, z); m.rotation.y = ry; return m;
}
/** Plain windows on both side walls: hx = half width of the house, ys = floor heights, zs = positions along the wall. */
const sideWindows = (hx, ys, zs, lit = 0, cx = 0) => [-1, 1].flatMap(s => ys.flatMap((y, i) => zs.map((z, k) => bx((i + k) % 3 < lit ? LIT : GLASS, .12, 1.3, 1.4, cx + s * hx, y, z))));
const group = (...o) => { const g = new THREE.Group(); g.add(...o); return g; };
/** Part that turns about its local z axis (blades) at (x, y, z). */
function spinner(g, mesh, x, y, z, speed) {
  const s = new THREE.Group(); s.position.set(x, y, z); s.add(mesh); s.userData.dynamic = true; g.add(s);
  g.userData.update = now => { mesh.rotation.z = now / 1000 * speed; }; return g;
}

// ---- contract 1: student quarter -----------------------------------------------------

/** School behind a low wall with a gate, a clock gable and a flag. */
export function school({ name = '한빛대학교' } = {}) {
  const brick = 0xb8674a, stone = 0xe9dcc4;
  const m = kitMesh(bx(brick, 34, 12, 9, 0, -2, -8), bx(stone, 34.6, .5, 9.6, 0, 9.9, -8), bx(stone, 34.4, .4, 9.4, 0, 3.2, -8), bx(brick, 8, 14.6, 10.4, 0, -2, -7.6), at(roof(0x4e9a86, 11.2, 3, 9, 0, 12.6, 0), 0, 0, -7.6, PI / 2),
    [-1, 1].flatMap(s => rep(5, i => [0, 3.4, 6.7].map(y => bx(GLASS, 1.7, 1.8, .12, s * (5.6 + i * 2.45), y + .9, -3.46)))), rep(3, i => [3.9, 7.2].map(y => bx(GLASS, 1.3, 2, .12, -2.2 + i * 2.2, y, -2.36))), bx(0x5a3a22, 2.6, 2.7, .14, 0, 0, -2.36), bx(stone, 4.6, .35, 2.2, 0, 2.9, -1.4), [-1.9, 1.9].map(x => cy(stone, .22, .22, 3, x, 0, -.6, 8)), cy(WHITE, 1.15, 1.15, .14, 0, 9.45, -2.36, 16, [PI / 2, 0, 0]), bx(0x22262b, .09, .8, .05, 0, 9.5, -2.26), bx(0x22262b, .55, .09, .05, .25, 9.5, -2.26),
    [-1, 1].map(s => [bx(0xcfc4ae, 12.4, 1.1, .35, s * 10.4, -.2, 5), bx(stone, 12.5, .12, .5, s * 10.4, .9, 5), bx(brick, 1, 3, 1, s * 3.8, -.2, 5), bx(stone, 1.2, .25, 1.2, s * 3.8, 2.8, 5)]), bx(0xcdbfa8, 5, .16, 7, 0, -.08, 1.6), cy(STEEL, .06, .08, 8, 7, 0, 1, 6), bx(0x2f6fb5, 1.6, 1, .04, 7.85, 6.8, 1), [-11, -7.5, 11.5].map(x => [bl(0x5fae48, 1.5, x, 2.9, 1.4), cy(0x5e4330, .14, .2, 2, x, 0, 1.4, 6)]));
  return group(m, board(name, '#6b2f1f', '#fff4dc', 2.9, .62, -5.9, .42, 5.2), board(name, '#2b2f36', '#ffe9b8', 6, .95, 0, 11.3, -2.3));
}
/** New studio flats, the first client's new home: brick floors on pillars with outside stairs. */
export function studioFlats({ name = '새봄 원룸' } = {}) {
  const wall = 0xd9b79a, dark = 0x6d4a3a;
  const m = kitMesh(bx(0x9b9790, 13, .3, 10, 0, -.15, 0), bx(dark, 5, 5.6, 7, -3.6, -2.6, -.6), [[5.6, 2.4], [5.6, -3.6], [1.6, 2.4]].map(([x, z]) => bx(0xc9c4ba, .5, 3, .5, x, 0, z)), bx(wall, 12.6, 9, 7.4, 0, 3, -.6), [3, 6, 9, 12].map(y => bx(WHITE, 13, .28, 7.8, 0, y - .14, -.6)), bx(dark, 2.3, 9.4, .3, -3.6, 3, 3.1),
    rep(3, f => [-.2, 2.6, 5.2].map(x => [pane(x, 4 + f * 3, 3.14, 1.5, 1.35, f + x > 3 ? LIT : GLASS), bx(0x3a3f45, 1.9, .06, .06, x, 4.4 + f * 3, 3.75), bx(WHITE, 1.9, .1, .7, x, 3.6 + f * 3, 3.45), [-.9, -.3, .3, .9].map(o => bx(0x3a3f45, .05, .75, .05, x + o, 3.65 + f * 3, 3.75))])),
    sideWindows(6.3, [4, 7, 10], [-2.6, .9], 1), rep(3, f => bx(LIT, 1, 1.2, .08, -3.6, 4.2 + f * 3, 3.28)), bx(0x3d5566, 1.5, 2.2, .1, -3.6, .15, 2.94), bx(0x2f7a5a, 2.6, .18, 1.5, -3.6, 2.5, 3.6), bx(0x9b9790, 3, 1.6, 2.4, -3, 12, -1.4), cy(0x2d8fd1, .9, .9, 1.4, 3, 12, -1.4, 10), bx(0x4c8a3a, 6, .8, .7, 3, 0, 4.9), bx(0x8f6238, .9, 1.1, .5, -6, .15, 3.4));
  return group(m, board(name, '#2f7a5a', '#fffaf0', 4.6, .9, 2.6, 2.4, 3.2));
}

// ---- contract 2: hill village ----------------------------------------------------------

/** White Dutch-style windmill; the sails turn. */
export function windmill({ speed = .35 } = {}) {
  const m = kitMesh(cy(0x9a9388, 3.6, 3.9, 3.4, 0, -2.2, 0, 10), cy(0xf6ecd8, 2, 3.2, 9, 0, 1.2, 0, 10), cy(0xb5472f, 3.9, 3.9, .25, 0, 2.6, 0, 10), rep(10, i => bx(WHITE, .1, .9, .1, Math.sin(i * PI / 5) * 3.75, 2.8, Math.cos(i * PI / 5) * 3.75)), cn(0xb5472f, 2.6, 2.6, 0, 10.2, 0, 10), bx(0x6b4a32, 1.2, 2.2, .3, 0, .2, 3.5), pane(0, 4.6, 2.72, .9, 1.1), pane(0, 7.3, 2.33, .8, .9), rod(0x5a4030, .28, [0, 9.9, 1], [0, 9.9, 3.2], 8));
  const sails = kitMesh(rep(4, i => at([bx(0x6b4a32, .18, 7, .14, 0, 0, 0), bx(0xfdf6e8, 1.3, 5.6, .06, .72, 1.2, 0), rep(6, k => bx(0x6b4a32, 1.35, .07, .1, .7, 1.3 + k * 1.05, .03))], 0, 0, 0).map(g => g.rotateZ(i * PI / 2))), cy(0x5a4030, .4, .4, .4, 0, -.2, 0, 8, [PI / 2, 0, 0]));
  return spinner(group(m), sails, 0, 9.9, 3.3, speed);
}
/** Small white chapel with a steeple; snow: true puts snow on its roofs and light in its windows. */
export function chapel({ snow = false } = {}) {
  const rf = snow ? SNOW : 0x3a5f8a, t = snow ? .4 : .18;
  return group(kitMesh(bx(0x9a9388, 7.6, 2.4, 12.6, 0, -2, -2), bx(WHITE, 7, 5, 12, 0, 0, -2), at([roof(WHITE, 12, 3.6, 7, 0, 5, 0), [-1, 1].map(s => bx(rf, 12.8, t, 5.3, 0, 6.75, s * 2, [s * .8, 0, 0]))], 0, 0, -2, PI / 2), bx(WHITE, 3, 10.5, 3, 0, 0, 4.4), bx(0xd8d2c4, 3.4, .35, 3.4, 0, 10.3, 4.4), cn(rf, 2.5, 5, 0, 10.6, 4.4, 4, [0, PI / 4, 0]), bx(0xd8b04a, .14, 1.5, .14, 0, 15.3, 4.4), bx(0xd8b04a, .8, .14, .14, 0, 16, 4.4),
    bx(0x2b2f36, 1.4, 1.8, .1, 0, 7.8, 5.92), bl(0xd8b04a, .42, 0, 8.4, 5.95, [1, 1.1, .5]), bx(0x6b4a32, 1.5, 2.6, .12, 0, .1, 5.94), bx(0x9a9388, 2.6, .4, 1.6, 0, -.25, 6.6), [-1, 1].flatMap(s => rep(3, i => bx(snow ? LIT : GLASS, .12, 2.2, 1, s * 3.5, 1.4, -6 + i * 3.4))), snow ? [bl(SNOW, 1.3, 3.8, -.1, 5.5, [1.4, .5, 1]), bl(SNOW, 1.2, -4, -.1, 4.4, [1.2, .5, 1.3])] : [[-2.6, 6], [2.6, 6]].map(([x, z]) => bl(0xf07fa0, .6, x, .4, z))));
}
/** The newly-weds' house: cottage with a porch, a flower arch over the path and a garden fence. */
export function newlyHome({ name = '우리 신혼집' } = {}) {
  const wall = 0xfdf3e4, rf = 0xc8584a, arch = rep(13, i => { const a = PI * i / 12; return bl([0xf07fa0, WHITE, 0xff9ab5, 0x5f9c45][i % 4], .34, Math.cos(a) * 1.5, 1.5 + Math.sin(a) * 1.3, 6.5, [1, 1, 1], 0); });
  return group(kitMesh(bx(0x9a9388, 10.4, 2.4, 7.4, 0, -2, -1), bx(wall, 10, 3.6, 7, 0, 0, -1), roof(wall, 10, 3, 7, 0, 3.6, -1), [-1, 1].map(s => bx(rf, 11.2, .2, 5.1, 0, 4.95, -1 + s * 2.05, [s * .71, 0, 0])), bx(0xa8553f, .9, 2.4, .9, 3, 5.2, -2.6), bx(wall, 3, 2.4, 2, -2.6, 4, 1.4), at(roof(rf, 3.2, 1.5, 3.6, 0, 6.3, 0), -2.6, 0, 1.2, PI / 2), pane(-2.6, 4.6, 2.42, 1.2, 1.1),
    sideWindows(5, [1.1], [-2.6, .6]), bx(WHITE, 4, .2, 2, 1.4, -.05, 3.4), bx(rf, 4.4, .16, 2.4, 1.4, 2.75, 3.6, [.14, 0, 0]), [-.4, 3.2].map(x => bx(WHITE, .16, 2.8, .16, x, 0, 4.2)), bx(0x2f7a8a, 1.2, 2.2, .1, 1.4, .12, 2.54), pane(-3, 1.1, 2.54, 1.8, 1.2), pane(4, 1.1, 2.54, 1.1, 1.2), bx(0xe9dcc4, 1.5, .12, 4, 0, -.02, 6.2), [-1.5, 1.5].map(x => bx(WHITE, .14, 1.6, .14, x, 0, 6.5)), arch,
    [-1, 1].flatMap(s => rep(9, i => bx(WHITE, .22, .85, .06, s * (2 + i * .42), -.1, 6.5))), [-1, 1].map(s => bx(WHITE, 3.6, .08, .05, s * 3.7, .45, 6.46)), [-4.6, -3.6, 4.4, 5].map((x, i) => bl(i % 2 ? 0xf2c230 : 0xf07fa0, .4, x, .25, 5.4, [1, .8, 1]))), board(name, '#fff6ea', '#d1495b', 3, .62, 1.4, 3.35, 4.88));
}

// ---- contract 3: coast --------------------------------------------------------------------

/** Wooden pier reaching away from the road (towards −z) into the sea, with a hut and two moored boats. Put it at sea level: y: -.7. */
export function pier({ len = 46 } = {}) {
  const n = Math.floor(len / 4);
  return group(kitMesh(bx(0xa87c50, 3, .22, len, 0, 1.4, -len / 2), rep(Math.floor(len / 1.5), i => bx(i % 2 ? 0x99703f : 0xb58a5c, 3.1, .05, .7, 0, 1.6, -.5 - i * 1.5)), rep(n, i => [-1.4, 1.4].map(x => cy(0x6b4a32, .16, .18, 5.4, x, -3, -2 - i * 4, 6))), rep(n, i => [-1.45, 1.45].map(x => bx(0x6b4a32, .1, .95, .1, x, 1.6, -4 - i * 4))), [-1.45, 1.45].map(x => rod(0xe9dcc0, .04, [x, 2.45, -4], [x, 2.45, -len + 2], 4)),
    bx(0xa87c50, 9, .24, 8, 0, 1.4, -len - 3), [-4, 4].flatMap(x => [-1, -6].map(z => cy(0x6b4a32, .2, .22, 5.4, x, -3, -len + z, 6))), bx(0x4fa3c8, 4, 2.4, 3.2, 0, 1.64, -len - 4.6), [-1, 1].map(s => bx(0xe0503a, 4.8, .14, 2.3, 0, 4.3, -len - 4.6 + s * .9, [s * .5, 0, 0])), bx(WHITE, 1, 1.9, .1, 0, 1.64, -len - 2.96), bl(WHITE, .5, 1.4, 2.6, -len - 2.9, [1, 1, .25]), bl(0xe0503a, .3, 1.4, 2.6, -len - 2.84, [1, 1, .4]),
    [[5.5, -len + 6, 0xd9473f], [-5, -len + 12, 0x2d6fd1]].map(([x, z, c]) => [cy(WHITE, 1.1, .7, .9, x, .35, z, 10), bx(c, 1.9, .2, 3.6, x, 1.1, z), bx(WHITE, 1.9, .7, 3.6, x, .45, z), bx(WHITE, 1.2, 1, 1.2, x, 1.2, z + .4), bx(0x24343a, 1.24, .4, .9, x, 1.65, z + .45)])));
}
/** Seaside guest house, the client of contract 3: white storeys, blue roofs, balconies and a deck. */
export function pension({ name = '바다소리 펜션' } = {}) {
  const blue = 0x2f7fb5;
  return group(kitMesh(bx(0xd8c8a4, 17, 2.4, 12, 0, -2.2, 0), bx(WOOD, 17.4, .25, 4.6, 0, .05, 5.4), bx(WHITE, 10, 6.6, 7.4, -2.6, .2, -1.4), bx(WHITE, 5.6, 9.6, 6.6, 5, .2, -1.6), at([-1, 1].map(s => bx(blue, 10.8, .2, 4.6, 0, 7.9, s * 1.95, [s * .55, 0, 0])), -2.6, 0, -1.4), roof(WHITE, 10, 2.2, 7.4, -2.6, 6.8, -1.4), cn(blue, 5.1, 2.9, 5, 9.8, -1.6, 4, [0, PI / 4, 0]),
    sideWindows(2.8, [1.4, 4.4, 7.4], [-3.2, 0], 1, 5), sideWindows(5, [1.4, 4.4], [-3.4, .4], 0, -2.6), [1.2, 4.3].flatMap(y => [-5.6, -2.6, .3].map(x => [pane(x, y, 2.34, 1.9, 1.7, GLASS, 0xdfe9ee), bx(WHITE, 2.4, .12, 1.1, x, y - .35, 2.9), bx(blue, 2.4, .07, .07, x, y + .65, 3.42), rep(5, i => bx(blue, .06, 1, .06, x - 1.1 + i * .55, y - .3, 3.42))])).flat(3), [1.2, 4.3, 7.2].map(y => pane(5, y, 1.74, 2.4, 1.5, y > 7 ? LIT : GLASS, 0xdfe9ee)), [-6.6, -3.4].map((x, i) => [cy(WHITE, .05, .05, 2.4, x, .3, 6, 6), cn(i ? 0xf2b21c : 0xe0503a, 1.4, .5, x, 2.3, 6, 8), cy(WOOD, .5, .5, .07, x, 1, 6, 10)]), [2.2, 7.6].map(x => [cy(0xb5653a, .4, .3, .6, x, .3, 7, 8), bl(0x4f9a3c, .55, x, 1.25, 7)]), rep(8, i => bx(WHITE, .1, .9, .1, -8.4 + i * 2.4 * .75, .2, 7.6)), bx(WHITE, 12.8, .08, .08, -2.1, 1.1, 7.6)), board(name, '#2f7fb5', '#ffffff', 6, 1.1, -2.6, 7.35, 2.6));
}

// ---- contracts 4: mountain ---------------------------------------------------------------------

/** Two-storey log villa under deep snow, lit up for the piano's arrival. */
export function villa({ name = '하늘숲 별장' } = {}) {
  const A = 0x8a5a36, B = 0x6f4529;
  return group(kitMesh(bx(0x7f858e, 14, 3, 9.4, 0, -2.3, -1), rep(10, i => bx(i % 2 ? A : B, 13 + (i % 2) * .5, .6, 8.4, 0, .7 + i * .6, -1)), roof(B, 13, 4.2, 8.4, 0, 6.7, -1), [-1, 1].map(s => bx(SNOW, 14.6, .55, 6.6, 0, 8.65, -1 + s * 2.45, [s * .785, 0, 0])), bx(0x7f858e, 1.3, 5, 1.3, 2.4, 8, -3.4), bx(SNOW, 1.5, .3, 1.5, 2.4, 13, -3.4),
    sideWindows(6.75, [1.6, 4.6], [-2.8, .8], 3), bx(WOOD, 14, .25, 3, 0, .5, 4.4), [-6.6, -2.2, 2.2, 6.6].map(x => bx(B, .28, 3.4, .28, x, .5, 5.6)), bx(SNOW, 14.4, .35, 3.4, 0, 3.8, 4.6, [.1, 0, 0]), [-4.4, 4.4].map(x => pane(x, 1.5, 3.24, 2.6, 1.6, LIT, 0x4a2f1d)), [-4.2, 0, 4.2].map(x => pane(x, 4.6, 3.24, 1.8, 1.5, LIT, 0x4a2f1d)), bx(0x4a2f1d, 1.6, 2.4, .12, 0, .75, 3.26), rep(3, i => bx(0x7f858e, 2.6, .25, .5, 0, -.1 + i * .2, 7 - i * .45)), [-7.4, 7.6].map(x => [cn(0x2d5a3e, 1.3, 2.2, x, .6, 5.4, 7), cn(0x335f45, 1, 1.8, x, 1.8, 5.4, 7), cn(SNOW, .65, 1.1, x, 2.75, 5.4, 7), cy(0x5e4330, .16, .2, .9, x, -.2, 5.4, 6)]), [-3.4, 3.4].map(x => bl(SNOW, 1.2, x, -.1, 7.2, [1.6, .45, 1]))), board(name, '#4a2f1d', '#ffe9b8', 4.4, .9, 0, 3.35, 6.35));
}

// ---- contract 10 ------------------------------------------------------------------------------------

/** Concrete batching plant: two silos, a mixer house and a sloping conveyor. */
export function batchPlant() {
  const c = 0xd8dcdf;
  return group(kitMesh(bx(0xb9b4aa, 22, .4, 14, 0, -.2, 0), [-5, -.8].map((x, i) => [cy(c, 1.8, 1.8, 9, x, 5, -2, 12), cn(c, 1.8, 2.6, x, 2.5, -2, 12, [PI, 0, 0]), cn(0x7a8088, 1.9, 1, x, 14, -2, 12), cy(0x2f7fc0, 1.84, 1.84, 1, x, 11 + i * .01, -2, 12), [0, 1, 2, 3].map(k => rod(0x7a8088, .14, [x + Math.cos(k * PI / 2 + .78) * 1.8, 0, -2 + Math.sin(k * PI / 2 + .78) * 1.8], [x + Math.cos(k * PI / 2 + .78) * 1.6, 6, -2 + Math.sin(k * PI / 2 + .78) * 1.6], 4))]),
    bx(0x2f7fc0, 4.6, 4, 4.6, 4.2, 4, -1.6), bx(c, 4.8, .4, 4.8, 4.2, 8, -1.6), [2.2, 6.2].flatMap(x => [-3.6, .4].map(z => bx(0x7a8088, .3, 4, .3, x, 0, z))), pane(4.2, 5.6, .74, 2, 1), bx(0xf2b21c, 10.6, .5, 1.1, 9, 3.7, -1.6, [0, 0, -.72]), rod(0x7a8088, .12, [9, 0, -1.6], [9, 4, -1.6], 5), [[8, 4, 0xb9a27c], [10, 5.4, 0x9a9388], [-8, 4, 0xb9b4aa]].map(([x, z, k]) => cn(k, 2, 1.9, x, 0, z, 9)), bx(0xf2f2ee, 4, 2.6, 2.4, -8.4, .2, -3.6), pane(-8.4, 1.2, -2.36, 1.6, .9)), board('신도시 레미콘', '#2f7fc0', '#ffffff', 4.4, .9, 4.2, 7.2, .76));
}

// ---- contract 11 -------------------------------------------------------------------------------------

/** Oasis: a blue pool in a ring of reeds and palms, with a striped tent on its bank. */
export function oasis() {
  const palm = (x, z, h, a) => at([rod(0x8f7354, .2, [0, -.3, 0], [.5, h, 0], 6), rep(7, i => { const k = i * .9; return [bx(0x5f9a3a, 2.2, .06, .55, 0, 0, 0)].map(g => g.translate(1.05, 0, 0).rotateZ(-.38).rotateY(k).translate(.5, h, 0)); }), bl(0x8a5a30, .28, .5, h - .25, 0, [1, 1, 1], 0)], x, 0, z, a);
  return group(kitMesh(cy(0xc9a86a, 10.6, 11.6, .5, 0, -.36, 0, 22), cy(0x2f8fa8, 9, 9, .04, 0, .15, 0, 22), cy(0x46b0c0, 6.4, 6.4, .03, .6, .18, .3, 18), rep(26, i => { const a = i * .2417 * 2, q = 9.2 + (i % 3) * .35; return i % 7 > 4 ? null : cn(i % 2 ? 0x7fa64a : 0x5f8f3a, .28, 1.5 + (i % 3) * .4, Math.cos(a) * q, 0, Math.sin(a) * q, 4); }).filter(Boolean), [[-9.6, 2, 6.2, .4], [-8.6, -4.4, 5.2, 2], [-3, -9.8, 6.6, 1.2], [5.4, -8.6, 5.6, 4.2], [10, -2.4, 6.4, 3.1], [9.4, 4.2, 4.8, 5.4]].map(p => palm(...p)), [[-4, 8.6], [3.4, -9.4], [8, 6.4]].map(([x, z]) => bl(0xb8784a, 1, x, .1, z, [1.3, .8, 1]))));
}
/** Natural sandstone arch. */
export function rockArch() {
  const a = 0xb8724a, b = 0xc98558;
  return group(kitMesh(bl(a, 4, -7.5, 1.5, 0, [.95, 1.5, 1]), bl(b, 3.2, -6.6, 7, 0, [1, 1.2, .95]), bl(a, 4.4, 7.4, 1, .4, [1, 1.4, 1]), bl(b, 3, 6.4, 7, .2, [1, 1.3, .9]), bl(a, 3, -3.6, 10.4, 0, [1.5, .75, .9]), bl(b, 3, .6, 11.4, 0, [1.5, .65, .9]), bl(a, 2.8, 4.2, 10.5, .1, [1.4, .75, .9]), bl(b, 1.6, -2, .2, 3.4, [1.3, .8, 1]), bl(a, 1.2, 3, .1, 3.2, [1.2, .8, 1])));
}
/** Old desert fort: crenellated walls, a gate arch and two round towers. */
export function desertFort() {
  const c = 0xd6a66a, d = 0xc08f55, wall = (w, x, z, ry) => at([bx(c, w, 6.6, 1.2, 0, -1.6, 0), rep(Math.floor(w / 1.7), i => bx(c, .9, .8, 1.2, -w / 2 + .9 + i * 1.7, 5, 0)), bx(d, w, .22, 1.35, 0, 4.2, 0)], x, 0, z, ry);
  return group(kitMesh(wall(8, -7, 0, 0), wall(8, 7, 0, 0), wall(13, -11, -6.6, PI / 2), wall(13, 11, -6.6, PI / 2), wall(22, 0, -13, 0), bx(c, 6, 9.6, 2.4, 0, -1.6, 0), bx(0x3a2c20, 2.6, 3.4, .1, 0, 0, 1.22), cy(0x3a2c20, 1.3, 1.3, .1, 0, 3.35, 1.22, 12, [PI / 2, 0, 0]), rep(4, i => bx(c, .8, .8, 2.4, -2.5 + i * 1.66, 8, 0)), [-11, 11].map(x => [cy(c, 2.1, 2.5, 10.6, x, -1.6, 0, 10), cy(d, 2.4, 2.4, .4, x, 8.6, 0, 10), rep(8, i => bx(c, .8, .9, .5, x + Math.sin(i * PI / 4) * 2, 9, Math.cos(i * PI / 4) * 2, [0, i * PI / 4, 0])), bx(0x3a2c20, .5, 1.1, .1, x, 6, 2.22)]), bx(c, 7, 7, 6, 4, -1, -8), dome(0xf4ead5, 2.5, 4, 6, -8), rod(WOOD, .06, [0, 8, 0], [0, 12.4, 0], 5), bx(0xb5352f, 1.7, 1, .04, .9, 11.2, 0)));
}

// ---- contract 12 --------------------------------------------------------------------------------------------

/** Chairlift line parallel to the road: pylons, two cables and hanging chairs (some with skiers). */
export function skiLift({ len = 150, span = 25 } = {}) {
  const n = Math.round(len / span), h = 9, X = i => -len / 2 + i * span;
  return group(kitMesh(rep(n + 1, i => [cy(0x7a8088, .22, .34, h + 2, X(i), -2, 0, 8), bx(0x7a8088, .3, .3, 4.6, X(i), h - .1, 0), [-2.1, 2.1].map(z => bx(0xd9473f, 1.3, .22, .22, X(i), h + .2, z))]), [-2.1, 2.1].map(z => rep(n, i => [0, 1].map(k => rod(0x2b2f36, .045, [X(i) + k * span / 2, h + .42 - (k ? .55 : 0), z], [X(i) + (k + 1) * span / 2, h + .42 - (k ? 0 : .55), z], 4)))),
    rep(n * 2, i => { const x = X(0) + (i + .5) * span / 2, z = i % 2 ? 2.1 : -2.1, y = h - 2.5; return [rod(0x50545a, .05, [x, h + .1, z], [x, y + .9, z], 4), bx(0x2d6fd1, .5, .08, 1.7, x, y, z), bx(0x2d6fd1, .08, .75, 1.7, x - .24, y + .05, z), i % 3 ? [-.4, .4].slice(0, i % 3).map((o, k) => [bx([0xf2b21c, 0xd9473f, 0x57b58a][(i + k) % 3], .4, .75, .5, x, y + .1, z + o), bl(0x22262b, .2, x, y + 1.05, z + o, [1, 1, 1], 0), bx(0x33383f, .25, .6, .4, x + .35, y - .5, z + o), bx(WHITE, 1.5, .05, .12, x + .5, y - .55, z + o)]) : null]; }).flat(4).filter(Boolean),
    [X(0) - 1.5, X(n) + 1.5].map(x => [bx(0xd9473f, 5, 3, 6.4, x, -.6, 0), bx(SNOW, 5.6, .5, 7, x, 2.4, 0), bx(LIT, 2.4, 1, .1, x, .8, 3.22)])));
}

// ---- contract 14 ---------------------------------------------------------------------------------------------

/** Gas plant: columns with platforms, a pipe rack, a furnace and a flare with a flame. */
export function refinery({ name = '사막 가스 플랜트' } = {}) {
  const S = 0xd8dcdf, O = 0xe8a23a, D = 0x7a8088;
  const col = (x, z, r, h) => [cy(S, r, r, h, x, 0, z, 12), bl(S, r, x, h, z, [1, .6, 1]), rep(Math.floor(h / 5), i => [cy(D, r + .75, r + .75, .14, x, 4.2 + i * 5, z, 12), cy(0xf2b21c, r + .75, r + .75, .07, x, 5.2 + i * 5, z, 12)]), rod(D, .1, [x + r + .25, 0, z], [x + r + .25, h, z], 4)];
  const m = kitMesh(bx(0xb9a88a, 34, .4, 18, 0, -.2, -1), col(-11, -4, 1.5, 20), col(-6, -5, 1.1, 15), col(-2.4, -4, .9, 11), rep(5, i => [bx(D, .3, 5, .3, -13 + i * 6, 0, 2), bx(D, .3, 5, .3, -13 + i * 6, 0, 4.4), bx(D, .3, .3, 2.7, -13 + i * 6, 3.4, 3.2), bx(D, .3, .3, 2.7, -13 + i * 6, 5, 3.2)]), [[2.3, S], [3.1, O], [4, S]].flatMap(([z, c]) => [3.9, 5.5].map(y => rod(c, .2, [-14.5, y, z], [12.5, y, z], 7))), rod(O, .25, [-6, 5.4, 2.3], [-6, 5.4, -4], 7), rod(S, .25, [-11, 4, 2.3], [-11, 4, -4], 7),
    bx(0xa85a40, 6, 6, 5, 5, 0, -5), bx(D, 6.3, .3, 5.3, 5, 6, -5), cy(S, .6, .8, 8, 3.6, 6, -5, 10), cy(S, .6, .8, 8, 6.4, 6, -5, 10), bx(0xf2ead8, 5, 3, 3.4, 12.5, 0, -5), pane(12.5, 1.2, -3.24, 2.4, 1), cy(D, .22, .3, 24, 14.8, 0, -1, 8), [0, 1, 2].map(k => rod(D, .05, [14.8, 18, -1], [14.8 + Math.cos(k * 2.1) * 6 * (k ? 1 : .3), 0, -1 + Math.sin(k * 2.1) * 5], 3)));
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.75, 3.2, 7), new THREE.MeshBasicMaterial({ color: 0xffa02e })); flame.position.set(14.8, 25.4, -1);
  const g = group(m, board(name, '#22262b', '#ffcf6a', 7, 1.1, -2, 6.6, 4.8)), hold = new THREE.Group(); hold.userData.dynamic = true; hold.add(flame); g.add(hold);
  g.userData.update = now => { const k = Math.sin(now / 90) * .12 + Math.sin(now / 53) * .1; flame.scale.set(1 + k * .5, 1 + k, 1 + k * .5); };
  return g;
}
/** Nodding oil pump. */
export function pumpjack({ speed = 1.1, phase = 0 } = {}) {
  const c = 0xd9473f, D = 0x33383f;
  const m = kitMesh(bx(0xb9a88a, 10, .4, 4, 0, -.2, 0), [-1, 1].flatMap(s => [rod(D, .16, [-1.2, .2, s], [.3, 4.8, s * .3], 5), rod(D, .16, [1.8, .2, s], [.3, 4.8, s * .3], 5)]), bx(0x7a8088, 2, 1.4, 1.4, -3.4, .2, 0), cy(STEEL, .12, .12, 2.2, 4.1, .2, 0, 6), bx(D, .8, .5, .8, 4.1, .2, 0), [[0, 2, 9.6], [0, -2, 9.6]].map(([x, z, w]) => [bx(0xf2b21c, w, .06, .06, x, 1, z), rep(5, i => bx(0xf2b21c, .07, 1, .07, -4.8 + i * 2.4, .1, z))]));
  const beam = kitMesh(bx(c, 7.4, .5, .5, 0, -.1, 0), bx(c, .9, 1.9, .5, 3.9, -.9, 0), bx(D, 1.4, 1.2, 1, -3.4, -.6, 0));
  const g = group(m), s = new THREE.Group(); s.position.set(.3, 4.9, 0); s.userData.dynamic = true; s.add(beam); g.add(s);
  g.userData.update = now => { beam.rotation.z = Math.sin(now / 1000 * speed + phase) * .24; };
  return g;
}

export const KIT_LANDMARKS = { school, studioFlats, windmill, chapel, newlyHome, pier, pension, villa, batchPlant, oasis, rockArch, desertFort, skiLift, refinery, pumpjack };
