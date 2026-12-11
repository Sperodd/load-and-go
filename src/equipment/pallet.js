// 🛞 Shock-absorbing pallet: a spring-mounted deck slid under ONE item on the
// bed floor. The deck rides on four coil springs and a damper and can only move
// straight up and down (a prismatic joint to the bed, with end stops).
//
// Physics: the deck is a real body in the bed's physics world. The spring
// (static sag SAG under its load) and damper act between the deck and the bed,
// so bumps and vibrations reach the item softened and delayed instead of as a
// hard knock. If a hit is big enough to use up the travel, it bottoms out on
// the end stop and the rest comes through, like a real spring.
//
// It never loads other cargo: the deck is anchored to the bed, nothing may be
// stacked on the item it carries, and its sides count as the bed (not as cargo)
// for impact damage. Its rubber top also grips the item better than the bed.
import * as THREE from 'three';
import { ctx } from '../core/ctx.js';
import { V3 } from '../core/util.js';
import { overlap, overlapXZ, otherItems, itemBox, previewMat, setPreviewOk } from './shared.js';

const H = .14;                // deck top height at rest (m)
const DECK_T = .04;           // deck thickness
const DECK_KG = 6;
const SAG = .05;              // static spring sag under the deck + item (m) → natural frequency ≈ 2.2 Hz
const ZETA = .3;              // damping ratio
const TRAVEL_DOWN = .075, TRAVEL_UP = .03;   // end stops around the rest position (m)
const GRIP = .9;              // rubber deck friction
const MAX_KG = 400;
const BASE_T = .015;          // steel base plate on the floor

/** Unit-height coil spring geometry (scaled in y to fit the gap). */
function coilGeo() {
  const pts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2 * 5; pts.push(new V3(Math.cos(a) * .03, i / 120, Math.sin(a) * .03)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .006, 5, false);
}

function makeParts(h, m) {
  const steel = m || new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: .45, metalness: .75 });
  const rubber = m || new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .95 });
  const springM = m || new THREE.MeshStandardMaterial({ color: 0xd8b03a, roughness: .35, metalness: .8 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(2 * h.x, BASE_T, 2 * h.z), steel); base.position.y = BASE_T / 2;
  const deck = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(2 * h.x, DECK_T * .7, 2 * h.z), steel); plate.position.y = -DECK_T * .15;
  const pad = new THREE.Mesh(new THREE.BoxGeometry(2 * h.x - .02, DECK_T * .3, 2 * h.z - .02), rubber); pad.position.y = DECK_T * .35;
  deck.add(plate, pad);
  const springs = [], ix = Math.max(.02, h.x - .07), iz = Math.max(.02, h.z - .07);
  for (const [x, z] of [[-ix, -iz], [ix, -iz], [-ix, iz], [ix, iz]]) { const s = new THREE.Mesh(coilGeo(), springM); s.position.set(x, BASE_T, z); springs.push(s); }
  const g = new THREE.Group(); g.add(base, deck, ...springs);
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = !m; });
  return { g, deck, springs };
}
/** Put the deck top at height `top` (bed frame, relative to the group) and stretch the springs. */
function setDeck(parts, top) {
  parts.deck.position.y = top - DECK_T / 2;
  const gap = Math.max(.01, top - DECK_T - BASE_T);
  for (const s of parts.springs) s.scale.y = gap;
}

export default {
  id: 'pallet', name: '완충 팔레트', icon: 'pallet', cost: 12000, target: 'item', snd: 'impactMetal_heavy',
  help: '바닥에 놓인 짐을 클릭하면 스프링 받침을 밑에 넣어요. 방지턱 충격과 진동을 흡수합니다. 그 위에는 다른 짐을 쌓을 수 없어요.',

  makePreview: () => new THREE.Group(),

  plan({ item }, { T }) {
    const b = itemBox(item), plan = { ok: false, why: '', item, c: new V3(b.c.x, H / 2, b.c.z), h: new V3(b.h.x, H / 2, b.h.z) };
    const fail = why => Object.assign(plan, { why });
    if (item.onPallet) return fail('이미 완충 팔레트 위에 있어요');
    if (ctx.equip.some(e => e.id === 'strap' && e.item === item)) return fail('스트랩을 먼저 풀어 주세요');
    if (item.def.mass > MAX_KG) return fail(`${MAX_KG}kg보다 무거운 짐은 올릴 수 없어요`);
    if (b.c.y - b.h.y > .04) return fail('바닥에 놓인 짐에만 쓸 수 있어요');
    const others = otherItems(item);
    if (others.some(o => overlapXZ(o.box, b) && o.box.c.y - o.box.h.y > b.c.y + b.h.y - .06)) return fail('위에 쌓인 짐을 먼저 내려 주세요');
    const lifted = { c: b.c.clone().setY(b.c.y + H), h: b.h };
    const hit = others.find(o => overlap(o.box, lifted)); if (hit) return fail(`들어 올리면 ${hit.it.def.name}와(과) 부딪혀요`);
    plan.ok = true; plan.lift = H;
    return plan;
  },

  showPreview(g, plan) {
    const key = plan.h.x.toFixed(3) + ':' + plan.h.z.toFixed(3);
    if (g.userData.key !== key) { g.clear(); const p = makeParts(plan.h, previewMat()); setDeck(p, H); g.add(p.g); g.userData.key = key; }
    g.position.set(plan.c.x, 0, plan.c.z); setPreviewOk(g, plan.ok);
  },

  create(plan, { root, lw, bed, RAPIER, G }) {
    const it = plan.item, { c, h } = plan;
    // lift the item onto the deck
    const t = it.body.translation();
    it.body.setTranslation({ x: t.x, y: t.y + H, z: t.z }, true); it.body.setLinvel({ x: 0, y: 0, z: 0 }, true); it.body.setAngvel({ x: 0, y: 0, z: 0 }, true);

    const y0 = H - DECK_T / 2;
    const deck = lw.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(c.x, y0, c.z).setCanSleep(false).setLinearDamping(0));
    const vol = 2 * h.x * DECK_T * 2 * h.z;
    lw.createCollider(RAPIER.ColliderDesc.cuboid(h.x, DECK_T / 2, h.z).setDensity(DECK_KG / vol).setFriction(GRIP).setRestitution(0), deck);
    const jd = RAPIER.JointData.prismatic({ x: c.x, y: y0, z: c.z }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    jd.limitsEnabled = true; jd.limits = [-TRAVEL_DOWN, TRAVEL_UP];
    const joint = lw.createImpulseJoint(jd, bed, deck, true);

    // spring sized for the load it carries: sag SAG at rest under normal gravity
    const M = it.def.mass + DECK_KG, k = M * G / SAG, cDamp = 2 * ZETA * Math.sqrt(k * M), yN = y0 + SAG;

    const parts = makeParts(h); parts.g.position.set(c.x, 0, c.z); root.add(parts.g); setDeck(parts, H);
    const inst = {
      item: it, keepWithoutItem: true, meshes: [parts.g], deck,
      box: { c: c.clone(), h: h.clone() }, column: { c: c.clone(), h: h.clone(), top: H },
      step() {
        deck.resetForces(true);
        const y = deck.translation().y, vy = deck.linvel().y;
        deck.addForce({ x: 0, y: k * (yN - y) - cDamp * vy, z: 0 }, true);
      },
      sync() { setDeck(parts, deck.translation().y + DECK_T / 2); },
      destroy({ lw }) {
        if (it.onPallet === inst) it.onPallet = null;
        lw.removeImpulseJoint(joint, true); lw.removeRigidBody(deck);
      },
    };
    it.onPallet = inst;
    return inst;
  },
};
