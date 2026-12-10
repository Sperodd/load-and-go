// Weather and light effects from the theme: falling snow, rain streaks, and the
// truck's headlights on night maps. Mechanic effects (wind streaks, splashes, ...)
// live in src/mechanics/ and are updated from here.
import * as THREE from 'three';
import { ctx } from '../core/ctx.js';
import { V3 } from '../core/util.js';
import { scene, camera } from '../render/stage.js';
import { mechanicsFX } from '../mechanics/index.js';

let snowPts = null;

export function setSnow(on) {
  if (on && !snowPts) {
    const n = 4000, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 80; p[i * 3 + 1] = Math.random() * 40; p[i * 3 + 2] = (Math.random() - .5) * 80; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    snowPts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .16, transparent: true, opacity: .9, depthWrite: false }));
    snowPts.frustumCulled = false; scene.add(snowPts);
  }
  if (snowPts) snowPts.visible = on;
}

function updateSnow(dt) {
  if (!snowPts || !snowPts.visible) return;
  const a = snowPts.geometry.attributes.position, p = a.array, c = camera.position, t = performance.now() / 1000;
  for (let i = 0; i < p.length; i += 3) {
    p[i + 1] -= dt * (2.2 + (i % 7) * .15); p[i] += Math.sin(t + i) * dt * .4;
    const dx = p[i] - c.x, dy = p[i + 1] - c.y, dz = p[i + 2] - c.z;
    if (dy < -15) p[i + 1] += 40; if (dx > 40) p[i] -= 80; if (dx < -40) p[i] += 80; if (dz > 40) p[i + 2] -= 80; if (dz < -40) p[i + 2] += 80;
  }
  a.needsUpdate = true;
}

// ---------------------------------------------------------------- rain
let rain = null;
const RAIN_N = 2200, RAIN_LEN = .9, RAIN_V = 22;

export function setRain(on) {
  if (on && !rain) {
    const p = new Float32Array(RAIN_N * 6);
    for (let i = 0; i < RAIN_N; i++) { const x = (Math.random() - .5) * 70, y = Math.random() * 30, z = (Math.random() - .5) * 70; p.set([x, y, z, x + .08, y - RAIN_LEN, z + .04], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaec4dc, transparent: true, opacity: .45, depthWrite: false }));
    rain.frustumCulled = false; scene.add(rain);
  }
  if (rain) rain.visible = on;
}

function updateRain(dt) {
  if (!rain || !rain.visible) return;
  const a = rain.geometry.attributes.position, p = a.array, c = camera.position;
  for (let i = 0; i < p.length; i += 6) {
    const dy = -RAIN_V * dt; p[i + 1] += dy; p[i + 4] += dy;
    let ox = 0, oy = 0, oz = 0;
    if (p[i + 1] - c.y < -12) oy = 30; if (p[i] - c.x > 35) ox = -70; if (p[i] - c.x < -35) ox = 70; if (p[i + 2] - c.z > 35) oz = -70; if (p[i + 2] - c.z < -35) oz = 70;
    if (ox || oy || oz) for (const k of [0, 3]) { p[i + k] += ox; p[i + k + 1] += oy; p[i + k + 2] += oz; }
  }
  a.needsUpdate = true;
}

// ---------------------------------------------------------------- headlights (night maps)
let heads = null;

export function setNight(on) {
  if (on && !heads) {
    heads = [-1, 1].map(() => {
      const l = new THREE.SpotLight(0xfff2d8, 60, 70, .42, .55, 1.4); l.castShadow = false;
      scene.add(l, l.target); return l;
    });
  }
  if (heads) for (const l of heads) l.visible = on;
}

function updateHeadlights() {
  if (!heads || !heads[0].visible || !ctx.truck) return;
  const T = ctx.truck.spec, g = ctx.truck.group, front = T.cabRear + T.cabLen;
  heads.forEach((l, i) => {
    const x = (i ? 1 : -1) * (T.w / 2 - .25);
    l.position.copy(g.localToWorld(new V3(x, T.wheelR + .55, front + .1)));
    l.target.position.copy(g.localToWorld(new V3(x * 1.5, 0, front + 26)));
  });
}

export function updateFX(dt) { updateSnow(dt); updateRain(dt); updateHeadlights(); mechanicsFX(dt); }
