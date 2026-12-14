// 🥅 Net fence extension: a 1.2 m steel frame with a cargo net, clamped onto the
// top of a side rail or the tail gate. It raises that stretch of fence to TOP
// (the headboard's height), so a tall stack there cannot tip or slide over it.
//
// Physics: a fixed collider of the bed body on the fence line, outside the bed
// floor (it takes no loading space), from the floor up to TOP: cargo hits it
// exactly as it hits the rails. It is a NET, so wind blows through it: it does
// not shelter cargo from side wind (mechanics/wind.js still counts the cargo
// above the real rail). TOP stays at the headboard height, below every tunnel
// limit, so it never meets a tunnel ceiling the cargo would not.
//
// Click near a side rail or the tail gate: it snaps to the nearest one.
import * as THREE from 'three';
import { V3 } from '../core/util.js';
import { snap, clamp, previewMat, setPreviewOk } from './shared.js';

export const TOP = 1.45;      // net top above the bed floor (m), = headboard height
const LEN = 1.2;              // length of one piece (m)
const T_OFF = .04, THICK = .04;   // fence centre line outside the bed edge, collider half-thickness ×2
const SNAP = .1;

/** Collider box (bed frame) of a piece on `edge` ('L', 'R', 'B') centred at `u` along it. */
function boxOf(edge, u, len, T) {
  const hw = T.w / 2, hl = T.l / 2;
  if (edge === 'B') return { c: new V3(u, TOP / 2, -hl - T_OFF), h: new V3(len / 2, TOP / 2, THICK / 2) };
  return { c: new V3((edge === 'R' ? 1 : -1) * (hw + T_OFF), TOP / 2, u), h: new V3(THICK / 2, TOP / 2, len / 2) };
}

/** Posts, top bar and a net above the rail (bed frame, centred on the box). */
function makeNet(b, railH, m) {
  const g = new THREE.Group(), alongX = b.h.x > b.h.z, len = 2 * Math.max(b.h.x, b.h.z), y0 = railH, H = TOP - railH;
  const steel = m || new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: .45, metalness: .7 });
  const net = m || new THREE.MeshStandardMaterial({ color: 0x2fa36b, roughness: .8 });
  const box = (sx, sy, sz, mm, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(...(alongX ? [sx, sy, sz] : [sz, sy, sx])), mm); o.position.set(...(alongX ? [x, y, z] : [z, y, x])); o.castShadow = !m; g.add(o); };
  for (const s of [-1, 1]) box(.045, H + .08, .045, steel, s * (len / 2 - .03), y0 + H / 2 - .04, 0);   // posts, clamped over the rail cap
  box(len, .035, .035, steel, 0, TOP - .0175, 0);                                                       // top bar
  // net: a grid of cords
  const cols = Math.round(len / .12), rows = Math.max(1, Math.round(H / .12));
  for (let i = 1; i < cols; i++) box(.012, H - .035, .012, net, -len / 2 + len * i / cols, y0 + (H - .035) / 2, 0);
  for (let j = 1; j < rows; j++) box(len - .06, .012, .012, net, 0, y0 + H * j / rows, 0);
  g.position.copy(b.c).setY(0);
  return g;
}

export default {
  id: 'netFence', name: '그물 펜스 연장', art: 'netFence', cost: 6000, target: 'floor', snd: 'impactMetal_light',
  help: `펜스나 뒷문 근처 바닥을 클릭하면 그 펜스 위에 1.2m 길이의 그물 펜스를 달아 ${TOP}m까지 높여요. 높게 쌓은 짐이 넘어가지 않아요. 그물이라 바람은 그대로 통해요.`,

  makePreview: () => new THREE.Group(),

  plan({ x, z }, { T }) {
    if (T.railH >= TOP - .05) return { ok: false, why: '펜스가 이미 충분히 높아요', edge: 'R', ...boxOf('R', 0, LEN, T) };
    const hw = T.w / 2, hl = T.l / 2;
    // nearest edge: left / right rail or the tail gate (the headboard is already this high)
    const dR = hw - x, dL = x + hw, dB = z + hl, near = Math.min(dR, dL, dB);
    const edge = near === dB ? 'B' : near === dR ? 'R' : 'L';
    const span = edge === 'B' ? T.w : T.l, len = Math.min(LEN, span);
    const u = clamp(snap(edge === 'B' ? x : z, SNAP), -span / 2 + len / 2, span / 2 - len / 2);
    return { ok: true, why: '', edge, len, ...boxOf(edge, u, len, T), railH: T.railH };
  },

  box: plan => ({ c: plan.c, h: plan.h }),

  showPreview(g, plan) {
    g.clear(); if (!plan.railH) return;
    g.add(makeNet({ c: new V3(), h: plan.h }, plan.railH, previewMat()));
    g.position.copy(plan.c).setY(0); setPreviewOk(g, plan.ok);
  },

  create(plan, { root, lw, bed, P, RAPIER }) {
    const { c, h } = plan;
    const col = lw.createCollider(RAPIER.ColliderDesc.cuboid(h.x, h.y, h.z).setTranslation(c.x, c.y, c.z).setFriction(P.bedFriction).setRestitution(.05), bed);
    const g = makeNet(plan, plan.railH); root.add(g);
    return {
      meshes: [g], box: { c: c.clone(), h: h.clone() },
      destroy({ lw }) { if (lw.getCollider(col.handle)) lw.removeCollider(col, true); },
    };
  },
};
