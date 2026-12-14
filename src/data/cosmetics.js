// Truck looks bought in the garage's 꾸미기 tab. Each one is a JSON file, content/cosmetics/<id>.json
// (docs/CONTENT.md); the order of "cosmetics" in content/index.json is the order in the shop.
// Looks only: nothing here may change physics, colliders or the truck's size (GDD P2).
//   slot    the part it dresses: 'paint' (cab colour) or 'rim' (wheel rims), see SLOTS
//   name    shown in the shop
//   price   won; 0 = owned from the start. Each slot needs one price-0 item: the default look
//   colors  paint: { cab, railCap?, logo? } (railCap and logo default to cab) · rim: { rim }
//   metal, rough   rim material, 0..1          match   'cab' = the rim takes the cab colour
//   unlock  requirements before it can be bought (src/game/unlock.js), e.g. [{ stars: 20 }]
import { CONTENT } from './content.js';
import { save } from '../systems/save.js';
import { reqProblem } from '../game/unlock.js';

export const SLOTS = [
  { k: 'paint', icon: 'palette', name: '캡 도색', desc: '운전석과 펜스 윗단의 색' },
  { k: 'rim', icon: 'disc', name: '휠 림', desc: '바퀴 휠의 색과 광택' },
];
export const DEFAULT_NAME = 'LOAD&GO', NAME_MAX = 10;

export const COSMETICS = Object.entries(CONTENT.cosmetics ?? {}).map(([id, c]) => ({ id, ...c }));
export const COS_BY_ID = Object.fromEntries(COSMETICS.map(c => [c.id, c]));
export const inSlot = k => COSMETICS.filter(c => c.slot === k);

// the look before any cosmetics data (matches the original truck), used when a slot has no items
const FALLBACK = {
  paint: { id: '', slot: 'paint', price: 0, colors: { cab: 0xff8a1f } },
  rim: { id: '', slot: 'rim', price: 0, colors: { rim: 0xc4cad1 }, metal: .8, rough: .3 },
};
const defaultOf = k => inSlot(k).find(c => !c.price) ?? FALLBACK[k];

export const owns = c => !c.price || !!save.cos.owned[c.id];
/** The item worn in slot k (the slot's default when nothing valid is equipped). */
export function equipped(k) { const c = COS_BY_ID[save.cos.equip[k]]; return c && c.slot === k && owns(c) ? c : defaultOf(k); }
export const companyName = () => save.cos.name || DEFAULT_NAME;
/** Trim, drop control characters, cap the length. */
export const cleanName = s => [...String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim()].slice(0, NAME_MAX).join('');

/** Colours for the truck model: the equipped items, with `preview` ({ paint, rim: id, name }) tried on top. */
export function truckLook(preview = {}) {
  const pick = k => (COS_BY_ID[preview[k]]?.slot === k ? COS_BY_ID[preview[k]] : equipped(k));
  const paint = pick('paint'), rim = pick('rim'), P = paint.colors;
  return {
    cab: P.cab, railCap: P.railCap ?? P.cab, logo: P.logo ?? P.cab,
    rim: rim.match === 'cab' ? P.cab : rim.colors?.rim ?? FALLBACK.rim.colors.rim,
    rimMetal: rim.metal ?? .8, rimRough: rim.rough ?? .3,
    name: preview.name != null ? cleanName(preview.name) || DEFAULT_NAME : companyName(),
  };
}

/** Log broken cosmetics data once at startup. */
function checkCosmetics() {
  const warn = (c, m) => console.warn(`[꾸미기 ${c.id}] ${m}`);
  for (const c of COSMETICS) {
    if (!SLOTS.some(s => s.k === c.slot)) warn(c, `없는 slot '${c.slot}' (${SLOTS.map(s => s.k).join(', ')})`);
    if (!(c.price >= 0)) warn(c, `price가 잘못되었습니다 (${c.price})`);
    if (c.slot === 'paint' && typeof c.colors?.cab !== 'number') warn(c, 'colors.cab 색이 없습니다 ("#rrggbb")');
    if (c.slot === 'rim' && c.match !== 'cab' && typeof c.colors?.rim !== 'number') warn(c, 'colors.rim 색이 없습니다 ("#rrggbb")');
    for (const r of c.unlock ?? []) { const e = reqProblem(r); if (e) warn(c, '해금 조건: ' + e); }
  }
  for (const s of SLOTS) if (!inSlot(s.k).some(c => !c.price)) console.warn(`[꾸미기] '${s.k}'에 가격 0인 기본 아이템이 없습니다`);
}
checkCosmetics();
