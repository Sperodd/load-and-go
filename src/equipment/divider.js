// 🧱 Temporary divider: a plywood panel with steel posts that stands anywhere on
// the bed floor, as tall as the truck's side fence. It is an extra piece of
// fence: a fixed wall in the bed's physics world, so cargo bumps into it
// exactly as it bumps into the rails (and takes the same impact damage).
//
// Q / E turns it 90°: across the bed (stops cargo sliding forward / back) or
// lengthwise (splits the bed into a left and right lane).
import * as THREE from 'three';
import { V3 } from '../core/util.js';
import { getTex } from '../render/textures.js';
import { snap, clamp, previewMat, setPreviewOk } from './shared.js';

const LEN = 1.0;             // panel length (m)
const THICK = .05;           // panel thickness (m)
const SNAP = .05;

function dims(rot, T) {
  const h = T.railH;
  return rot === 0 ? new V3(LEN / 2, h / 2, THICK / 2) : new V3(THICK / 2, h / 2, LEN / 2);
}

/** Panel mesh built for half extents h (bed frame, centred on the origin). */
function makePanel(h, m) {
  const g = new THREE.Group(), alongX = h.x > h.z, len = 2 * Math.max(h.x, h.z), H = 2 * h.y;
  const ply = m || (() => { const t = getTex('wood').clone(); t.needsUpdate = true; t.repeat.set(len / 1.2, H / 1.2); return new THREE.MeshStandardMaterial({ map: t, color: 0xe2c08a, roughness: .85 }); })();
  const steel = m || new THREE.MeshStandardMaterial({ color: 0x5b636c, roughness: .45, metalness: .7 });
  const box = (sx, sy, sz, mm, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...(alongX ? [sx, sy, sz] : [sz, sy, sx])), mm); b.position.set(...(alongX ? [x, y, z] : [z, y, x])); b.castShadow = b.receiveShadow = !m; g.add(b); };
  box(len - .08, H - .03, THICK * .7, ply, 0, -.015, 0);                 // plywood sheet
  box(len, .03, THICK, steel, 0, h.y - .015, 0);                          // top rail
  for (const s of [-1, 1]) box(.04, H, THICK, steel, s * (len / 2 - .02), 0, 0);   // end posts
  for (const s of [-1, 1]) box(.16, .012, .2, steel, s * (len / 2 - .05), -h.y + .006, 0);  // floor feet
  return g;
}

export default {
  id: 'divider', name: '임시 칸막이', icon: 'divider', cost: 5000, target: 'floor', snd: 'impactPlank_medium',
  help: '적재함 바닥을 클릭해 세워요. 펜스와 같은 높이의 벽입니다. Q/E: 가로 ↔ 세로.',

  makePreview: () => new THREE.Group(),

  plan({ x, z, rot }, { T }) {
    const h = dims(rot, T), hw = T.w / 2, hl = T.l / 2;
    const cx = clamp(snap(x, SNAP), -hw + h.x, hw - h.x), cz = clamp(snap(z, SNAP), -hl + h.z, hl - h.z);
    return { ok: true, why: '', rot, c: new V3(cx, h.y, cz), h };
  },

  box: plan => ({ c: plan.c, h: plan.h }),

  showPreview(g, plan) {
    const key = plan.rot + ':' + plan.h.y;
    if (g.userData.key !== key) { g.clear(); g.add(makePanel(plan.h, previewMat())); g.userData.key = key; }
    g.position.copy(plan.c); setPreviewOk(g, plan.ok);
  },

  create(plan, { root, lw, bed, P, RAPIER }) {
    const { c, h } = plan;
    const col = lw.createCollider(RAPIER.ColliderDesc.cuboid(h.x, h.y, h.z).setTranslation(c.x, c.y, c.z).setFriction(P.bedFriction).setRestitution(.05), bed);
    const g = makePanel(h); g.position.copy(c); root.add(g);
    return {
      meshes: [g], box: { c: c.clone(), h: h.clone() },
      destroy({ lw }) { if (lw.getCollider(col.handle)) lw.removeCollider(col, true); },
    };
  },
};
