// 🚇 Tunnel / underpass with a height limit: a low concrete ceiling over the
// road. In the truck-bed physics world the ceiling is a real moving slab, so
// cargo stacked higher than the limit is struck by its front edge, shoved
// backwards, scraped along and knocked over. While loading, a red plane over
// the bed marks the limit, and departing with anything taller asks first.
// Short ones (< 40 m) are underpasses below an elevated road; longer ones are
// tunnels under an earth mound.
//   contract: tunnels: [[from, to, limit m above the road], ...]   (from / to are fractions)
//   The 1 t truck's bed floor is 1.0 m up, so a 2.9 m limit leaves 1.9 m for cargo.
import * as THREE from 'three';
import { ctx, DS } from '../core/ctx.js';
import { Q } from '../core/util.js';
import { mat, getTex, textTex } from '../render/textures.js';
import { heightSignTex, plateTex } from '../render/mechTextures.js';
import { aabbHalf } from '../physics/worlds.js';
import { ROAD_R, ROAD_S, buildStrip, placeOnRoad, frameAt } from '../world/roadFrame.js';
import { icon } from '../ui/icons.js';
import { art } from '../ui/art.js';

const RS = ROAD_R + ROAD_S, WALL = RS + .35;   // inner face of the side walls
const SLAB = 1.2;                              // ceiling slab thickness (m)
const HALF = .3;                               // half thickness of the physics ceiling
const OVERPASS_MAX = 40;                       // shorter than this: underpass below an elevated road
const BAR_AHEAD = 30, SIGN_AHEAD = 55, WARN_AHEAD = 45;

const SIGHT_STEP = 1;                          // sight lines are sampled this often (m); the shell is ≥ 2 m thick

const clearance = (lim, T) => lim - T.bedY;    // room above the bed floor
let ceilings = [], fade = [], guide = null;
const _x = new THREE.Vector3();

/**
 * Solid volume around the open bore, for camera sight lines: how far it reaches
 * sideways and how high above the road. Underpass: the elevated deck (140 m
 * across, parapets on top). Tunnel: the earth mound (±34 m, hump on the slab).
 */
const shellOf = t => t.b - t.a < OVERPASS_MAX ? { half: 70, top: t.lim + SLAB + .9 } : { half: 34, top: t.lim + SLAB + 3 };

/** Road frames along a tunnel plus a bounding box, built once per course. */
function sightVolume(t) {
  if (t.sight) return t.sight;
  const { half, top } = shellOf(t), frames = [], box = new THREE.Box3();
  for (let s = t.a; s < t.b + 1; s += 1) {
    const f = frameAt(Math.min(s, t.b)); frames.push({ s: Math.min(s, t.b), p: f.p, th: f.th, left: f.left });
    for (const sd of [-1, 1]) box.expandByPoint(f.p.clone().addScaledVector(f.left, sd * half));
    box.expandByPoint(f.p.clone().setY(f.p.y + top)); box.expandByPoint(f.p.clone().setY(f.p.y - 1));
  }
  return t.sight = { t, frames, box, half, top, hint: 0 };
}

/** Nearest road frame to x, walking from the previous answer (sight-line samples move a little at a time). */
function nearestFrame(v, x) {
  const F = v.frames, d2 = i => (x.x - F[i].p.x) ** 2 + (x.z - F[i].p.z) ** 2;
  let i = v.hint, d = d2(i);
  for (;;) {
    if (i > 0 && d2(i - 1) < d) d = d2(--i);
    else if (i < F.length - 1 && d2(i + 1) < d) d = d2(++i);
    else break;
  }
  return F[v.hint = i];
}

/** Part [t0, t1] of the segment a→b (t in 0..1) inside box, or null. */
function clipToBox(a, b, box) {
  let t0 = 0, t1 = 1;
  for (const k of ['x', 'y', 'z']) {
    const d = b[k] - a[k], lo = box.min[k], hi = box.max[k];
    if (Math.abs(d) < 1e-9) { if (a[k] < lo || a[k] > hi) return null; continue; }
    const u = (lo - a[k]) / d, w = (hi - a[k]) / d;
    t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
    if (t0 > t1) return null;
  }
  return [t0, t1];
}

/** True when world point x is inside the tunnel's solid shell (walls, roof, mound, deck), not in the open bore. */
function inShell(v, x) {
  const best = nearestFrame(v, x);
  const dx = x.x - best.p.x, dz = x.z - best.p.z, s = best.s + dx * best.th.x + dz * best.th.z;
  if (s < v.t.a || s > v.t.b) return false;                         // in front of / past a portal
  const o = Math.abs(dx * best.left.x + dz * best.left.z), dy = x.y - best.p.y;
  if (o > v.half || dy > v.top) return false;                       // beside or above the whole structure
  return o > WALL || dy > v.t.lim;                                  // through a side wall or the roof
}

/** The highest point of each loaded item above the bed floor. */
function tallItems(items, room) {
  return items.filter(it => it.state === 'loaded' && it.body).filter(it => {
    const t = it.body.translation(), r = it.body.rotation();
    return t.y + aabbHalf(new Q(r.x, r.y, r.z, r.w), it.def.size).y > room - .01;
  });
}

export default {
  id: 'tunnel', key: 'tunnels', name: '높이 제한', icon: 'height-limit',

  parse: (raw, L) => raw.map(([a, b, lim]) => ({ a: a * L, b: b * L, lim })),

  speedLimit: (list, s, vmax) => list.some(t => s > t.a - 25 && s < t.b) ? Math.min(vmax, 40 / 3.6) : Infinity,

  /** A kinematic slab per tunnel, moving backwards past the bed as the truck drives. */
  localWorld(list, { lw, RAPIER, T }) {
    ceilings = list.map(t => {
      const half = (t.b - t.a) / 2, body = lw.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
      lw.createCollider(RAPIER.ColliderDesc.cuboid(T.w / 2 + .5, HALF, half).setFriction(.6).setRestitution(.05), body);
      const c = { t, body, mid: (t.a + t.b) / 2 }; place(c, 0, T, false); return c;
    });
  },

  cargoPre(list, s) { const T = ctx.truck.spec; for (const c of ceilings) place(c, s, T, true); },

  /** Room above the bed floor under the lowest tunnel (equipment fixed to the bed must stay below it). */
  headroom: (list, T) => clearance(Math.min(...list.map(t => t.lim)), T),

  departCheck(list, items, T) {
    const lim = Math.min(...list.map(t => t.lim)), room = clearance(lim, T), tall = tallItems(items, room);
    if (!tall.length) return null;
    const names = [...new Set(tall.map(it => art(it.def.art) + ' ' + it.def.name))].join(', ');
    return { title: `${icon('height-limit')} 높이 제한보다 높은 짐이 있어요`, text: `${names}<br>터널 높이 제한은 ${+lim.toFixed(2)}m, 적재함 바닥에서 <b>${room.toFixed(2)}m</b>까지예요. 이대로 가면 천장에 부딪힙니다. 눕히거나 낮게 실어 보세요.` };
  },

  onDrive(list, { s, warn }) { list.forEach((t, i) => warn('tn' + i, s > t.a - WARN_AHEAD && s < t.a, `${icon('height-limit')} 높이 제한 ${+t.lim.toFixed(2)}m 구간!`)); },

  /** The walls, roof and mound hide whatever is inside: only the portals can be seen through. */
  sightBlocked(list, a, b) {
    const len = a.distanceTo(b);
    for (const t of list) {
      const v = sightVolume(t), r = clipToBox(a, b, v.box); if (!r) continue;
      const n = Math.max(1, Math.ceil((r[1] - r[0]) * len / SIGHT_STEP));
      for (let i = 0; i <= n; i++) if (inShell(v, _x.lerpVectors(a, b, r[0] + (r[1] - r[0]) * i / n))) return true;
    }
    return false;
  },

  buildRoadside(list, { sign, group, keepOut }) {
    fade = [];
    for (const t of list) {
      sign(t.a - SIGN_AHEAD, -1, 'warnTunnel', .85, 1);
      clearanceBar(group, t.a - BAR_AHEAD, t.lim);
      (t.b - t.a < OVERPASS_MAX ? underpass : tunnelBore)(group, t);
      for (let s = t.a - 10; s <= t.b + 10; s += 8) { const f = frameAt(s); for (const sd of [-1, 1]) keepOut(f.p.x + f.left.x * sd * (RS + 8), f.p.z + f.left.z * sd * (RS + 8), 9); }
    }
  },

  /** Limit plane over the bed while loading; roofs turn see-through while the truck is under them. */
  fx(dt) {
    const C = ctx.course, list = C?.mech?.tunnel, T = ctx.truck?.spec;
    showGuide(!!list && ctx.state === 'load' && T ? list : null, T);
    if (!list) return;
    const inside = (ctx.state === 'drive' || ctx.state === 'arrive') && list.some(t => DS.s > t.a - 12 && DS.s < t.b + 12);
    for (const m of fade) {
      const want = inside ? m.userData.fadeTo : 1; m.opacity += (want - m.opacity) * Math.min(1, dt * 6);
      const see = m.opacity < .98; if (m.transparent !== see) { m.transparent = see; m.depthWrite = !see; m.needsUpdate = true; }
    }
  },

  tag: raw => `${icon('height-limit')} 높이 ${+Math.min(...raw.map(t => t[2])).toFixed(2)}m`,
  routeZones: list => list.map(t => [t.a, t.b, '#8c8f99']),
  routeMarks: list => list.map(t => [t.a, icon('height-limit')]),
};

/** Move a ceiling slab into place for the truck at arc length s (bed frame). */
function place(c, s, T, next) {
  const p = { x: 0, y: clearance(c.t.lim, T) - DS.heave + HALF, z: c.mid - s - T.bedZ };
  if (next) c.body.setNextKinematicTranslation(p); else c.body.setTranslation(p, true);
}

// ---------------------------------------------------------------- loading guide
function showGuide(list, T) {
  if (!list) { if (guide) guide.visible = false; return; }
  const lim = Math.min(...list.map(t => t.lim)), room = clearance(lim, T);
  if (!guide) {
    guide = new THREE.Group();
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }));
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.LineBasicMaterial({ color: 0xff5a3a }));
    guide.add(plane, edge); guide.userData.scaled = [plane, edge];
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); label.scale.set(1.9, .48, 1); guide.add(label); guide.userData.label = label;
  }
  const root = ctx.truck.cargoRoot; if (guide.parent !== root) root.add(guide);
  if (guide.userData.room !== room) {
    guide.userData.room = room; const lm = guide.userData.label.material;
    lm.map?.dispose(); lm.map = textTex([`🚇 높이 제한 ${+lim.toFixed(2)}m (짐 ${room.toFixed(2)}m)`], 'rgba(200,30,20,.88)', '#fff', 512, 128, 'bold 40px sans-serif'); lm.needsUpdate = true;
  }
  for (const o of guide.userData.scaled) o.scale.set(T.w + .3, 1, T.l + .3);
  guide.position.y = room; guide.userData.label.position.set(0, .35, -T.l / 2 - .3);
  guide.visible = true;
}

// ---------------------------------------------------------------- world building
const concrete = () => new THREE.MeshStandardMaterial({ map: getTex('concrete'), color: 0xc9c6bf, roughness: .9 });
const ROOF_SEE = .16;                          // roof opacity while the truck is under it
/** Register a roof material that turns see-through (to opacity `to`) while the truck is under it. */
// fading walls turn see-through around the truck: kept out of static batches (render/mergeStatic.js)
const fadeMat = (m, to = ROOF_SEE) => { m.userData.fadeTo = to; m.userData.noMerge = true; fade.push(m); return m; };
const meshIn = (group, geo, m, shadow = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = shadow; o.receiveShadow = true; o.userData.noOcclude = true; group.add(o); return o; };

/** Side walls, the ceiling underside with light strips, and the slab top. */
function shell(group, t, topDy) {
  const wallM = concrete(); wallM.side = THREE.DoubleSide;
  for (const sd of [-1, 1]) meshIn(group, buildStrip([{ o: sd * WALL, dy: -.2, u: 0 }, { o: sd * WALL, dy: t.lim, u: 1 }], t.a, t.b, { vScale: 4 }), wallM);
  const ceilM = fadeMat(new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: .95, side: THREE.DoubleSide }));
  meshIn(group, buildStrip([{ o: -WALL - .4, dy: t.lim, u: 0 }, { o: WALL + .4, dy: t.lim, u: 1 }], t.a, t.b, { ds: 2 }), ceilM);
  const topM = fadeMat(concrete()); topM.side = THREE.DoubleSide;
  meshIn(group, buildStrip([{ o: -WALL - .4, dy: topDy, u: 0 }, { o: WALL + .4, dy: topDy, u: 1 }], t.a, t.b, { ds: 2, vScale: 4 }), topM);
  for (const sd of [-1, 1]) meshIn(group, buildStrip([{ o: sd * (WALL + .4), dy: t.lim, u: 0 }, { o: sd * (WALL + .4), dy: topDy, u: 1 }], t.a, t.b, { ds: 2 }), topM);
  // the light strips hang under the ceiling, so they go with it; fully, because even faint
  // they read as dashed lane paint floating over the see-through roof
  const lightM = fadeMat(new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffd88a, emissiveIntensity: 1.6 }), 0);
  for (const sd of [-1, 1]) for (let s = t.a + 2; s < t.b - 2; s += 6)
    meshIn(group, buildStrip([{ o: sd * (ROAD_R - .5), dy: t.lim - .03, u: 0 }, { o: sd * (ROAD_R - .2), dy: t.lim - .03, u: 1 }], s, s + 3, { ds: 3 }), lightM, false);
}

/** Portal face at s with the height sign and a yellow-black band under the lintel. */
function portal(group, s, lim, w, h, faceMat, name) {
  const g = new THREE.Group(), stripes = new THREE.MeshStandardMaterial({ map: getTex('stripes'), roughness: .6 });
  for (const sd of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w - WALL, lim + h + .2, .8), faceMat); b.position.set(sd * (WALL + (w - WALL) / 2), (lim + h) / 2 - .1, 0); b.castShadow = b.receiveShadow = true; g.add(b); }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2 * WALL + .02, h, .8), faceMat); lintel.position.y = lim + h / 2; lintel.castShadow = true; g.add(lintel);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(2 * WALL, .32), stripes); band.position.set(0, lim + .16, -.41); band.rotation.y = Math.PI; g.add(band);
  const sgn = new THREE.Mesh(new THREE.CircleGeometry(.55, 32), new THREE.MeshStandardMaterial({ map: heightSignTex(lim), roughness: .5 })); sgn.position.set(-1.2, lim + .75, -.42); sgn.rotation.y = Math.PI; g.add(sgn);
  if (name) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .8), new THREE.MeshStandardMaterial({ map: plateTex(name, '#1f5f3a'), roughness: .5 })); p.position.set(1.4, lim + .8, -.42); p.rotation.y = Math.PI; g.add(p); }
  g.traverse(o => { o.userData.noOcclude = true; });
  placeOnRoad(g, s, 0); group.add(g);
  return g;
}

/** Steel gantry with a hanging clearance bar at the limit height, before the entrance. */
function clearanceBar(group, s, lim) {
  const g = new THREE.Group(), post = mat(0xe8c21c, .5, .3), stripes = new THREE.MeshStandardMaterial({ map: getTex('stripes'), roughness: .6 });
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.25, lim + 1.4, .25), post); p.position.set(sd * (RS + .2), (lim + 1.4) / 2, 0); p.castShadow = true; g.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(2 * RS + .65, .25, .25), post); top.position.y = lim + 1.4; g.add(top);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2 * RS, .22, .14), stripes); bar.position.y = lim + .11; bar.castShadow = true; g.add(bar);
  for (const x of [-RS * .6, RS * .6]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.17, 4), mat(0x555a60, .4, .8)); ch.position.set(x, lim + .8, 0); g.add(ch); }
  const sgn = new THREE.Mesh(new THREE.CircleGeometry(.5, 32), new THREE.MeshStandardMaterial({ map: heightSignTex(lim), roughness: .5 })); sgn.position.set(0, lim + .82, -.14); sgn.rotation.y = Math.PI; g.add(sgn);
  placeOnRoad(g, s, 0); group.add(g);
}

/** Short: concrete underpass below an elevated road crossing at right angles (deck, parapets, piers, traffic). */
function underpass(group, t) {
  const top = t.lim + SLAB; shell(group, t, top);
  const faceM = concrete();
  portal(group, t.a, t.lim, WALL + 1.5, SLAB, faceM); portal(group, t.b, t.lim, WALL + 1.5, SLAB, faceM).rotation.y += Math.PI;
  const g = new THREE.Group(), deckM = fadeMat(concrete()), len = 140, w = t.b - t.a + .6;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(len, SLAB, w), deckM); deck.position.y = t.lim + SLAB / 2; deck.receiveShadow = true; g.add(deck);
  const asph = new THREE.Mesh(new THREE.BoxGeometry(len, .05, w - 1.2), fadeMat(new THREE.MeshStandardMaterial({ color: 0x3c3f44, roughness: .9 }))); asph.position.y = top + .03; g.add(asph);
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(len, .9, .35), deckM); p.position.set(0, top + .45, sd * (w / 2 - .17)); p.castShadow = true; g.add(p); }
  const pierM = concrete();
  for (let x = -len / 2 + 10; x < len / 2; x += 20) {
    if (Math.abs(x) < WALL + 3) continue;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.1, 30, 12), pierM); p.position.set(x, t.lim - 15, 0); p.castShadow = true; g.add(p);
  }
  const carCols = [0xe8453c, 0xf2f2f0, 0x2d6fd1, 0x30343a, 0xf2c230];
  for (let k = 0; k < 6; k++) {                                     // a few parked-looking cars on the deck
    const c = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.3, 1.8), mat(carCols[k % 5], .4, .3)); c.position.set(-50 + k * 19 + (k % 2) * 4, top + .7, (k % 2 ? 1 : -1) * w * .2); c.castShadow = true; g.add(c);
  }
  g.traverse(o => { o.userData.noOcclude = true; });
  placeOnRoad(g, (t.a + t.b) / 2, 0); group.add(g);
}

/** Long: tunnel under an earth mound, with concrete portals. */
function tunnelBore(group, t) {
  const top = t.lim + SLAB; shell(group, t, top);
  const faceM = concrete();
  portal(group, t.a, t.lim, WALL + 7, 3.2, faceM, '터널'); portal(group, t.b, t.lim, WALL + 7, 3.2, faceM).rotation.y += Math.PI;
  const C = ctx.course, earth = new THREE.Color(C.TH.terrain.cols.a);
  const ground = (s, f, o) => C.heightAt(f.p.x + f.left.x * o, f.p.z + f.left.z * o) - f.p.y;
  const cols = [-34, -20, -10, -WALL - .5, 0, WALL + .5, 10, 20, 34].map((o, i, a) => {
    const k = 1 - Math.abs(o) / 34, hump = top + 2.6 * Math.sqrt(Math.max(0, k)) + .4;
    const edge = i === 0 || i === a.length - 1;
    return { o, u: i / 2, dy: edge ? ground : (s, f) => Math.max(hump, ground(s, f, o) + .2) };
  });
  const mound = buildStrip(cols, t.a + .4, t.b - .4, { ds: 3, vScale: 6 });
  meshIn(group, mound, fadeMat(new THREE.MeshStandardMaterial({ map: getTex('grain'), color: earth, roughness: 1, side: THREE.DoubleSide })));
}
