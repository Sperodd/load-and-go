// Route tour: when a contract is opened from the board, the camera first shows the
// destination, then flies back along the road to the truck, so the player sees the whole
// route and its hazards before loading. Space (or the button) jumps straight to the truck.
//
//   show the destination → turn round and follow the road → swing round the truck into the loading view
//
// ctx.state is 'tour' meanwhile: no physics, no loading input. game/flow.js starts it and
// opens the loading screen when it ends. A glowing line on the road runs ahead of the camera.
import * as THREE from 'three';
import { ctx } from '../core/ctx.js';
import { V3, clamp } from '../core/util.js';
import { camera, scene } from '../render/stage.js';
import { frameAt, LANE } from '../world/roadFrame.js';
import { laneShift, routeStops, sightBlocked } from '../mechanics/index.js';
import { icon } from '../ui/icons.js';
import { buildTourBar, setTourBar, setTourStop } from '../ui/tourHud.js';

// Timing (seconds) and camera path (metres). Change these to make the tour faster or slower.
const SHOW = 1.7;                       // looking at the destination before moving
const SPEED = 46;                       // cruising speed along the road (m/s) …
const FLY_MIN = 7, FLY_MAX = 14;        // … but the flight takes at least / at most this long
const TURN = 1.9;                       // turning from the destination to the road, while setting off
const SWING = 1.9;                      // last part: round the truck into the loading view
const FROM_END = 30, TO_TRUCK = 17;     // the flight starts this far before the destination, ends this far in front of the truck
const AHEAD = 27;                       // the camera looks this far along the road
const HEIGHTS = [2.6, 2.9, 3.2, 3.6, 4.1, 4.7, 5.5, 6.5, 7.5, 8.5, 9.5];   // camera heights above the road; lower where something hangs over it
const STEP = 5;                         // spacing of the height samples along the road

let T = null;                           // the running tour
/** Point the sun's shadows follow during the tour. */
export const tourFocus = new V3();

const ease = k => k * k * (3 - 2 * k);
/** Smooth start and stop with a constant speed in between (k 0..1, r = share of the time for each ramp). */
function cruise(k, r = .16) {
  const v = 1 / (1 - r);
  return k < r ? v * k * k / (2 * r) : k > 1 - r ? 1 - v * (1 - k) ** 2 / (2 * r) : v * (k - r / 2);
}

/** @param to { pos, target } the loading view the tour ends in · @param onDone called once, at the end or when skipped */
export function startTour(to, onDone) {
  stopTour();
  const C = ctx.course, s0 = C.L - FROM_END, s1 = Math.min(TO_TRUCK, s0);
  T = {
    to, onDone, C, s0, s1, t: 0, fly: clamp((s0 - s1) / SPEED, FLY_MIN, FLY_MAX),
    height: heightProfile(s0, s1), line: routeLine(C), stops: routeStops(C), goal: goalPoint(C),
  };
  scene.add(T.line); buildTourBar(C);
  updateTour(0);
}

/** End the tour now and go to the truck. */
export function skipTour() { if (T) finish(); }

/** Remove the tour without opening the loading screen (leaving the stage). */
export function stopTour() {
  if (!T) return;
  scene.remove(T.line); T.line.geometry.dispose(); T.line.material.dispose(); T = null;
}

function finish() { const done = T.onDone; stopTour(); done(); }

const _pos = new V3(), _look = new V3(), _a = new V3(), _b = new V3();

/** Per frame: place the camera (dt = 0 while paused). */
export function updateTour(dt) {
  if (!T) return;
  T.t += dt; T.height.work(4);
  const tFly = T.t - SHOW, k = clamp(tFly / T.fly, 0, 1), s = T.s0 + (T.s1 - T.s0) * cruise(k);
  pathAt(s, _pos);
  const la = frameAt(Math.max(s - AHEAD, 0)); _look.copy(la.p).addScaledVector(la.left, -LANE * (1 - k)); _look.y += 1 + k;
  if (tFly < TURN) {                                           // from the destination to the road: turn the view, not the target
    _a.subVectors(T.goal, _pos); _b.subVectors(_look, _pos);
    const ya = Math.atan2(_a.x, _a.z), yb = Math.atan2(_b.x, _b.z), q = ease(clamp(tFly / TURN, 0, 1));
    const pa = Math.atan2(_a.y, Math.hypot(_a.x, _a.z)), pb = Math.atan2(_b.y, Math.hypot(_b.x, _b.z));
    let d = Math.atan2(Math.sin(yb - ya), Math.cos(yb - ya)); T.turn ??= Math.sign(d) || 1; if (Math.sign(d) === -T.turn) d += T.turn * 2 * Math.PI;   // about half a turn: keep to the side it started on
    const yaw = ya + d * q, pit = pa + (pb - pa) * q;
    _look.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)).multiplyScalar(AHEAD).add(_pos);
  }
  const tSwing = tFly - T.fly;
  if (tSwing > 0) {                                            // round the truck: angle, distance and height separately
    const q = ease(clamp(tSwing / SWING, 0, 1)), c = T.to.target;
    _a.subVectors(_pos, c); _b.subVectors(T.to.pos, c);
    const aa = Math.atan2(_a.x, _a.z), ab = Math.atan2(_b.x, _b.z), d = Math.atan2(Math.sin(ab - aa), Math.cos(ab - aa)), ang = aa + d * q;
    const ra = Math.hypot(_a.x, _a.z), rb = Math.hypot(_b.x, _b.z), r = ra + (rb - ra) * (1 - (1 - q) ** 2);   // closer first: stay off the roadside
    _pos.set(c.x + Math.sin(ang) * r, c.y + _a.y + (_b.y - _a.y) * q, c.z + Math.cos(ang) * r);
    _look.lerp(c, q);
  }
  camera.position.copy(_pos); camera.lookAt(_look); tourFocus.copy(tFly < TURN * .5 ? T.goal : _look);

  // the line grows along the road ahead of the camera, down to the truck
  const lead = tFly <= 0 ? T.C.L : Math.max(0, s - AHEAD - 22 * Math.min(1, tFly / TURN));
  T.line.geometry.setDrawRange(0, Math.ceil(T.C.L - (tSwing > 0 ? 0 : lead)) * 6);
  const at = tSwing > 0 ? 0 : tFly <= 0 ? T.C.L : Math.max(0, s - AHEAD * .6);   // what the view is centred on
  setTourBar(at / T.C.L, at);
  setTourStop(tFly < TURN * .4 ? `${icon('flag')} 도착지` : tSwing > -.5 ? `${icon('truck')} 내 트럭` : stopLabel(at));
  if (tSwing >= SWING) finish();
}

/** Name of the hazard the view is passing, or ''. A single spot (crossing, light) wins over a long stretch. */
function stopLabel(s) {
  let best = null;
  for (const z of T.stops) if (s > z.a - 10 && s < z.b + 10 && (!best || z.b - z.a < best.b - best.a)) best = z;
  return best ? `${icon(best.icon)} ${best.name}` : '';
}

/** Camera position above the road at s. */
function pathAt(s, out) {
  out.copy(frameAt(s).p); out.y += T.height.at(s);
}

/** What the opening shot looks at: the client's building, on our side of the road at the end. */
function goalPoint(C) { const f = frameAt(C.L); const p = f.p.clone().addScaledVector(f.left, -8); p.y += 2.5; return p; }

/**
 * Camera height every STEP metres: as high as possible with nothing in the way (tunnel roofs,
 * bridges, gantries), coming down before an obstacle and going up after it. Testing the road
 * takes a while, so it is done in small slices while the destination is being shown.
 */
function heightProfile(from, to) {
  const ray = new THREE.Raycaster(), dir = new V3(), hits = [], solid = [], raw = [], n = Math.ceil((from - to) / STEP) + 1, C = ctx.course;
  C.props.updateMatrixWorld(true);                              // only what stands on or beside the road, not the (large) terrain mesh
  C.props.traverseVisible(o => { if (o.isMesh) solid.push(o); });
  const measure = () => {
    const i = raw.length, a = frameAt(from - i * STEP).p, b = frameAt(from - (i + 1) * STEP).p; dir.subVectors(b, a); ray.far = dir.length(); dir.normalize();
    _b.copy(a).lerp(b, .5); _b.y += 6;                          // merged batches are large: test one only if a prop in it is near
    const near = solid.filter(o => !o.userData.occluders || o.userData.occluders.some(x => x.distanceToPoint(_b) < STEP + 3));
    let h = HEIGHTS[0];
    for (const y of HEIGHTS) {                                 // from below: stop under the first thing overhead
      ray.set(_a.copy(a).setY(a.y + y), dir); hits.length = 0;
      ray.intersectObjects(near, false, hits); if (hits.length || sightBlocked(C, _a, _b.copy(b).setY(b.y + y))) break;   // the latter: inside a tunnel's roof
      h = y;
    }
    raw.push(h);
  };
  const low = i => Math.min(...raw.slice(Math.max(0, i - 4), i + 5));           // be low well before and after an obstacle …
  const smooth = i => { let sum = 0, c = 0; for (let k = Math.max(0, i - 3); k <= Math.min(n - 1, i + 3); k++) { sum += low(k); c++; } return sum / c; };   // … and change height gently
  const need = i => { while (raw.length < n && raw.length < i + 9) measure(); };
  return {
    /** Use up to `ms` of this frame to look further along the road. */
    work(ms) { const t = performance.now(); while (raw.length < n && performance.now() - t < ms) measure(); },
    at(s) { const x = clamp((from - s) / STEP, 0, n - 1), i = Math.min(Math.floor(x), n - 1); need(i); const h = smooth(i); return h + (smooth(Math.min(i + 1, n - 1)) - h) * (x - i); },
  };
}

/** Glowing line on the truck's lane, from the destination (first triangles) to the truck. */
function routeLine(C) {
  const pos = [], uv = [], idx = [], n = Math.ceil(C.L);
  for (let i = 0; i <= n; i++) {
    const s = C.L * (1 - i / n), f = frameAt(s), c = -LANE + laneShift(C, s);
    for (const o of [-.42, .42]) { pos.push(f.p.x + f.left.x * (c + o), f.p.y + .2, f.p.z + f.left.z * (c + o)); uv.push(o < 0 ? 0 : 1, 0); }
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying float x; void main(){ x=uv.x*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float x; void main(){ float a=abs(x); gl_FragColor=vec4(mix(vec3(1.,.86,.45), vec3(1.,.5,.08), smoothstep(0.,.55,a)), .85*smoothstep(1.,.35,a)); }',
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; return mesh;
}
