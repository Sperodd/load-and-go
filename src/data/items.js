// Cargo catalogue. Each item is a list of primitive parts used both for the
// visual mesh and (unless `d: 1` = decor) for the physics colliders.
//   mass  kg · value  won · str  crush strength (N) before damage starts
// More cargo with special physics (liquids, rolling, top-heavy, slippery): itemsExtra.js.
import * as THREE from 'three';
import { EXTRA_ITEMS, EXTRA_SOUNDS } from './itemsExtra.js';

const COL = { wood: 0xb07a45, woodD: 0x6b4423, white: 0xf1f1ec, black: 0x18181d, metal: 0xa3abb5, fabric: 0x4f7cac, fabricD: 0x3b6191, green: 0x4f9a3c, terra: 0xc0623b, cream: 0xf3e6c4 };
const B = (w, h, d, x, y, z, c, o = {}) => ({ t: 'box', s: [w, h, d], p: [x, y, z], c, ...o });
const CY = (r, h, x, y, z, c, o = {}) => ({ t: 'cyl', r, h, p: [x, y, z], c, ...o });
const SP = (r, x, y, z, c, o = {}) => ({ t: 'sph', r, p: [x, y, z], c, ...o });
const DC = { d: 1 };

function bookParts() {
  const out = [], cols = [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xe67e22, 0xecf0f1];
  for (let r = 0; r < 4; r++) for (let b = 0; b < 6; b++) {
    const h = .22 + ((r * 7 + b * 3) % 4) * .025;
    out.push(B(.095, h, .2, -.3 + b * .118, .06 + r * .44 + h / 2, .04, cols[(r * 3 + b) % cols.length], DC));
  }
  for (let r = 0; r < 5; r++) out.push(B(.76, .025, .26, 0, .03 + r * .44, .01, COL.woodD, DC));
  return out;
}

export const ITEMS = {
  box_s: { name: '작은 박스', art: 'box-small', mass: 6, value: 40000, str: 500, parts: [B(.4, .35, .4, 0, .175, 0, 0xffffff, { tex: 'card' })] },
  box_m: { name: '중간 박스', art: 'box-medium', mass: 12, value: 60000, str: 600, parts: [B(.55, .45, .5, 0, .225, 0, 0xffffff, { tex: 'card' })] },
  box_l: { name: '큰 박스', art: 'box-large', mass: 18, value: 80000, str: 700, parts: [B(.7, .6, .6, 0, .3, 0, 0xffffff, { tex: 'card' })] },
  fragile: { name: '그릇 박스', art: 'dishes', mass: 10, value: 250000, str: 200, parts: [B(.5, .4, .5, 0, .2, 0, 0xffffff, { tex: 'fragile' })] },
  chair: { name: '의자', art: 'chair', mass: 7, value: 80000, str: 550, parts: [
    B(.46, .06, .46, 0, .45, 0, COL.wood), B(.05, .42, .05, .19, .21, .19, COL.woodD), B(.05, .42, .05, -.19, .21, .19, COL.woodD),
    B(.05, .42, .05, .19, .21, -.19, COL.woodD), B(.05, .42, .05, -.19, .21, -.19, COL.woodD), B(.46, .5, .05, 0, .73, -.205, COL.wood)] },
  lamp: { name: '스탠드 조명', art: 'floor-lamp', mass: 5, value: 120000, str: 150, parts: [
    CY(.16, .04, 0, .02, 0, COL.black), CY(.025, 1.3, 0, .69, 0, COL.metal, { metal: .7, rough: .3 }), CY(.22, .28, 0, 1.42, 0, COL.cream, { rt: .13, rb: .22 }),
    SP(.06, 0, 1.36, 0, 0xfff5c0, { d: 1, em: 0xffd77a })] },
  tv: { name: 'TV', art: 'tv', mass: 12, value: 900000, str: 150, parts: [
    B(.36, .03, .22, 0, .015, 0, COL.black), B(.06, .08, .05, 0, .07, 0, COL.black), B(1.0, .6, .07, 0, .41, 0, COL.black, { rough: .4 }),
    B(.94, .54, .006, 0, .41, .036, 0x1d2d4f, { d: 1, metal: .6, rough: .12 })] },
  plant: { name: '화분', art: 'potted-plant', mass: 15, value: 150000, str: 220, parts: [
    CY(.2, .36, 0, .18, 0, COL.terra, { rt: .2, rb: .15 }), SP(.32, 0, .64, 0, COL.green),
    SP(.18, .2, .78, .1, 0x5fae48, DC), SP(.16, -.18, .8, -.08, 0x3f8a30, DC), SP(.14, .05, .9, -.15, 0x6cbf52, DC)] },
  mattress: { name: '매트리스', art: 'mattress', mass: 25, value: 500000, str: 1200, parts: [B(1.4, .25, 1.9, 0, .125, 0, 0xffffff, { tex: 'mattress' })] },
  sofa: { name: '3인 소파', art: 'sofa', mass: 60, value: 1200000, str: 1000, parts: [
    B(2.0, .42, .85, 0, .21, 0, COL.fabric), B(2.0, .45, .22, 0, .645, -.315, COL.fabric),
    B(.2, .25, .85, .9, .545, 0, COL.fabricD), B(.2, .25, .85, -.9, .545, 0, COL.fabricD),
    B(.78, .09, .6, .4, .465, .1, 0x6894c4, DC), B(.78, .09, .6, -.4, .465, .1, 0x6894c4, DC)] },
  fridge: { name: '냉장고', art: 'fridge', mass: 80, value: 1800000, str: 1500, parts: [
    B(.7, 1.75, .7, 0, .875, 0, COL.white, { rough: .35 }), B(.7, .012, .004, 0, 1.15, .351, 0x888888, DC),
    B(.035, .45, .04, -.27, 1.45, .37, COL.metal, { d: 1, metal: .8, rough: .25 }), B(.035, .35, .04, -.27, .8, .37, COL.metal, { d: 1, metal: .8, rough: .25 })] },
  table: { name: '식탁', art: 'dining-table', mass: 25, value: 400000, str: 900, parts: [
    B(1.4, .05, .8, 0, .735, 0, COL.wood), B(.06, .71, .06, .62, .355, .33, COL.woodD), B(.06, .71, .06, -.62, .355, .33, COL.woodD),
    B(.06, .71, .06, .62, .355, -.33, COL.woodD), B(.06, .71, .06, -.62, .355, -.33, COL.woodD)] },
  wardrobe: { name: '옷장', art: 'wardrobe', mass: 70, value: 700000, str: 900, parts: [
    B(1.0, 1.9, .55, 0, .95, 0, COL.woodD), B(.012, 1.8, .004, 0, .95, .276, 0x3a2412, DC),
    SP(.025, .06, 1.0, .29, COL.metal, DC), SP(.025, -.06, 1.0, .29, COL.metal, DC)] },
  washer: { name: '세탁기', art: 'washer', mass: 65, value: 900000, str: 900, parts: [
    B(.6, .85, .6, 0, .425, 0, COL.white, { rough: .35 }), CY(.2, .03, 0, .42, .3, 0x9aa8b8, { d: 1, axis: 'z', metal: .6, rough: .3 }),
    CY(.15, .036, 0, .42, .3, 0x2f4560, { d: 1, axis: 'z', metal: .5, rough: .1 }), B(.6, .1, .02, 0, .78, .3, 0xdadada, DC)] },
  bookshelf: { name: '책장', art: 'bookshelf', mass: 35, value: 250000, str: 1000, parts: [B(.8, 1.8, .3, 0, .9, -.0, COL.wood, { d: 0 }), ...bookParts().map(p => ({ ...p, p: [p.p[0], p.p[1], p.p[2] + .07] }))] },
  mirror: { name: '전신 거울', art: 'mirror', mass: 8, value: 300000, str: 70, parts: [
    B(.8, 1.2, .05, 0, .6, 0, 0xc9a86a), B(.7, 1.1, .006, 0, .6, .027, 0xdfe8f0, { d: 1, metal: 1, rough: .05 })] },
  piano: { name: '업라이트 피아노', art: 'piano', mass: 220, value: 6000000, str: 800, parts: [
    B(1.5, 1.25, .6, 0, .625, 0, 0x121216, { rough: .18 }), B(1.5, .1, .28, 0, .72, .44, 0x121216, { rough: .18 }),
    B(1.4, .025, .2, 0, .78, .46, 0xf6f6f0, DC), B(1.2, .3, .02, 0, 1.0, .305, 0x2a2018, DC)] },
};

// Sounds per item (sample groups in assets/audio/sfx, see docs/ASSETS.md):
//   place  put down while loading · hit  crushed / knocked while driving · brk  breaks
const SOFT_M = 'impactSoft_medium', SOFT_H = 'impactSoft_heavy', WOOD_L = 'impactWood_light', WOOD_M = 'impactWood_medium',
  WOOD_H = 'impactWood_heavy', PLANK = 'impactPlank_medium', MET_M = 'impactMetal_medium', MET_H = 'impactMetal_heavy',
  PUNCH = 'impactPunch_heavy', GLASS_L = 'impactGlass_light', GLASS_M = 'impactGlass_medium';
const SOUNDS = {
  box_s:     { place: SOFT_M, hit: SOFT_M, brk: SOFT_H },
  box_m:     { place: SOFT_M, hit: SOFT_M, brk: SOFT_H },
  box_l:     { place: SOFT_H, hit: SOFT_H, brk: SOFT_H },
  fragile:   { place: SOFT_M, hit: GLASS_L, brk: GLASS_M },
  chair:     { place: WOOD_L, hit: WOOD_L, brk: WOOD_H },
  lamp:      { place: MET_M, hit: MET_M, brk: GLASS_L },
  tv:        { place: PLANK, hit: PLANK, brk: GLASS_M },
  plant:     { place: SOFT_H, hit: SOFT_M, brk: GLASS_L },
  mattress:  { place: SOFT_H, hit: SOFT_M, brk: SOFT_H },
  sofa:      { place: SOFT_H, hit: SOFT_H, brk: WOOD_H },
  fridge:    { place: MET_H, hit: MET_H, brk: MET_H },
  table:     { place: WOOD_M, hit: WOOD_M, brk: WOOD_H },
  wardrobe:  { place: WOOD_H, hit: WOOD_M, brk: WOOD_H },
  washer:    { place: MET_H, hit: MET_M, brk: MET_H },
  bookshelf: { place: WOOD_M, hit: PLANK, brk: WOOD_H },
  mirror:    { place: WOOD_L, hit: GLASS_L, brk: GLASS_M },
  piano:     { place: PUNCH, hit: WOOD_H, brk: WOOD_H },
};
const DEFAULT_SND = { place: SOFT_M, hit: SOFT_M, brk: SOFT_H };
Object.assign(ITEMS, EXTRA_ITEMS); Object.assign(SOUNDS, EXTRA_SOUNDS);

// Preprocess: centre colliders on the origin, derive size / density (weighted by part w) /
// centre of gravity / delivery fee / the traits shown to the player.
for (const [k, d] of Object.entries(ITEMS)) {
  d.key = k; d.snd = SOUNDS[k] || DEFAULT_SND;
  const bb = new THREE.Box3(), com = new THREE.Vector3(); let vol = 0, wvol = 0;
  for (const p of d.parts) {
    if (p.t === 'cyl') p.R = Math.max(p.rt ?? p.r, p.rb ?? p.r);
    if (p.d) continue;
    const [x, y, z] = p.p; let hx, hy, hz, v;
    if (p.t === 'box') { [hx, hy, hz] = p.s.map(v => v / 2); v = p.s[0] * p.s[1] * p.s[2]; }
    else if (p.t === 'cyl') {
      const r = p.R; v = Math.PI * r * r * p.h;
      if (p.axis === 'x') { hx = p.h / 2; hy = r; hz = r; } else if (p.axis === 'z') { hx = r; hy = r; hz = p.h / 2; } else { hx = r; hy = p.h / 2; hz = r; }
    } else { hx = hy = hz = p.r; v = 4 / 3 * Math.PI * p.r ** 3; }
    vol += v; wvol += v * (p.w ?? 1); com.addScaledVector(new THREE.Vector3(x, y, z), v * (p.w ?? 1));
    bb.expandByPoint(new THREE.Vector3(x - hx, y - hy, z - hz)); bb.expandByPoint(new THREE.Vector3(x + hx, y + hy, z + hz));
  }
  const c = bb.getCenter(new THREE.Vector3()); d.size = bb.getSize(new THREE.Vector3());
  for (const p of d.parts) p.p = [p.p[0] - c.x, p.p[1] - c.y, p.p[2] - c.z];
  d.density = d.mass / wvol;                                  // collider density = d.density × part w
  d.com = com.multiplyScalar(1 / wvol).sub(c);                // centre of gravity relative to the box centre
  d.fee = Math.max(3000, Math.round(d.value * 0.06 / 1000) * 1000);
  d.traits = traitsOf(d);
}

/** What makes an item tricky (loading HUD): [{ art, text }], art a picture name from ui/art.js (TRAITS). */
function traitsOf(d) {
  const t = [], solid = d.parts.filter(p => !p.d), add = (art, text) => t.push({ art, text });
  if (d.slosh) add('trait-slosh', '액체가 출렁임');
  if (d.com.y > d.size.y * .08 && d.size.y > d.size.x && d.size.y > .9) add('trait-top-heavy', '무게중심 높음');
  else if (d.size.y > 1.2 && Math.min(d.size.x, d.size.z) < d.size.y * .4) add('trait-tippy', '쉽게 넘어짐');
  if ((d.fric ?? .55) < .4) add('trait-slippery', '잘 미끄러짐');
  if ((d.fric ?? .55) > .85) add('trait-grippy', '잘 안 미끄러짐');
  // one ball, or cylinders lying on one common axle (a rug roll, a cable drum)
  const s0 = solid[0], k = { x: 0, z: 2 }[s0.axis], onAxle = p => p.t === 'cyl' && p.axis === s0.axis && Math.abs(p.p[1] - s0.p[1]) < .01 && Math.abs(p.p[2 - k] - s0.p[2 - k]) < .01;
  if (solid.every(p => p.t === 'sph') || (k !== undefined && solid.every(onAxle))) add('trait-rolls', '굴러다님');
  else if (solid.every(p => p.t === 'cyl' && !p.axis)) add('trait-rolls-tipped', '넘어지면 구름');
  if ((d.rest ?? .05) > .25) add('trait-bouncy', '잘 튐');
  return t;
}
