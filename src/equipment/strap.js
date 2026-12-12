// 🪢 Tie-down strap: a ratchet strap from a floor anchor on one side of the bed,
// over the top of one item, to the anchor on the other side.
//
// Physics: each half of the strap is a stiff, damped spring joint in the bed's
// physics world, between the anchor and the item's top edge (the solver handles
// it implicitly, so it is stable on any item, even a thin mirror). A strap only
// pulls: while a half goes slack its joint is taken out. It is snug with a light
// pretension when fitted, so it holds the item down and pulls it back when it
// slides or tips. Tension is measured from the stretch; if either half is
// pulled harder than BREAK_N, the strap snaps and is gone.
//
// Direction matters, like on a real truck:
//   across (default)  anchors on the left / right rails → stops sliding sideways and tipping in curves
//   along  (Q / E)    anchors at the headboard / tailgate → stops sliding forward and back (braking)
import * as THREE from 'three';
import { V3, Q } from '../core/util.js';
import { itemBox, snap, clamp, previewMat, setPreviewOk, stretchBox } from './shared.js';

const ANCHOR_STEP = .25;     // anchor rings every 25 cm along the rails
const ANCHOR_IN = .04;       // anchors sit this far inside the rail, on the floor
const ANCHOR_Y = .03;
const PRETENSION = .25;      // pretension per side, as a share of the item's weight (capped by PRE_MAX)
const PRE_MAX = 250;         // N
const K_PER_KG = 400;        // spring stiffness per kg of cargo (N/m), clamped to K_MIN..K_MAX
const K_MIN = 6000, K_MAX = 40000;
const ZETA = .4;             // damping ratio of the strap spring
export const BREAK_N = 2600; // tension (N) at which a strap half snaps

const W = .045, TH = .008;   // webbing width / thickness (m)
const COL = new THREE.Color(0xff8a1f), HOT = new THREE.Color(0xff2a1a);

/** Strap path in the bed frame for an item and direction: anchors aA, aB and top-edge points pA, pB. */
function path(it, rot, T) {
  const b = itemBox(it), hw = T.w / 2, hl = T.l / 2, top = b.c.y + b.h.y;
  if (rot === 0) {
    const z = clamp(snap(b.c.z, ANCHOR_STEP), -hl + .15, hl - .15), zs = clamp(z, b.c.z - b.h.z + .05, b.c.z + b.h.z - .05);
    return { aA: new V3(-hw + ANCHOR_IN, ANCHOR_Y, z), aB: new V3(hw - ANCHOR_IN, ANCHOR_Y, z), pA: new V3(b.c.x - b.h.x, top, zs), pB: new V3(b.c.x + b.h.x, top, zs) };
  }
  const x = clamp(snap(b.c.x, ANCHOR_STEP), -hw + .15, hw - .15), xs = clamp(x, b.c.x - b.h.x + .05, b.c.x + b.h.x - .05);
  return { aA: new V3(x, ANCHOR_Y, -hl + ANCHOR_IN), aB: new V3(x, ANCHOR_Y, hl - ANCHOR_IN), pA: new V3(xs, top, b.c.z - b.h.z), pB: new V3(xs, top, b.c.z + b.h.z) };
}

/** Webbing (3 pieces) + two anchor rings. */
function makeStrapMesh(m) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m));
  const ringM = m.transparent ? m : new THREE.MeshStandardMaterial({ color: 0x30343a, roughness: .4, metalness: .8 });
  for (let i = 0; i < 2; i++) g.add(new THREE.Mesh(new THREE.TorusGeometry(.035, .009, 6, 14), ringM));
  g.traverse(o => { o.castShadow = !m.transparent; });
  return g;
}
function layout(g, aA, pA, pB, aB, rot) {
  const [s1, s2, s3, r1, r2] = g.children;
  stretchBox(s1, aA, pA, W, TH); stretchBox(s2, pA, pB, W, TH); stretchBox(s3, pB, aB, W, TH);
  for (const [r, a] of [[r1, aA], [r2, aB]]) { r.position.copy(a); r.rotation.set(Math.PI / 2, 0, rot ? Math.PI / 2 : 0); }
}

export default {
  id: 'strap', name: '고정 스트랩', art: 'strap', cost: 3000, target: 'item', snd: 'impactMetal_medium',
  help: '실은 짐을 클릭하면 양쪽 고리에 묶어요. Q/E: 좌우 ↔ 앞뒤 방향. 급정거에는 앞뒤 방향!',

  makePreview: () => makeStrapMesh(previewMat()),

  plan({ item, rot }, { T }) {
    const p = path(item, rot, T);
    return { ok: true, why: '', item, rot, ...p };
  },

  showPreview(g, plan) { layout(g, plan.aA, plan.pA, plan.pB, plan.aB, plan.rot); setPreviewOk(g, plan.ok); },

  create(plan, { lw, bed, RAPIER }) {
    const it = plan.item, body = it.body, m = it.def.mass;
    // attach points in the item's own frame, so they move with it
    const t0 = body.translation(), r0 = body.rotation(), inv = new Q(r0.x, r0.y, r0.z, r0.w).invert(), o = new V3(t0.x, t0.y, t0.z);
    const local = p => p.clone().sub(o).applyQuaternion(inv);
    const k = clamp(K_PER_KG * m, K_MIN, K_MAX), c = 2 * ZETA * Math.sqrt(k * m);
    const pre = Math.min(PRE_MAX, PRETENSION * m * 9.81);
    // rest length = fitted length minus the pretension stretch
    const halves = [[plan.aA, plan.pA], [plan.aB, plan.pB]].map(([a, p]) => ({ a, lp: local(p), rest: a.distanceTo(p) - pre / k, joint: null }));
    const attach = h => { h.joint = lw.createImpulseJoint(RAPIER.JointData.spring(h.rest, k, c, h.a, h.lp), bed, body, true); };
    const slack = h => { if (h.joint) { lw.removeImpulseJoint(h.joint, true); h.joint = null; } };
    halves.forEach(attach);

    const mat = new THREE.MeshStandardMaterial({ color: COL, roughness: .75 });
    const g = makeStrapMesh(mat); it.mesh.parent.add(g);
    const q = new Q(), wp = [new V3(), new V3()];
    const world = () => {
      const t = body.translation(), r = body.rotation(); q.set(r.x, r.y, r.z, r.w);
      halves.forEach((h, i) => wp[i].copy(h.lp).applyQuaternion(q).add(t));
      return t;
    };

    const inst = {
      item: it, meshes: [g], tension: 0, rot: plan.rot, halves,
      /** Tension of each half from its stretch (what its joint pulls with), slack halves out, snap check. */
      step() {
        if (it.state !== 'loaded' || !it.body) return;
        const t = world(), lv = body.linvel(), av = body.angvel();
        let peak = 0;
        halves.forEach((h, i) => {
          const p = wp[i], d = new V3().subVectors(h.a, p), len = d.length(); if (len < 1e-4) return;
          if (len < h.rest) { slack(h); return; }                                     // a strap never pushes
          if (!h.joint) attach(h);
          d.multiplyScalar(1 / len);
          const rx = p.x - t.x, ry = p.y - t.y, rz = p.z - t.z;                        // point velocity = v + ω × r
          const vx = lv.x + av.y * rz - av.z * ry, vy = lv.y + av.z * rx - av.x * rz, vz = lv.z + av.x * ry - av.y * rx;
          const lenRate = -(vx * d.x + vy * d.y + vz * d.z);
          peak = Math.max(peak, k * (len - h.rest) + c * Math.max(0, lenRate));
        });
        inst.tension = peak; inst.maxTension = Math.max(inst.maxTension || 0, peak);
        if (peak > BREAK_N) inst.broken = true;
      },
      /** Downward pull on the item right after a world step (N): presses it onto its support, so it must not count as crushing. */
      down() {
        const t = world(), lv = body.linvel(), av = body.angvel(); let sum = 0;
        halves.forEach((h, i) => {
          if (!h.joint) return;
          const p = wp[i], d = new V3().subVectors(h.a, p), len = d.length(); if (len < 1e-4) return;
          d.multiplyScalar(1 / len);
          const rx = p.x - t.x, ry = p.y - t.y, rz = p.z - t.z;
          const vx = lv.x + av.y * rz - av.z * ry, vy = lv.y + av.z * rx - av.x * rz, vz = lv.z + av.x * ry - av.y * rx;
          sum += Math.max(0, k * (len - h.rest) - c * (vx * d.x + vy * d.y + vz * d.z)) * Math.max(0, -d.y);
        });
        return sum;
      },
      sync() {
        if (!it.body) return; world();
        layout(g, halves[0].a, wp[0], wp[1], halves[1].a, plan.rot);
        mat.color.copy(COL).lerp(HOT, clamp((inst.tension / BREAK_N - .4) / .6, 0, 1));
      },
      destroy() { halves.forEach(slack); },
    };
    inst.sync();
    return inst;
  },
};