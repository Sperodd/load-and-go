// 🔩 Steel deck plates: a long stretch of temporary 2 m steel plates over a dug
// road. The plates sit a little proud and none of them lies quite level, so
// every seam is a sharp step under each wheel — a fast, hard rattle (about 3-4
// knocks a second per wheel at 25 km/h) that walks loose cargo around the bed.
//
// The signature hit is the loose, RAISED PLATE (2-3 per stretch): a 1.3 m panel
// under one wheel track, sitting 3 cm proud on its debris like a seesaw. The
// wheel's end sinks 5 cm as the wheel rolls on (the plate flips over as the wheel
// passes its middle), and when the wheel rolls off it snaps back with a loud
// metallic BANG and rattles to rest. Only one side's wheels drop, so the truck
// twists (roll + pitch) instead of just bouncing, and the cargo gets thrown
// sideways by the roll.
//   contract: plates: [[from, to], ...]   (fractions)
import * as THREE from 'three';
import { rngOf, smoothstep } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { getTex } from '../render/textures.js';
import '../render/mechTextures.js';
import { ctx, DS } from '../core/ctx.js';
import { LANE, frameAt, roadQuat } from '../world/roadFrame.js';
import { icon } from '../ui/icons.js';

const PLATE = 2;                    // plate length (m)
const BASE = .025;                  // plate thickness above the asphalt
const TILT = .008;                  // random height difference between plates / across a plate (m)
const RAMP = .5;                    // asphalt wedge onto the first and off the last plate (m)
const SEAM = .06;                   // height change happens over this much of a seam (m)
const SLOW = 25 / 3.6;
const TRACK = .85, WARN_AHEAD = 30, SIGN_AHEAD = 28;
// raised plate (seesaw)
const RAISE = .03;                  // how proud the loose plate sits (m)
const SINK = .06;                   // how far the end under the wheel sinks below that (m)
const PSINK = .03;                  // the whole plate also gives this much into the soft fill under it
const KICK_H = .035, KICK_L = .35;  // the end springs back up under the leaving tyre
const RW = 1.3;                     // width (m): it sits under one wheel track only
const EDGE = .05;                   // the drop / step happens over this much (m)
const TIP = Math.atan2(SINK - PSINK, PLATE / 2);   // tilt with the wheel on an end
const ROLL_H = 1.2;                 // bed height over the roll centre: roll acceleration × this → sideways shove
let rockers = [];                   // { r, pivot } meshes of the course being driven

/** Surface under a wheel x m into raised plate (pure, for the suspension): the end under the wheel sinks. */
function rockHeight(x) {
  if (x >= PLATE) return BASE + KICK_H * Math.sin(Math.PI * Math.min(1, (x - PLATE) / KICK_L));
  const u = x / PLATE - .5, under = RAISE - PSINK - (SINK - PSINK) * Math.abs(2 * u);
  const into = smoothstep(0, EDGE, x), out = smoothstep(PLATE - EDGE, PLATE, x);
  // deck → sunk edge on the way in, sunk edge → deck on the way out
  return BASE * (1 - into) + under * into * (1 - out) + BASE * out;
}
const rockAt = (z, s, side) => { for (const r of z.rock) if (r.side === side && s > r.s0 && s < r.s0 + PLATE + KICK_L) return r; return null; };

/** Height of plate surface at arc length s, lateral offset o (road frame). */
function heightAt(z, s, o, R) {
  if (s < z.a - RAMP || s > z.b + RAMP) return 0;
  if (s < z.a) return BASE * (s - z.a + RAMP) / RAMP;
  if (s > z.b) return BASE * (z.b + RAMP - s) / RAMP;
  const k = Math.min(z.h.length - 1, Math.floor((s - z.a) / PLATE)), x = s - z.a - k * PLATE;
  const at = i => { const [r, l] = z.h[Math.min(z.h.length - 1, i)]; return BASE + r + (l - r) * (o + R) / (2 * R); };
  const next = at(k + 1), here = at(k);
  return x > PLATE - SEAM ? here + (next - here) * smoothstep(PLATE - SEAM, PLATE, x) : here;
}

export default {
  id: 'plates', key: 'plates', name: '복공판', icon: 'steel-plate',

  parse(raw, L) {
    return raw.map(([a, b], k) => {
      const r = rngOf(9001 + k * 31), n = Math.max(1, Math.round((b - a) * L / PLATE)), h = [];
      for (let i = 0; i < n; i++) h.push([(r() - .3) * TILT, (r() - .3) * TILT]);   // [right edge, left edge]
      // raised plates: 2 (3 on a long stretch), spread out, alternating the wheel track they lie under
      const m = n >= 18 ? 3 : 2, rock = [];
      for (let j = 0; j < m; j++) {
        const i = Math.round(n * (j + 1) / (m + 1)), side = (j + k) % 2 ? 1 : -1;
        rock.push({ i, side, s0: a * L + i * PLATE, o: -LANE + side * TRACK, ang: 0, w: 0, y: 0, vy: 0 });
      }
      return { a: a * L, b: a * L + n * PLATE, h, rock };
    });
  },

  speedLimit: (list, s) => list.some(z => s > z.a - 12 && s < z.b + 3) ? SLOW : Infinity,

  roadInput(list, s, side) {
    let u = 0;
    for (const z of list) { const r = rockAt(z, s, side); u += r ? rockHeight(s - r.s0) : heightAt(z, s, -LANE + side * TRACK, 3.6); }
    return u;
  },

  /** The roll of the body as one side drops throws the cargo sideways (bed above the roll centre). */
  truckAccel(list, C, s) {
    if (!list.some(z => s > z.a - 3 && s < z.b + 6)) return null;
    return frameAt(s).left.clone().setY(0).normalize().multiplyScalar(-(DS.rollA || 0) * ROLL_H);
  },

  onDrive(list, { s, prevS, T, warn }) {
    list.forEach((z, i) => {
      warn('pl' + i, s > z.a - WARN_AHEAD && s < z.a, `${icon('steel-plate')} 복공판 구간! 덜컹거립니다`);
      if (z.rock.length) warn('pr' + i, s > z.rock[0].s0 - 18 && s < z.rock[0].s0, `${icon('triangle-alert')} 들뜬 복공판! 한쪽 바퀴가 꺼집니다`);
      const front = s + T.wb / 2, pf = prevS + T.wb / 2;
      if (front > z.a && front < z.b + 1 && Math.floor((front - z.a) / PLATE) !== Math.floor((pf - z.a) / PLATE)) Snd.play('impactMetal_medium', .22 + Math.random() * .15);
      // raised plates: clunk as the wheel drops onto the end, clank as it flips, BANG as it snaps back
      for (const r of z.rock) for (const off of [T.wb / 2, -T.wb / 2]) {
        const x = s + off - r.s0, px = prevS + off - r.s0;
        if (px < 0 && x >= 0) Snd.play('impactMetal_heavy', .55);
        if (px < PLATE / 2 && x >= PLATE / 2) Snd.play('impactMetal_medium', .6);
        if (px < PLATE && x >= PLATE) { Snd.play('impactMetal_heavy', 1); Snd.play('impactPunch_heavy', .5); r.slap = true; }
      }
    });
  },

  markingCuts: list => { const cuts = list.map(z => [z.a - RAMP - .2, z.b + RAMP + .2]); return { centre: cuts, edge: cuts }; },

  /** One strip per plate (tilted as in the physics), plus the asphalt wedges at both ends. */
  buildRoad(list, { add, buildStrip, R, group }) {
    const tex = getTex('steelPlate'), plateM = new THREE.MeshStandardMaterial({ map: tex, roughness: .55, metalness: .55 });
    const wedgeM = new THREE.MeshStandardMaterial({ color: 0x2f3236, roughness: .95 });
    const pitM = new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 1 });
    const rockM = new THREE.MeshStandardMaterial({ map: tex, roughness: .45, metalness: .65, color: 0xd8b98e });
    const lipM = new THREE.MeshStandardMaterial({ color: 0xc8a020, roughness: .6, metalness: .3 });
    rockers = [];
    for (const z of list) {
      const cols = [-R - .1, 0, R + .1].map((o, i) => ({ o, u: i * (R + .1) / 2, dy: (s, f, oo) => heightAt(z, Math.min(z.b - .001, Math.max(z.a, s)), oo, R) + .002 }));
      for (let i = 0; i < z.h.length; i++) {
        const s0 = z.a + i * PLATE, r = z.rock.find(q => q.i === i);
        if (!r) { add(buildStrip(cols, s0, s0 + PLATE, { ds: PLATE / 4, vScale: PLATE, vOffset: s0 }), plateM, { solid: true }); continue; }
        // leave a hole for the raised plate: deck either side of it, a dark pit under it
        const lo = r.o - RW / 2 - .02, hi = r.o + RW / 2 + .02, part = (o0, o1) => cols.filter(c => c.o > o0 && c.o < o1);
        const edge = o => ({ o, u: (o + R + .1) / 2, dy: cols[0].dy });
        add(buildStrip([...part(-R - .2, lo), edge(lo)].sort((p, q) => p.o - q.o), s0, s0 + PLATE, { ds: PLATE / 4, vScale: PLATE, vOffset: s0 }), plateM, { solid: true });
        add(buildStrip([edge(hi), ...part(hi, R + .2)].sort((p, q) => p.o - q.o), s0, s0 + PLATE, { ds: PLATE / 4, vScale: PLATE, vOffset: s0 }), plateM, { solid: true });
        add(buildStrip([{ o: lo, u: 0, dy: -.07 }, { o: hi, u: 1, dy: -.07 }], s0, s0 + PLATE, { ds: PLATE }), pitM);
      }
      const wedge = (s0, s1) => add(buildStrip([-R - .1, R + .1].map((o, i) => ({ o, u: i, dy: (s) => heightAt(z, s, o, R) + .001 })), s0, s1, { ds: .1 }), wedgeM, { solid: true });
      wedge(z.a - RAMP, z.a); wedge(z.b, z.b + RAMP);
      // the loose plates: a pivot on the road at the plate's middle, the panel rocks about it
      for (const r of z.rock) {
        const sm = r.s0 + PLATE / 2, f = frameAt(sm), pivot = new THREE.Group();
        pivot.position.copy(f.p).addScaledVector(f.left, r.o); pivot.position.y += RAISE; pivot.userData.y0 = pivot.position.y;
        pivot.quaternion.copy(roadQuat(sm));
        const plate = new THREE.Mesh(new THREE.BoxGeometry(RW, .028, PLATE - .03), rockM); plate.position.y = -.014;
        plate.castShadow = plate.receiveShadow = true; pivot.add(plate);
        for (const e of [-1, 1]) {
          const lip = new THREE.Mesh(new THREE.BoxGeometry(RW, .034, .09), lipM); lip.position.set(0, -.012, e * (PLATE / 2 - .05)); pivot.add(lip);
          const rail = new THREE.Mesh(new THREE.BoxGeometry(.06, .034, PLATE - .03), lipM); rail.position.set(e * (RW / 2 - .03), -.012, 0); pivot.add(rail);
        }
        pivot.userData.dynamic = true;   // rocks in fx: never baked into a static batch (render/mergeStatic.js)
        group.add(pivot); rockers.push({ r, pivot });
      }
    }
  },

  /** Raised plates: tip under a wheel (wheel end down), spring back and rattle once it rolls off. */
  fx(dt) {
    if (!rockers.length || !ctx.course?.mech?.plates || !ctx.truck) return;
    const wb = ctx.truck.spec.wb, h = Math.min(dt, .05) / 4;
    for (const { r, pivot } of rockers) {
      // the slap as it springs free: it leaps up past level and rattles
      if (r.slap) { r.slap = false; r.vy += .55; r.w -= Math.sign(r.ang || 1) * 1.6; }
      let target = null;
      for (const off of [wb / 2, -wb / 2]) { const x = DS.s + off - r.s0; if (x > 0 && x < PLATE) target = Math.sign(x - PLATE / 2 || 1) * TIP * Math.min(1, Math.abs(x / PLATE - .5) * 2 + .25); }
      // stiff while a wheel pushes it, loose (underdamped: visible bounce) once free
      const w = 2 * Math.PI * (target != null ? 9 : 4.5), zeta = target != null ? .7 : .14;
      for (let k = 0; k < 4; k++) {
        const a = w * w * ((target ?? 0) - r.ang) - 2 * zeta * w * r.w; r.w += a * h; r.ang += r.w * h;
        const ay = w * w * ((target != null ? -PSINK : 0) - r.y) - 2 * zeta * w * r.vy; r.vy += ay * h; r.y += r.vy * h;
      }
      pivot.rotation.x = r.ang; pivot.position.y = pivot.userData.y0 + r.y;
    }
  },

  buildRoadside(list, { sign }) { for (const z of list) sign(z.a - SIGN_AHEAD, -1, 'warnPlates', .85, 1); },

  tag: () => `${icon('steel-plate')} 복공판`,
  routeZones: list => list.map(z => [z.a, z.b, '#8d949c']),
};
