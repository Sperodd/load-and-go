// 🚦 Traffic light: the light ahead turns red late, so the driver brakes hard
// (EMERGENCY m/s², harder than normal braking and more than the bed's grip can
// hold) and stops at the line, waits, and pulls away. Loose cargo slides
// forward into the headboard or into the cargo in front of it.
//   contract: stoplights: [frac, ...]   (start of the crossing; put a crosswalk at the same fractions,
//   its stop line is where the truck's nose stops)
import * as THREE from 'three';
import { ctx, DS } from '../core/ctx.js';
import { placeOnRoad } from '../world/roadFrame.js';
import { icon } from '../ui/icons.js';

const EMERGENCY = 6.0;              // braking deceleration for a red light (m/s², ≈0.6 g) — normal braking is 2.2–3.4
const BRAKE_ZONE = 45;              // metres before the line where emergency braking is allowed
const HOLD = 1.6;                   // the truck creeps to a stop over the last metres before the line
const WARN_AHEAD = 32;
const STOP_TO_CROSS = 5;           // truck centre stops this far before the crossing (nose at the crosswalk's stop line)

let lights = [];                    // [{ s, red, green }] of the built course, for the fx hook

export default {
  id: 'stoplight', key: 'stoplights', name: '신호등', icon: 'traffic-light',

  parse: (raw, L) => raw.map(f => f * L - STOP_TO_CROSS),

  speedLimit: (list, s) => list.some(p => s > p - HOLD && s < p) ? 0 : Infinity,

  brakeLimit: (list, s) => list.some(p => s > p - BRAKE_ZONE && s <= p) ? EMERGENCY : 0,

  onDrive(list, { s, warn }) { list.forEach((p, i) => warn('sl' + i, s > p - WARN_AHEAD && s < p, `${icon('traffic-light')} 빨간불! 급정거합니다`)); },

  /** Signal pole on our side with a head hanging over the lane. */
  buildRoadside(list, { group, postM, RS }) {
    lights = [];
    const headM = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: .5 });
    for (const p of list) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 5.4, 10), postM); pole.position.y = 2.7; pole.castShadow = true;
      // like the street lamps: local +z points across the road, local +x faces the oncoming truck
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3.2, 8), postM); arm.rotation.x = Math.PI / 2; arm.position.set(0, 5.2, 1.6);
      const head = new THREE.Mesh(new THREE.BoxGeometry(.3, .38, 1.05), headM); head.position.set(0, 4.9, 2.9); head.castShadow = true;
      const lamp = (z, col) => { const m = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: col, emissiveIntensity: 0 }); const l = new THREE.Mesh(new THREE.CircleGeometry(.12, 16), m); l.rotation.y = Math.PI / 2; l.position.set(.16, 4.9, z); g.add(l); return m; };
      g.add(pole, arm, head);
      const red = lamp(3.25, 0xff2a1a); lamp(2.9, 0xffb01a); const green = lamp(2.55, 0x2aff6a);   // red on the left as the driver sees it
      red.userData.live = green.userData.live = true;   // switched in fx: never swapped for a look-alike material (render/mergeStatic.js)
      placeOnRoad(g, p + STOP_TO_CROSS - 2.6, -(RS - .45), 0, Math.PI / 2);   // at the crosswalk's stop line
      group.add(g);
      lights.push({ s: p, red, green });
    }
  },

  /** Red until the truck has stopped at the line, then green. */
  fx() {
    if (!ctx.course?.mech?.stoplight) return;
    const driving = ctx.state === 'drive' || ctx.state === 'arrive';
    for (const l of lights) {
      const go = driving && DS.s > l.s - .6;
      l.red.emissiveIntensity = go ? 0 : 2.2; l.green.emissiveIntensity = go ? 2.2 : 0;
    }
  },

  tag: raw => `${icon('traffic-light')} 신호등 ×${raw.length}`,
  routeMarks: list => list.map(p => [p, icon('traffic-light')]),
};
