// Cargo added with maps 6-15. Same part format as items.js, plus the physical
// properties that make each one a different transport problem:
//   part  w: 2     relative density of this part (heavy base / heavy top → centre of gravity)
//   part  inv: 1   collider only, not drawn (a bundle drawn as separate decor parts)
//   part  glass: 1 drawn see-through · liquid: 1 the drawn liquid surface (tilts with the slosh)
//   item  fric     surface friction (default .55; steel .2-.35, rubber / sacks .9+)
//   item  rest     bounciness (default .05; tyres, melons .3-.4)
//   item  slosh    { share, freq, damp }: that share of the mass is liquid that keeps
//                  surging after the truck stops or turns (src/physics/slosh.js)
// Sounds: same sample groups as items.js.
const B = (w, h, d, x, y, z, c, o = {}) => ({ t: 'box', s: [w, h, d], p: [x, y, z], c, ...o });
const CY = (r, h, x, y, z, c, o = {}) => ({ t: 'cyl', r, h, p: [x, y, z], c, ...o });
const SP = (r, x, y, z, c, o = {}) => ({ t: 'sph', r, p: [x, y, z], c, ...o });
const DC = { d: 1 }, STEEL = { metal: .7, rough: .35 }, STONE = 0x9c978d, WOOD = 0xc49a62;

const pipeBundle = () => {
  const out = [B(.45, .22, 2.4, 0, .11, 0, 0, { inv: 1 })];
  for (const [x, y] of [[-.15, .07], [0, .07], [.15, .07], [-.075, .18], [.075, .18]]) out.push(CY(.07, 2.4, x, y, 0, 0x8d949c, { axis: 'z', d: 1, ...STEEL }));
  for (const z of [-.8, .8]) out.push(B(.47, .24, .05, 0, .12, z, 0xd94a2b, DC));
  return out;
};
const skiBundle = () => {
  const out = [B(.34, .14, 1.8, 0, .07, 0, 0, { inv: 1 })], cols = [0xe8453c, 0x2d6fd1, 0xf2c230, 0x2fa86b];
  cols.forEach((c, i) => out.push(B(.075, .1, 1.8, -.12 + i * .08, .05, 0, c, { d: 1, rough: .3 })));
  for (const z of [-.5, .5]) out.push(B(.36, .12, .06, 0, .07, z, 0x1d1f24, DC));
  return out;
};

export const EXTRA_ITEMS = {
  // ---- office (tunnel map: tall items must lie down under the height limit)
  server: { name: '서버 랙', icon: 'server', mass: 140, value: 3500000, str: 1000, parts: [
    B(.6, .5, 1.0, 0, .25, 0, 0x2b2f36, { w: 2.6, rough: .4, metal: .3 }), B(.6, 1.5, 1.0, 0, 1.25, 0, 0x2b2f36, { w: .7, rough: .4, metal: .3 }),
    B(.52, 1.85, .012, 0, 1.0, .505, 0xffffff, { d: 1, tex: 'rackFront', rough: .3 })] },
  copier: { name: '복합기', icon: 'printer', mass: 90, value: 1600000, str: 800, parts: [
    B(.62, 1.1, .66, 0, .55, 0, 0xe9e9e4, { rough: .45 }), B(.62, .08, .5, 0, 1.14, -.06, 0x3b3f46, DC), B(.3, .05, .16, .1, 1.13, .26, 0x1e2a3a, { d: 1, em: 0x3a6a9a })] },
  // ---- building site
  glass: { name: '판유리', icon: 'glass-pane', mass: 40, value: 700000, str: 320, parts: [
    B(1.4, 1.2, .12, 0, .6, 0, 0xa9dbe8, { glass: 1, rough: .05, metal: .2 }),
    B(1.4, .08, .14, 0, .04, 0, WOOD, DC), B(1.4, .08, .14, 0, 1.16, 0, WOOD, DC), B(.08, 1.2, .14, -.66, .6, 0, WOOD, DC), B(.08, 1.2, .14, .66, .6, 0, WOOD, DC)] },
  pipes: { name: '철 파이프 묶음', icon: 'pipe-bundle', mass: 130, value: 220000, str: 2000, fric: .22, parts: pipeBundle() },
  gas: { name: 'LPG 가스통', icon: 'gas-cylinder', mass: 48, value: 90000, str: 800, fric: .4, rest: .15, parts: [
    CY(.18, 1.05, 0, .525, 0, 0x5b86c4, { rough: .45, metal: .3 }), CY(.12, .14, 0, 1.12, 0, 0x8d949c, STEEL), CY(.04, .1, 0, 1.24, 0, 0xc9a640, { d: 1, metal: .8, rough: .3 })] },
  tires: { name: '타이어 더미', icon: 'tire-stack', mass: 36, value: 150000, str: 2000, fric: .95, rest: .4, parts: [
    CY(.34, .66, 0, .33, 0, 0x222326, { rough: .9 }), CY(.2, .67, 0, .33, 0, 0x8d949c, { d: 1, ...STEEL }), B(.7, .015, .1, 0, .22, 0, 0x111111, DC), B(.7, .015, .1, 0, .44, 0, 0x111111, DC)] },
  // ---- liquids (they keep surging after every stop and turn)
  drum: { name: '기름 드럼통', icon: 'oil-drum', mass: 180, value: 250000, str: 2000, fric: .35, slosh: { share: .8, freq: 1.2, damp: .08 }, parts: [
    CY(.29, .88, 0, .44, 0, 0x2f5fa8, { metal: .4, rough: .45 }), CY(.295, .03, 0, .3, 0, 0x244a86, DC), CY(.295, .03, 0, .6, 0, 0x244a86, DC), CY(.05, .03, .15, .89, 0, 0xd0d4d8, DC)] },
  watertank: { name: '물탱크', icon: 'water-tank', mass: 230, value: 380000, str: 1000, fric: .5, slosh: { share: .92, freq: .75, damp: .06 }, parts: [
    CY(.48, 1.0, 0, .5, 0, 0x3f8fd8, { rough: .5 }), CY(.16, .08, 0, 1.04, 0, 0x2d6fb0, DC), CY(.485, .04, 0, .25, 0, 0x3580c6, DC), CY(.485, .04, 0, .75, 0, 0x3580c6, DC)] },
  fishtank: { name: '대형 어항', icon: 'fish-tank', mass: 90, value: 1300000, str: 400, slosh: { share: .75, freq: 1.4, damp: .05 }, parts: [
    B(1.0, .6, .45, 0, .3, 0, 0xcfeef7, { glass: 1, rough: .05, metal: .2 }),
    B(.97, .44, .42, 0, .25, 0, 0x2a8fc4, { d: 1, liquid: 1, glass: 1 }), B(.97, .05, .42, 0, .03, 0, 0xe8d49a, DC),
    SP(.04, -.2, .3, 0, 0xff8a1f, { d: 1, em: 0x662200 }), SP(.035, .15, .2, .05, 0xffd23a, DC), B(1.02, .04, .47, 0, .6, 0, 0x1d1f24, DC), B(1.02, .04, .47, 0, .02, 0, 0x1d1f24, DC)] },
  // ---- farm (railway map)
  eggs: { name: '계란 상자', icon: 'egg', mass: 9, value: 90000, str: 150, parts: [B(.6, .32, .42, 0, .16, 0, 0xffffff, { tex: 'eggs' })] },
  melon: { name: '수박', icon: 'watermelon', mass: 7, value: 25000, str: 250, fric: .6, rest: .3, parts: [
    SP(.17, 0, .17, 0, 0xffffff, { tex: 'melon', rough: .45 }), CY(.012, .05, 0, .35, 0, 0x5a7a2a, DC)] },
  rice: { name: '쌀 포대', icon: 'rice-sack', mass: 20, value: 55000, str: 900, fric: .95, rest: 0, parts: [B(.48, .2, .78, 0, .1, 0, 0xffffff, { tex: 'sack', rough: 1 })] },
  // ---- temple (steep map: heavy and top-heavy stone and clay)
  onggi: { name: '장독', icon: 'onggi', mass: 55, value: 280000, str: 200, parts: [
    CY(.27, .3, 0, .15, 0, 0x6b3f26, { rt: .27, rb: .19, rough: .3, w: 1.3 }), CY(.27, .26, 0, .43, 0, 0x6b3f26, { rt: .2, rb: .27, rough: .3 }),
    CY(.2, .05, 0, .585, 0, 0x5a3420, { rt: .15, rb: .2, d: 1, rough: .3 })] },
  lantern: { name: '석등', icon: 'stone-lantern', mass: 170, value: 1800000, str: 800, parts: [
    B(.5, .22, .5, 0, .11, 0, STONE, { rough: .95 }), CY(.1, .62, 0, .53, 0, STONE, { rough: .95 }),
    B(.42, .36, .42, 0, 1.02, 0, STONE, { rough: .95, w: 1.5 }), B(.66, .12, .66, 0, 1.26, 0, 0x8f8a80, { rough: .95, w: 1.5 }),
    SP(.1, 0, 1.37, 0, 0x8f8a80, DC), B(.2, .18, .43, 0, 1.02, 0, 0x2a2622, DC)] },
  giwa: { name: '기와 묶음', icon: 'roof-tiles', mass: 65, value: 95000, str: 600, parts: [B(.5, .34, .42, 0, .17, 0, 0xffffff, { tex: 'giwa', rough: .7 })] },
  // ---- ski resort (crosswind map: big flat faces, light long bundles)
  vending: { name: '자판기', icon: 'vending-machine', mass: 270, value: 2400000, str: 900, parts: [
    B(.95, .6, .75, 0, .3, 0, 0xd8262e, { w: 2, rough: .4 }), B(.95, 1.25, .75, 0, 1.225, 0, 0xd8262e, { rough: .4 }),
    B(.8, 1.3, .012, 0, 1.1, .376, 0xffffff, { d: 1, tex: 'vending', em: 0x333333 })] },
  skis: { name: '스키 묶음', icon: 'skis', mass: 14, value: 450000, str: 350, fric: .3, parts: skiBundle() },
  // ---- seaside (cliff map: needs the 2.5 t truck, the kayak is longer than the 1 t bed)
  kayak: { name: '카약', icon: 'kayak', mass: 26, value: 950000, str: 800, parts: [
    B(.62, .36, 3.1, 0, .18, 0, 0xffb21f, { rough: .35 }), B(.4, .05, .7, 0, .385, .1, 0x1d1f24, DC), B(.3, .2, .3, 0, .1, 1.5, 0xf29a10, DC), B(.3, .2, .3, 0, .1, -1.5, 0xf29a10, DC)] },
  // ---- night bakery (rain map)
  cake: { name: '웨딩 케이크', icon: 'wedding-cake', mass: 8, value: 500000, str: 100, parts: [
    CY(.24, .16, 0, .08, 0, 0xfff6e6, { rough: .6 }), CY(.18, .14, 0, .23, 0, 0xfff1dc, { rough: .6 }), CY(.12, .12, 0, .36, 0, 0xffecd2, { rough: .6 }),
    SP(.035, .06, .44, 0, 0xe0303a, DC), SP(.035, -.05, .44, .03, 0xe0303a, DC), CY(.27, .015, 0, .0, 0, 0xd8c8a8, DC)] },
};

const SOFT_M = 'impactSoft_medium', SOFT_H = 'impactSoft_heavy', WOOD_L = 'impactWood_light', WOOD_M = 'impactWood_medium',
  WOOD_H = 'impactWood_heavy', PLANK = 'impactPlank_medium', MET_M = 'impactMetal_medium', MET_H = 'impactMetal_heavy',
  PUNCH = 'impactPunch_heavy', GLASS_L = 'impactGlass_light', GLASS_M = 'impactGlass_medium';
export const EXTRA_SOUNDS = {
  server:    { place: MET_H, hit: MET_M, brk: GLASS_M },
  copier:    { place: PLANK, hit: PLANK, brk: GLASS_M },
  glass:     { place: WOOD_L, hit: GLASS_L, brk: GLASS_M },
  pipes:     { place: MET_H, hit: MET_H, brk: MET_H },
  gas:       { place: MET_M, hit: MET_M, brk: MET_H },
  tires:     { place: SOFT_H, hit: SOFT_M, brk: SOFT_H },
  drum:      { place: MET_H, hit: MET_H, brk: MET_H },
  watertank: { place: SOFT_H, hit: SOFT_H, brk: SOFT_H },
  fishtank:  { place: PLANK, hit: GLASS_L, brk: GLASS_M },
  eggs:      { place: SOFT_M, hit: GLASS_L, brk: SOFT_H },
  melon:     { place: SOFT_M, hit: SOFT_M, brk: PUNCH },
  rice:      { place: SOFT_H, hit: SOFT_H, brk: SOFT_H },
  onggi:     { place: WOOD_M, hit: GLASS_L, brk: GLASS_M },
  lantern:   { place: PUNCH, hit: WOOD_H, brk: PUNCH },
  giwa:      { place: WOOD_M, hit: GLASS_L, brk: GLASS_M },
  vending:   { place: MET_H, hit: MET_M, brk: GLASS_M },
  skis:      { place: WOOD_L, hit: PLANK, brk: WOOD_H },
  kayak:     { place: PLANK, hit: PLANK, brk: WOOD_H },
  cake:      { place: SOFT_M, hit: SOFT_M, brk: SOFT_H },
};
