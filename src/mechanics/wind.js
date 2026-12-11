// 💨 Strong wind: a gusty crosswind in marked zones. Only the part of an item
// that sticks out above the side rail catches it (F = ½ρv²·Cd·area), so tall
// furniture with a low rail is what gets pushed over.
//   contract: wind: [[from, to, speed m/s, dir ±1], ...]   (from / to are fractions)
import * as THREE from 'three';
import { ctx, DS, DBG } from '../core/ctx.js';
import { Q, noise1, clamp } from '../core/util.js';
import { scene } from '../render/stage.js';
import { getTex } from '../render/textures.js';
import { aabbHalf } from '../physics/worlds.js';
import { frameAt, placeOnRoad } from '../world/roadFrame.js';
import { icon } from '../ui/icons.js';

const AIR_DENSITY = 1.2, DRAG_COEF = 1.15;
const RAMP = 15;                    // wind builds up / dies down over this many metres at zone ends
const WARN_AHEAD = 30, SIGN_AHEAD = 26;

/** Crosswind at arc length s and time t, or null outside wind zones. */
export function windAt(s, t, zones = ctx.course?.mech?.wind || []) {
  for (const w of zones) if (s > w[0] && s < w[1]) {
    const e = Math.min(1, (s - w[0]) / RAMP, (w[1] - s) / RAMP);
    const gust = .62 + .3 * Math.sin(t * 1.3) + .35 * noise1(t * 1.1, 4);
    return { v: w[2] * e * Math.max(.15, gust), dir: w[3] };
  }
  return null;
}

let cur = null;   // wind for the current physics step

export default {
  id: 'wind', key: 'wind', name: '강풍', icon: 'wind',

  parse: (raw, L) => raw.map(([a, b, v, dir]) => [a * L, b * L, v, dir]),

  cargoPre(zones, s, t) {
    cur = windAt(s, t, zones);
    DS.wind = cur ? cur.v : 0; DS.windDir = cur ? cur.dir : 0;
  },

  cargoForce(zones, it, b, T) {
    if (!cur) return;
    const t = b.translation(), r = b.rotation(), h = aabbHalf(new Q(r.x, r.y, r.z, r.w), it.def.size);
    const bot = Math.max(t.y - h.y, T.railH), top = t.y + h.y, eh = top - bot;   // only above the side rail
    if (eh <= 0) return;
    const F = .5 * AIR_DENSITY * cur.v * cur.v * DRAG_COEF * eh * 2 * h.z; DBG.wind[it.type] = Math.round(F);
    b.addForceAtPoint({ x: F * cur.dir, y: 0, z: 0 }, { x: t.x, y: (bot + top) / 2, z: t.z }, true);
  },

  onDrive(zones, { s, warn }) { zones.forEach((w, i) => warn('w' + i, s > w[0] - WARN_AHEAD && s < w[0], `${icon('wind')} 강풍 구간 진입!`)); },

  /** Warning sign + striped wind sock leaning downwind. */
  buildRoadside(zones, { sign, group, postM, RS }) {
    for (const w of zones) {
      sign(w[0] - SIGN_AHEAD, -1, 'warnWind', .85, 1);
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 5, 8), postM); post.position.y = 2.5; post.castShadow = true;
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(.32, .14, 1.6, 12, 1, true), new THREE.MeshStandardMaterial({ map: getTex('stripes'), side: THREE.DoubleSide, color: 0xffb0a0, roughness: .8 }));
      sock.rotation.z = -Math.PI / 2 * w[3] * .9; sock.position.set(.8 * w[3], 4.75, 0); sock.castShadow = true;
      g.add(post, sock); placeOnRoad(g, w[0] + 10, (RS + 1.2) * (w[3] > 0 ? -1 : 1)); group.add(g);
    }
  },

  fx: updateWindFX,

  tag: () => `${icon('wind')} 강풍`,
  routeZones: zones => zones.map(w => [w[0], w[1], '#4fb3ff']),
};

// ---------------------------------------------------------------- wind streaks
let windLines = null;

function setupWind() {
  const n = 160, p = new Float32Array(n * 6);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  windLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  windLines.frustumCulled = false; windLines.userData.seeds = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random()]);
  scene.add(windLines);
}
setupWind();

function updateWindFX() {
  const w = DS.wind, st = ctx.state;
  windLines.material.opacity = (st === 'drive' || st === 'arrive') ? clamp(w / 22, 0, .55) : 0;
  if (windLines.material.opacity <= 0) return;
  const p = windLines.geometry.attributes.position.array, f = frameAt(DS.s), dir = f.left.clone().multiplyScalar(DS.windDir);
  const t = DS.t; const seeds = windLines.userData.seeds;
  for (let i = 0; i < seeds.length; i++) {
    const [a, b, c] = seeds[i]; const ph = ((t * w * .08 + a) % 1) * 2 - 1;
    const base = f.p.clone().addScaledVector(dir, ph * 25).addScaledVector(f.th, (b - .5) * 40); base.y += .5 + c * 6;
    const e = base.clone().addScaledVector(dir, 1.2 + w * .06);
    p.set([base.x, base.y, base.z, e.x, e.y, e.z], i * 6);
  }
  windLines.geometry.attributes.position.needsUpdate = true;
}
