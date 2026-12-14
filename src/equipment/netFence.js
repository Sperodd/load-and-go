// 🥅 Net fence extension: a 1.2 m steel frame with a cargo net, clamped onto the
// top of a side rail or the tail gate. It raises that stretch of fence by EXTRA
// above the rail, whatever the fence upgrade, and never below MIN_TOP (the
// headboard's height), so a tall stack there cannot tip or slide over it.
//
// Physics: a fixed collider of the bed body on the fence line, outside the bed
// floor (it takes no loading space), from the floor up to the net top: cargo
// hits it exactly as it hits the rails. It is a NET, so wind blows through it:
// it does not shelter cargo from side wind (mechanics/wind.js still counts the
// cargo above the real rail).
// Tunnels: fixed equipment does not collide with the tunnel ceiling, so on a
// route with a tunnel the net stops just under it (api.headroom); when that
// leaves less than MIN_GAIN above the rail, it cannot be fitted at all.
//
// Click near a side rail, the tail gate or the headboard: it snaps to the nearest
// one. The headboard (HEAD_H) only takes a net when the net would be higher.
import * as THREE from 'three';
import { V3 } from '../core/util.js';
import { snap, clamp, previewMat, setPreviewOk } from './shared.js';

export const EXTRA = .8;      // net top above the rail top (m)
export const MIN_TOP = 1.45;  // never lower than this above the bed floor (headboard height)
const MIN_GAIN = .2;          // a net that adds less than this over the rail is not worth fitting
const ROOF_GAP = .02;         // stay this far under a tunnel ceiling
const HEAD_H = 1.45;          // headboard top (world/truck.js buildBedSides), the front edge's "rail"
const LEN = 1.2;              // length of one piece (m)
const T_OFF = .04, THICK = .04;   // fence centre line outside the bed edge, collider half-thickness ×2
const SNAP = .1;

/** Net top above the bed floor for a rail height, under the route's tunnel headroom. */
export const netTop = (railH, headroom = Infinity) => Math.min(Math.max(MIN_TOP, railH + EXTRA), headroom - ROOF_GAP);

/** Collider box (bed frame) of a piece on `edge` ('L', 'R', 'B' back, 'F' front) centred at `u` along it, `top` high. */
function boxOf(edge, u, len, T, top) {
  const hw = T.w / 2, hl = T.l / 2;
  if (edge === 'B' || edge === 'F') return { c: new V3(u, top / 2, (edge === 'F' ? 1 : -1) * (hl + T_OFF)), h: new V3(len / 2, top / 2, THICK / 2) };
  return { c: new V3((edge === 'R' ? 1 : -1) * (hw + T_OFF), top / 2, u), h: new V3(THICK / 2, top / 2, len / 2) };
}

/** Posts, top bar and a net above `railH` (the rail or headboard it stands on; bed frame, centred on the box). */
function makeNet(b, railH, m) {
  const g = new THREE.Group(), alongX = b.h.x > b.h.z, len = 2 * Math.max(b.h.x, b.h.z), top = 2 * b.h.y, y0 = railH, H = top - railH;
  const steel = m || new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: .45, metalness: .7 });
  const net = m || new THREE.MeshStandardMaterial({ color: 0x2fa36b, roughness: .8 });
  const box = (sx, sy, sz, mm, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(...(alongX ? [sx, sy, sz] : [sz, sy, sx])), mm); o.position.set(...(alongX ? [x, y, z] : [z, y, x])); o.castShadow = !m; g.add(o); };
  for (const s of [-1, 1]) box(.045, H + .08, .045, steel, s * (len / 2 - .03), y0 + H / 2 - .04, 0);   // posts, clamped over the rail cap
  box(len, .035, .035, steel, 0, top - .0175, 0);                                                       // top bar
  // net: a grid of cords
  const cols = Math.round(len / .12), rows = Math.max(1, Math.round(H / .12));
  for (let i = 1; i < cols; i++) box(.012, H - .035, .012, net, -len / 2 + len * i / cols, y0 + (H - .035) / 2, 0);
  for (let j = 1; j < rows; j++) box(len - .06, .012, .012, net, 0, y0 + H * j / rows, 0);
  g.position.copy(b.c).setY(0);
  return g;
}

export default {
  id: 'netFence', name: '그물 펜스 연장', art: 'netFence', cost: 6000, target: 'floor', snd: 'impactMetal_light',
  help: `펜스나 뒷문 근처 바닥을 클릭하면 그 펜스 위에 1.2m 길이의 그물을 달아요. 펜스 단계와 상관없이 ${EXTRA}m 더 높아지고(최소 ${MIN_TOP}m), 높게 쌓은 짐이 넘어가지 않아요. 그물이라 바람은 그대로 통하고, 터널이 있는 길에서는 천장 아래까지만 올라가요.`,

  makePreview: () => new THREE.Group(),

  plan({ x, z }, { T, headroom }) {
    const top = netTop(T.railH, headroom), hw = T.w / 2, hl = T.l / 2;
    // nearest edge: left / right rail, tail gate, or the headboard when the net would rise above it
    const head = top - HEAD_H >= MIN_GAIN;
    const d = { R: hw - x, L: x + hw, B: z + hl, F: head ? hl - z : Infinity };
    const edge = Object.keys(d).reduce((a, b) => d[b] < d[a] ? b : a);
    const across = edge === 'B' || edge === 'F', span = across ? T.w : T.l, len = Math.min(LEN, span);
    const u = clamp(snap(across ? x : z, SNAP), -span / 2 + len / 2, span / 2 - len / 2);
    const base = edge === 'F' ? HEAD_H : T.railH;   // what the net stands on
    const plan = { ok: true, why: '', edge, len, top, ...boxOf(edge, u, len, T, Math.max(top, base + .05)), base };
    if (top - base < MIN_GAIN) { plan.ok = false; plan.why = '이 길은 터널이 낮아서 펜스를 더 높일 수 없어요'; }
    return plan;
  },

  box: plan => ({ c: plan.c, h: plan.h }),

  showPreview(g, plan) {
    g.clear();
    g.add(makeNet({ c: new V3(), h: plan.h }, plan.base, previewMat()));
    g.position.copy(plan.c).setY(0); setPreviewOk(g, plan.ok);
  },

  create(plan, { root, lw, bed, P, RAPIER }) {
    const { c, h } = plan;
    const col = lw.createCollider(RAPIER.ColliderDesc.cuboid(h.x, h.y, h.z).setTranslation(c.x, c.y, c.z).setFriction(P.bedFriction).setRestitution(.05), bed);
    const g = makeNet(plan, plan.base); root.add(g);
    return {
      meshes: [g], box: { c: c.clone(), h: h.clone() },
      destroy({ lw }) { if (lw.getCollider(col.handle)) lw.removeCollider(col, true); },
    };
  },
};
