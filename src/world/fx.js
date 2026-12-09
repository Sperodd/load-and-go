// Weather effects: falling snow around the camera and wind streaks.
import * as THREE from 'three';
import { ctx, DS } from '../core/ctx.js';
import { clamp } from '../core/util.js';
import { scene, camera } from '../render/stage.js';
import { frameAt } from './roadFrame.js';

let snowPts = null, windLines = null;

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

export function updateFX(dt) { updateSnow(dt); updateWindFX(dt); }
