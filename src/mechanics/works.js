// 🚧 Road works: our lane is closed by a taper of drums, so the truck must
// swerve into the other lane and back again shortly after — an S-bend taken
// with a sudden sideways swing each way. The cargo is thrown left, right, left
// and right within a few seconds. Speed limit 30 km/h through the site.
//   contract: works: [[from, to, shift m], ...]   (fractions; shift: how far left the truck moves, default 3.4)
import * as THREE from 'three';
import { ctx } from '../core/ctx.js';
import { canvasTex, mat } from '../render/textures.js';
import { plateTex } from '../render/mechTextures.js';
import { frameAt, placeOnRoad, LANE, ROAD_R } from '../world/roadFrame.js';
import { icon } from '../ui/icons.js';

const TAPER = 17;                   // length of each swerve (m)
const SLOW = 30 / 3.6;
const WARN_AHEAD = 45, SIGN_AHEAD = 60;
// clearances, checked against the 5 t truck (the widest and longest): its corners swing out while it
// turns through a taper, so the drum line keeps DRUM_OFF from the path centre and the site stays on the far side
const DRUM_OFF = 2.6, BOARD_AT = TAPER + 2;

let boards = [];                    // flashing arrow boards (fx)

/** Lateral offset (+ = left) of the truck's path at s. */
function shiftAt(z, s) {
  if (s <= z.a || s >= z.b) return 0;
  const x = Math.min(1, (s - z.a) / TAPER, (z.b - s) / TAPER);
  return z.w * (1 - Math.cos(Math.PI * x)) / 2;
}

let drumTex = null;
const getDrumTex = () => drumTex ??= canvasTex(64, 128, (g, w, h) => {
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f4f4f0' : '#ff6a1a'; g.fillRect(0, i * h / 4, w, h / 4); }
}, true);

export default {
  id: 'works', key: 'works', name: '공사 구간', icon: 'construction',

  parse: (raw, L) => raw.map(([a, b, w = 3.4]) => ({ a: a * L, b: b * L, w })),

  laneShift(list, s) { let y = 0; for (const z of list) y += shiftAt(z, s); return y; },

  speedLimit: (list, s) => list.some(z => s > z.a - 20 && s < z.b + 4) ? SLOW : Infinity,

  onDrive(list, { s, warn }) {
    list.forEach((z, i) => {
      warn('wk' + i, s > z.a - WARN_AHEAD && s < z.a, `${icon('construction')} 공사 구간! 차로가 갑자기 바뀝니다`);
      warn('wx' + i, s > z.b - TAPER - 12 && s < z.b - TAPER, `${icon('corner-up-right')} 원래 차로로 복귀!`);
    });
  },

  /** Drums along the closed lane, an arrow board, and a small work site inside. */
  buildRoadside(list, { sign, group }) {
    boards = [];
    const drumM = new THREE.MeshStandardMaterial({ map: getDrumTex(), roughness: .6 }), dummy = new THREE.Object3D(), drums = [];
    for (const z of list) {
      sign(z.a - SIGN_AHEAD, -1, 'warnWorks', .85, 1);
      // drums: taper in, along the centre line, taper out (they sit just outside the truck's swept path)
      for (let s = z.a - 2; s <= z.b + 2; s += 2.2) {
        const y = shiftAt(z, s), o = -LANE + y - DRUM_OFF;
        if (o < -ROAD_R + .3) continue;
        drums.push([s, o]);
      }
      // the arrow board stands in the closed lane where the taper ends, beside the truck once it has moved over
      // (it used to stand in the open lane ahead of the taper, right in the truck's path)
      board(group, z.a + BOARD_AT, -LANE - .7);
      site(group, z);
    }
    if (!drums.length) return;
    const geo = new THREE.CylinderGeometry(.28, .32, 1, 12).translate(0, .5, 0), im = new THREE.InstancedMesh(geo, drumM, drums.length);
    drums.forEach(([s, o], i) => { const f = frameAt(s); dummy.position.copy(f.p).addScaledVector(f.left, o); dummy.rotation.set(0, i, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
    im.castShadow = true; im.receiveShadow = true; im.userData.obstacle = 'drums'; group.add(im);
  },

  fx() {
    if (!ctx.course?.mech?.works) return;
    const on = Math.floor(performance.now() / 450) % 2 === 0;
    for (const m of boards) m.emissiveIntensity = on ? 2.2 : .15;
  },

  tag: raw => `${icon('construction')} 공사 구간 ×${raw.length}`,
  routeZones: list => list.map(z => [z.a, z.b, '#ff8a1f']),
};

/** Trailer-mounted flashing arrow board pointing left. */
function board(group, s, o) {
  const g = new THREE.Group(), frame = mat(0x2a2d33, .5, .4);
  const tex = canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffcc33';
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(40 + i * 22, h / 2, 7, 0, 7); c.fill(); }
    c.beginPath(); c.moveTo(20, h / 2); c.lineTo(70, h / 2 - 40); c.lineTo(70, h / 2 + 40); c.closePath(); c.fill();
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 2 }); m.userData.live = true; boards.push(m);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), m); face.position.set(0, 2.4, -.08); face.rotation.y = Math.PI;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, .12), frame); back.position.y = 2.4;
  const mast = new THREE.Mesh(new THREE.BoxGeometry(.12, 1.8, .12), frame); mast.position.y = 1.2;
  const trailer = new THREE.Mesh(new THREE.BoxGeometry(1.6, .35, 1.4), mat(0xff8a1f, .6)); trailer.position.y = .55;
  for (const x of [-.75, .75]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .2, 12).rotateZ(Math.PI / 2), mat(0x1c1c1f, .9)); w.position.set(x, .3, 0); g.add(w); }
  for (const o2 of [face, back, mast, trailer]) o2.castShadow = true;
  g.add(face, back, mast, trailer); g.userData.obstacle = 'board'; placeOnRoad(g, s, o); group.add(g);
}

/** Inside the closed lane: a trench with spoil heaps, a mini excavator and a site board. */
function site(group, z) {
  const mid = (z.a + z.b) / 2, span = z.b - z.a - 2 * TAPER - 4;
  if (span < 4) return;
  const yellow = mat(0xf2b31c, .55, .2), dark = mat(0x2a2d33, .6, .3), soil = mat(0x7a5a3c, 1);
  const pit = new THREE.Group();
  const trench = new THREE.Mesh(new THREE.BoxGeometry(1.4, .06, Math.min(span, 14)), mat(0x3a2c20, 1)); trench.position.y = .03; pit.add(trench);
  for (let k = -1; k <= 1; k += 2) { const heap = new THREE.Mesh(new THREE.ConeGeometry(1, .8, 9), soil); heap.position.set(.1, .4, k * Math.min(span, 14) * .3); heap.scale.set(1, 1, 1.6); heap.castShadow = true; pit.add(heap); }
  pit.userData.obstacle = 'pit'; placeOnRoad(pit, mid, -LANE - .8); group.add(pit);
  const ex = new THREE.Group();
  const tracks = new THREE.Mesh(new THREE.BoxGeometry(1.5, .45, 2.1), dark); tracks.position.y = .23;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 1.4), yellow); cab.position.set(0, 1.05, -.2);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(.22, .22, 2.2), yellow); boom.position.set(.3, 1.7, 1.1); boom.rotation.x = -.5;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(.18, .18, 1.5), yellow); arm.position.set(.3, 1.6, 2.4); arm.rotation.x = .9;
  const bucket = new THREE.Mesh(new THREE.BoxGeometry(.6, .4, .4), dark); bucket.position.set(.3, .75, 2.75);
  for (const o of [tracks, cab, boom, arm, bucket]) { o.castShadow = true; ex.add(o); }
  ex.userData.obstacle = 'excavator'; placeOnRoad(ex, mid + Math.min(span, 14) * .5 + 2, -LANE - .9, 0, Math.PI * .85); group.add(ex);
  const brd = new THREE.Group(), p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .9), new THREE.MeshStandardMaterial({ map: plateTex('도로 공사 중', '#ff8a1f', '#1d1f24'), roughness: .6 }));
  p.position.set(0, 1.6, 0); p.rotation.y = Math.PI; brd.add(p);
  for (const x of [-1.1, 1.1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.08, 2, .08), dark); l.position.set(x, 1, .02); brd.add(l); }
  placeOnRoad(brd, z.a + TAPER + 3, -ROAD_R - .6); group.add(brd);
}
