// Weather effects: falling snow around the camera (snow theme).
// Mechanic effects (wind streaks, ...) live in src/mechanics/ and are updated from here.
import * as THREE from 'three';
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

export function updateFX(dt) { updateSnow(dt); mechanicsFX(dt); }
