// 🗄 Shelf rack (2단 적재 선반): a steel rack bolted to the bed floor, with a deck at DECK_Y.
// It doubles the floor: cargo goes under it and on top of it, and what lies on
// the deck rests on the truck, not on the cargo below, so the lower cargo is
// never crushed by the upper tier.
//
// Physics: legs, deck and a low lip around the deck are fixed colliders of the
// bed body, like a divider, so cargo bumps into them exactly as into the rails
// and the deck counts as the bed for impact damage (cargoSim: own weight is not
// charged). The price is height: the upper tier sits high, so it leans more in
// curves and, above the side fence, catches the wind.
//
// Loading: anything shorter than the deck's underside fits below. Look under
// the deck from the side (the pointer hits the floor under it) to put cargo
// there, or load the lower cargo first and set the shelf over it.
// Q / E turns it 90°.
//
// Stacking: clicking a deck sets another shelf on it, lined up with the one
// below, its legs standing on the lip (MAX_LEVEL shelves = MAX_LEVEL + 1 tiers).
// Removing a shelf takes the ones above it too (equipment/index.js destroy).
// A shelf never rises into a tunnel on the route: it is fixed to the bed and the
// tunnel ceiling would pass through it, so plan() refuses it (api.headroom).
import * as THREE from 'three';
import { V3 } from '../core/util.js';
import { snap, clamp, previewMat, setPreviewOk } from './shared.js';

export const DECK_Y = .9;     // deck top above the bed floor (m)
const DECK_T = .04;           // deck plate thickness
const LIP_H = .04, LIP_T = .02;   // raised edge around the deck
const LEG = .05;              // square leg tube
const SX = 1.2, SZ = .9;      // deck size at rot 0 (x across the bed, z along it)
const SNAP = .05;
export const MAX_LEVEL = 2;   // shelves in one stack (2 = three tiers: floor, first deck, second deck)

/** Leg foot height and deck top of a shelf at stack level (0 = on the bed floor). */
const legFoot = level => level * DECK_Y + (level ? LIP_H : 0);
const deckTop = level => (level + 1) * DECK_Y;

/** Collision / overlap boxes (bed frame) for a deck centred at (x, z) with half size hx, hz. */
function parts(x, z, hx, hz, level = 0) {
  const f = legFoot(level), top = deckTop(level), legH = (top - DECK_T - f) / 2, out = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push({ k: 'leg', c: new V3(x + sx * (hx - LEG / 2), f + legH, z + sz * (hz - LEG / 2)), h: new V3(LEG / 2, legH, LEG / 2) });
  out.push({ k: 'deck', c: new V3(x, top - DECK_T / 2, z), h: new V3(hx, DECK_T / 2, hz) });
  const ly = top + LIP_H / 2;
  for (const s of [-1, 1]) {
    out.push({ k: 'lip', c: new V3(x + s * (hx - LIP_T / 2), ly, z), h: new V3(LIP_T / 2, LIP_H / 2, hz) });
    out.push({ k: 'lip', c: new V3(x, ly, z + s * (hz - LIP_T / 2)), h: new V3(hx - LIP_T, LIP_H / 2, LIP_T / 2) });
  }
  return out;
}

/** Rack mesh for the boxes of parts() (bed frame) at stack level. m = preview material. */
function makeRack(boxes, level, m) {
  const g = new THREE.Group();
  const steel = m || new THREE.MeshStandardMaterial({ color: 0x3d6fb3, roughness: .45, metalness: .55 });
  const deckM = m || new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: .55, metalness: .6 });
  const lipM = m || new THREE.MeshStandardMaterial({ color: 0xf2b632, roughness: .5, metalness: .2 });
  for (const b of boxes) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2 * b.h.x, 2 * b.h.y, 2 * b.h.z), b.k === 'leg' ? steel : b.k === 'deck' ? deckM : lipM);
    mesh.position.copy(b.c); mesh.castShadow = mesh.receiveShadow = !m; mesh.userData.shelfDeck = b.k !== 'leg'; g.add(mesh);
  }
  // diagonal braces on the two long sides (visual)
  const deck = boxes.find(b => b.k === 'deck'), { c, h } = deck, alongX = h.x >= h.z;
  for (const s of [-1, 1]) {
    const f = legFoot(level), len = 2 * (alongX ? h.x : h.z) - LEG, rise = deckTop(level) - DECK_T - f - .12, d = Math.hypot(len, rise);
    const br = new THREE.Mesh(new THREE.BoxGeometry(.025, .025, d), steel);
    br.position.set(alongX ? c.x : c.x + s * (h.x - LEG / 2), f + .06 + rise / 2, alongX ? c.z + s * (h.z - LEG / 2) : c.z);
    br.rotation.set(0, alongX ? Math.PI / 2 : 0, 0); br.rotateX(-Math.atan2(rise, len)); br.castShadow = !m; g.add(br);
  }
  return g;
}

export default {
  id: 'shelf', name: '2단 적재 선반', art: 'shelf', cost: 15000, target: 'floor', snd: 'impactMetal_heavy',
  help: `바닥을 클릭해 선반을 세워요. 선반 위 짐은 아래 짐을 누르지 않아요. 아래에는 높이 ${(DECK_Y - DECK_T).toFixed(2)}m 미만의 짐만 들어가요(옆에서 보며 넣거나, 먼저 싣고 선반을 씌우세요). Q/E: 방향. 선반 상판을 클릭하면 그 위에 선반을 하나 더 올려요(최대 3층).`,

  makePreview: () => new THREE.Group(),

  stacks: true,   // equipment/index.js: a pointer on a deck passes that shelf as input.base

  plan({ x, z, rot, base }, { T, headroom }) {
    let p;
    if (base) {   // on another shelf: lined up with it
      p = { rot: base.rot, x: base.x, z: base.z, hx: base.hx, hz: base.hz, level: base.level + 1, base };
    } else {
      const hx = (rot ? SZ : SX) / 2, hz = (rot ? SX : SZ) / 2, hw = T.w / 2, hl = T.l / 2;
      p = { rot, x: clamp(snap(x, SNAP), -hw + hx, hw - hx), z: clamp(snap(z, SNAP), -hl + hz, hl - hz), hx, hz, level: 0 };
    }
    p.boxes = parts(p.x, p.z, p.hx, p.hz, p.level); p.ok = true; p.why = '';
    if (base?.above) { p.ok = false; p.why = '이 선반 위에는 이미 선반이 있어요'; }
    else if (p.level >= MAX_LEVEL) { p.ok = false; p.why = `선반은 ${MAX_LEVEL + 1}층(선반 ${MAX_LEVEL}개)까지만 쌓을 수 있어요`; }
    else if (deckTop(p.level) + LIP_H > headroom - .02) { p.ok = false; p.why = `이 길에는 낮은 터널이 있어서 선반을 한 단 더 올리면 천장에 닿아요`; }
    return p;
  },

  box: plan => plan.boxes,

  showPreview(g, plan) {
    const key = plan.rot + ':' + plan.level;
    if (g.userData.key !== key) { g.clear(); g.add(makeRack(parts(0, 0, plan.hx, plan.hz, plan.level), plan.level, previewMat())); g.userData.key = key; }
    g.position.set(plan.x, 0, plan.z); setPreviewOk(g, plan.ok);
  },

  create(plan, { root, lw, bed, P, RAPIER }) {
    const cols = plan.boxes.map(b => lw.createCollider(RAPIER.ColliderDesc.cuboid(b.h.x, b.h.y, b.h.z).setTranslation(b.c.x, b.c.y, b.c.z).setFriction(P.bedFriction).setRestitution(.05), bed));
    const g = makeRack(plan.boxes, plan.level); root.add(g);
    const deck = plan.boxes.find(b => b.k === 'deck');
    const inst = {
      rot: plan.rot, x: plan.x, z: plan.z, hx: plan.hx, hz: plan.hz, level: plan.level, base: plan.base ?? null, above: null,
      meshes: [g], box: plan.boxes.map(b => ({ k: b.k, c: b.c.clone(), h: b.h.clone() })),
      support: g.children.filter(o => o.userData.shelfDeck),          // cargo can be set down on the deck and lip
      under: { c: new V3(plan.x, 0, plan.z), h: new V3(plan.hx, 0, plan.hz), top: deck.c.y - deck.h.y },   // the space below the deck
      destroy({ lw }) {
        for (const c of cols) if (lw.getCollider(c.handle)) lw.removeCollider(c, true);
        if (inst.base?.above === inst) inst.base.above = null;
      },
    };
    if (inst.base) inst.base.above = inst;
    return inst;
  },
};
