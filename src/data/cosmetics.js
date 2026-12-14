// Truck looks bought in the garage's 꾸미기 tab. Each one is a JSON file, content/cosmetics/<id>.json
// (docs/CONTENT.md); the order of "cosmetics" in content/index.json is the order in the shop.
// Looks only: nothing here may change physics, colliders or the truck's size (GDD P2).
//   slot    the part it dresses, a key of SLOTS
//   name    shown in the shop
//   price   won; 0 = owned from the start. Each slot needs one price-0 item: the default look
//   colors  the slot's colour keys (SLOTS[].keys), "#rrggbb" or "cab" = the cab paint's colour
//   metal, rough   finish of the slot's material, 0..1 (missing = the slot default's)
//   unlock  requirements before it can be bought (src/game/unlock.js), e.g. [{ stars: 20 }]
import { CONTENT } from './content.js';
import { save } from '../systems/save.js';
import { reqProblem } from '../game/unlock.js';

/** keys: colour keys an item of the slot sets (first = its swatch, second = the swatch's corner). */
export const SLOTS = [
  { k: 'paint', icon: 'palette', name: '캡 도색', desc: '운전석과 펜스 윗단', keys: ['cab', 'railCap', 'logo'] },
  { k: 'stripe', icon: 'stripe', name: '줄무늬', desc: '운전석 옆과 앞의 띠', keys: ['stripe'] },
  { k: 'rim', icon: 'disc', name: '휠 림', desc: '바퀴 휠의 색과 광택', keys: ['rim'] },
  { k: 'bed', icon: 'package', name: '적재함 패널', desc: '적재함 옆판과 뒷문', keys: ['rail'] },
  { k: 'trim', icon: 'bumper', name: '트림·범퍼', desc: '기둥, 띠, 거울, 범퍼', keys: ['trim', 'bumper'] },
];
export const DEFAULT_NAME = 'LOAD&GO', NAME_MAX = 10;

export const COSMETICS = Object.entries(CONTENT.cosmetics ?? {}).map(([id, c]) => ({ id, ...c }));
export const COS_BY_ID = Object.fromEntries(COSMETICS.map(c => [c.id, c]));
export const inSlot = k => COSMETICS.filter(c => c.slot === k);

// the original truck, used when a slot has no items
const FALLBACK = {
  paint: { colors: { cab: 0xff8a1f } }, stripe: { colors: { stripe: 0xffffff }, rough: .4, metal: 0 },
  rim: { colors: { rim: 0xc4cad1 }, metal: .8, rough: .3 }, bed: { colors: { rail: 0xdfe3e8 }, metal: .5, rough: .45 },
  trim: { colors: { trim: 0x2a2d33, bumper: 0x3b4048 }, metal: 0, rough: .6 },
};
const defaultOf = k => inSlot(k).find(c => !c.price) ?? { id: '', slot: k, price: 0, ...FALLBACK[k] };

export const owns = c => !c.price || !!save.cos.owned[c.id];
/** The item worn in slot k (the slot's default when nothing valid is equipped). */
export function equipped(k) { const c = COS_BY_ID[save.cos.equip[k]]; return c && c.slot === k && owns(c) ? c : defaultOf(k); }
export const companyName = () => save.cos.name || DEFAULT_NAME;
/** Trim, drop control characters, cap the length. */
export const cleanName = s => [...String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim()].slice(0, NAME_MAX).join('');

/**
 * What the truck model paints: { colors: { cab, railCap, logo, stripe, rim, rail, trim, bumper }, finish: { slot: { metal, rough } }, name }.
 * Equipped items, with `preview` ({ slot: item id, name: text }) tried on top.
 */
export function truckLook(preview = {}) {
  const pick = k => (COS_BY_ID[preview[k]]?.slot === k ? COS_BY_ID[preview[k]] : equipped(k));
  const colors = {}, finish = {};
  for (const s of SLOTS) {
    const c = pick(s.k), d = defaultOf(s.k);
    Object.assign(colors, c.colors);
    finish[s.k] = { metal: c.metal ?? d.metal, rough: c.rough ?? d.rough };
  }
  for (const k in colors) if (colors[k] === 'cab') colors[k] = colors.cab;
  colors.railCap ??= colors.cab; colors.logo ??= colors.cab; colors.bumper ??= colors.trim;
  return { colors, finish, name: preview.name != null ? cleanName(preview.name) || DEFAULT_NAME : companyName() };
}

/** Log broken cosmetics data once at startup. */
function checkCosmetics() {
  const warn = (c, m) => console.warn(`[꾸미기 ${c.id}] ${m}`);
  for (const c of COSMETICS) {
    const s = SLOTS.find(s => s.k === c.slot);
    if (!s) { warn(c, `없는 slot '${c.slot}' (${SLOTS.map(s => s.k).join(', ')})`); continue; }
    if (!(c.price >= 0)) warn(c, `price가 잘못되었습니다 (${c.price})`);
    if (c.colors?.[s.keys[0]] == null) warn(c, `colors.${s.keys[0]} 색이 없습니다`);
    for (const [k, v] of Object.entries(c.colors ?? {})) {
      if (!s.keys.includes(k)) warn(c, `'${c.slot}'에는 colors.${k}를 쓸 수 없습니다 (${s.keys.join(', ')})`);
      else if (typeof v !== 'number' && v !== 'cab') warn(c, `colors.${k}: "#rrggbb" 또는 "cab"이어야 합니다 (${v})`);
    }
    for (const r of c.unlock ?? []) { const e = reqProblem(r); if (e) warn(c, '해금 조건: ' + e); }
  }
  for (const s of SLOTS) if (!inSlot(s.k).some(c => !c.price)) console.warn(`[꾸미기] '${s.k}'에 가격 0인 기본 아이템이 없습니다`);
}
checkCosmetics();
