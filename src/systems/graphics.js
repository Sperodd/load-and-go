// Graphics quality presets and device detection.
//   low    : render scale ≤ 1.25×, 1024 px hard-edged shadows, about half the scattered
//            trees / props, no undergrowth, fewer clouds   (default on phones and tablets)
//   medium : render scale ≤ 1.5×, 1536 px soft shadows, about 3/4 of the scenery
//   high   : render scale ≤ 2×, 2048 px soft shadows, full scenery   (default on PC)
// The choice is a UI preference (`gfx`), changeable in ⚙ Settings. Resolution and shadows
// change at once; scenery density applies the next time a map is built.
import * as THREE from 'three';
import { getPref, setPref } from './save.js';

const UA = navigator.userAgent;
/** Phones and tablets (iPadOS reports itself as a Mac with touch). */
export const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
/** Primary input is a finger: touch controls and large touch targets. */
export const IS_TOUCH = matchMedia('(pointer: coarse)').matches || (IS_MOBILE && navigator.maxTouchPoints > 0);

export const PRESETS = {
  low:    { name: '낮음', ratio: 1.25, shadow: 1024, soft: false, scenery: .5,  shrubs: false, clouds: 7 },
  medium: { name: '중간', ratio: 1.5,  shadow: 1536, soft: true,  scenery: .75, shrubs: true,  clouds: 11 },
  high:   { name: '높음', ratio: 2,    shadow: 2048, soft: true,  scenery: 1,   shrubs: true,  clouds: 16 },
};

let level = getPref('gfx', null);
if (!PRESETS[level]) level = IS_MOBILE ? 'low' : 'high';
export const gfxLevel = () => level;
export const gfx = () => PRESETS[level];

let target = null;   // { renderer, scene, sun }
/** Called once by the renderer setup; applies the current preset. */
export function bindGraphics(t) { target = t; apply(); }

export function setGfx(l) {
  if (!PRESETS[l] || l === level) return;
  level = l; setPref('gfx', l); apply();
}

function apply() {
  if (!target) return;
  const { renderer, scene, sun } = target, P = gfx();
  renderer.setPixelRatio(Math.min(devicePixelRatio, P.ratio));
  renderer.setSize(innerWidth, innerHeight);
  const type = P.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  if (renderer.shadowMap.type !== type) {
    renderer.shadowMap.type = type;
    scene.traverse(o => { const m = o.material; if (m) for (const mm of [].concat(m)) mm.needsUpdate = true; });
  }
  if (sun.shadow.mapSize.x !== P.shadow) {
    sun.shadow.mapSize.set(P.shadow, P.shadow);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  sun.shadow.radius = P.soft ? 3 : 1;
}

/** Keep every n-th scattered instance so `keep` of them remain (deterministic). */
export function thin(list, keep = gfx().scenery) {
  if (keep >= 1) return list;
  let acc = 0; return list.filter(() => { acc += keep; if (acc >= 1) { acc -= 1; return true; } return false; });
}
