// Cargo added after the first catalogue: maps 6-15, everyday items that suit any
// contract, and items that match a map. Same part format as items.js, plus the physical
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

/** Firewood: six logs in a 3-2-1 pile, so the top is a ridge nothing sits on. */
const logPile = () => {
  const out = [], r = .085, up = r * Math.sqrt(3);
  for (const [x, y] of [[-2 * r, r], [0, r], [2 * r, r], [-r, r + up], [r, r + up], [0, r + 2 * up]]) {
    out.push(CY(r, .46, x, y, 0, 0x7a5230, { axis: 'z', rough: 1 }));
    out.push(CY(r * .84, .466, x, y, 0, 0xd9b27c, { axis: 'z', d: 1, rough: .95 }));
  }
  for (const z of [-.13, .13]) out.push(B(.5, .012, .03, 0, .004, z, 0xd8c08a, DC));
  return out;
};
/** Wooden crate of apples: the top layer really sticks out, so things stacked on it rock. */
const appleCrate = () => {
  const out = [B(.5, .26, .36, 0, .13, 0, 0xffffff, { tex: 'wood', rough: .9 })], cols = [0xd8322c, 0xc9281f, 0xe2543a, 0xb9cf3e];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) out.push(SP(.055, -.18 + i * .12, .27, -.11 + j * .11, cols[(i * 2 + j) % 4], { rough: .35 }));
  return out;
};
const paddleBundle = () => {
  const out = [B(.12, .1, 1.4, 0, .07, 0, 0, { inv: 1 }), B(.24, .14, .36, 0, .07, .87, 0, { inv: 1 }), B(.24, .14, .36, 0, .07, -.87, 0, { inv: 1 })];
  [[-.035, .045, 0xf2c230], [.035, .045, 0x2d6fd1], [0, .1, 0xe8453c]].forEach(([x, y, c], i) => {
    out.push(CY(.016, 1.8, x, y, 0, 0x2b2f36, { axis: 'z', d: 1, rough: .4 }));
    for (const e of [-1, 1]) out.push(B(.18, .03, .36, x * .8, .03 + i * .045, .87 * e, c, { d: 1, rough: .4 }));
  });
  for (const z of [-.4, .4]) out.push(B(.13, .12, .04, 0, .07, z, 0x1d1f24, DC));
  return out;
};

export const EXTRA_ITEMS = {
  // ---- office (tunnel map: tall items must lie down under the height limit)
  server: { name: '서버 랙', art: 'server-rack', mass: 140, value: 3500000, str: 1000, parts: [
    B(.6, .5, 1.0, 0, .25, 0, 0x2b2f36, { w: 2.6, rough: .4, metal: .3 }), B(.6, 1.5, 1.0, 0, 1.25, 0, 0x2b2f36, { w: .7, rough: .4, metal: .3 }),
    B(.52, 1.85, .012, 0, 1.0, .505, 0xffffff, { d: 1, tex: 'rackFront', rough: .3 })] },
  copier: { name: '복합기', art: 'copier', mass: 90, value: 1600000, str: 800, parts: [
    B(.62, 1.1, .66, 0, .55, 0, 0xe9e9e4, { rough: .45 }), B(.62, .08, .5, 0, 1.14, -.06, 0x3b3f46, DC), B(.3, .05, .16, .1, 1.13, .26, 0x1e2a3a, { d: 1, em: 0x3a6a9a })] },
  // ---- building site
  glass: { name: '판유리', art: 'glass-pane', mass: 40, value: 700000, str: 320, parts: [
    B(1.4, 1.2, .12, 0, .6, 0, 0xa9dbe8, { glass: 1, rough: .05, metal: .2 }),
    B(1.4, .08, .14, 0, .04, 0, WOOD, DC), B(1.4, .08, .14, 0, 1.16, 0, WOOD, DC), B(.08, 1.2, .14, -.66, .6, 0, WOOD, DC), B(.08, 1.2, .14, .66, .6, 0, WOOD, DC)] },
  pipes: { name: '철 파이프 묶음', art: 'pipe-bundle', mass: 130, value: 220000, str: 2000, fric: .22, parts: pipeBundle() },
  gas: { name: 'LPG 가스통', art: 'gas-cylinder', mass: 48, value: 90000, str: 800, fric: .4, rest: .15, parts: [
    CY(.18, 1.05, 0, .525, 0, 0x5b86c4, { rough: .45, metal: .3 }), CY(.12, .14, 0, 1.12, 0, 0x8d949c, STEEL), CY(.04, .1, 0, 1.24, 0, 0xc9a640, { d: 1, metal: .8, rough: .3 })] },
  tires: { name: '타이어 더미', art: 'tire-stack', mass: 36, value: 150000, str: 2000, fric: .95, rest: .4, parts: [
    CY(.34, .66, 0, .33, 0, 0x222326, { rough: .9 }), CY(.2, .67, 0, .33, 0, 0x8d949c, { d: 1, ...STEEL }), B(.7, .015, .1, 0, .22, 0, 0x111111, DC), B(.7, .015, .1, 0, .44, 0, 0x111111, DC)] },
  // ---- liquids (they keep surging after every stop and turn)
  drum: { name: '기름 드럼통', art: 'oil-drum', mass: 180, value: 250000, str: 2000, fric: .35, slosh: { share: .8, freq: 1.2, damp: .08 }, parts: [
    CY(.29, .88, 0, .44, 0, 0x2f5fa8, { metal: .4, rough: .45 }), CY(.295, .03, 0, .3, 0, 0x244a86, DC), CY(.295, .03, 0, .6, 0, 0x244a86, DC), CY(.05, .03, .15, .89, 0, 0xd0d4d8, DC)] },
  watertank: { name: '물탱크', art: 'water-tank', mass: 230, value: 380000, str: 1000, fric: .5, slosh: { share: .92, freq: .75, damp: .06 }, parts: [
    CY(.48, 1.0, 0, .5, 0, 0x3f8fd8, { rough: .5 }), CY(.16, .08, 0, 1.04, 0, 0x2d6fb0, DC), CY(.485, .04, 0, .25, 0, 0x3580c6, DC), CY(.485, .04, 0, .75, 0, 0x3580c6, DC)] },
  fishtank: { name: '대형 어항', art: 'fish-tank', mass: 90, value: 1300000, str: 400, slosh: { share: .75, freq: 1.4, damp: .05 }, parts: [
    B(1.0, .6, .45, 0, .3, 0, 0xcfeef7, { glass: 1, rough: .05, metal: .2 }),
    B(.97, .44, .42, 0, .25, 0, 0x2a8fc4, { d: 1, liquid: 1, glass: 1 }), B(.97, .05, .42, 0, .03, 0, 0xe8d49a, DC),
    SP(.04, -.2, .3, 0, 0xff8a1f, { d: 1, em: 0x662200 }), SP(.035, .15, .2, .05, 0xffd23a, DC), B(1.02, .04, .47, 0, .6, 0, 0x1d1f24, DC), B(1.02, .04, .47, 0, .02, 0, 0x1d1f24, DC)] },
  // ---- farm (railway map)
  eggs: { name: '계란 상자', art: 'egg-carton', mass: 9, value: 90000, str: 150, parts: [B(.6, .32, .42, 0, .16, 0, 0xffffff, { tex: 'eggs' })] },
  melon: { name: '수박', art: 'watermelon', mass: 7, value: 25000, str: 250, fric: .6, rest: .3, parts: [
    SP(.17, 0, .17, 0, 0xffffff, { tex: 'melon', rough: .45 }), CY(.012, .05, 0, .35, 0, 0x5a7a2a, DC)] },
  rice: { name: '쌀 포대', art: 'rice-sack', mass: 20, value: 55000, str: 900, fric: .95, rest: 0, parts: [B(.48, .2, .78, 0, .1, 0, 0xffffff, { tex: 'sack', rough: 1 })] },
  // ---- temple (steep map: heavy and top-heavy stone and clay)
  onggi: { name: '장독', art: 'onggi', mass: 55, value: 280000, str: 200, parts: [
    CY(.27, .3, 0, .15, 0, 0x6b3f26, { rt: .27, rb: .19, rough: .3, w: 1.3 }), CY(.27, .26, 0, .43, 0, 0x6b3f26, { rt: .2, rb: .27, rough: .3 }),
    CY(.2, .05, 0, .585, 0, 0x5a3420, { rt: .15, rb: .2, d: 1, rough: .3 })] },
  lantern: { name: '석등', art: 'stone-lantern', mass: 170, value: 1800000, str: 800, parts: [
    B(.5, .22, .5, 0, .11, 0, STONE, { rough: .95 }), CY(.1, .62, 0, .53, 0, STONE, { rough: .95 }),
    B(.42, .36, .42, 0, 1.02, 0, STONE, { rough: .95, w: 1.5 }), B(.66, .12, .66, 0, 1.26, 0, 0x8f8a80, { rough: .95, w: 1.5 }),
    SP(.1, 0, 1.37, 0, 0x8f8a80, DC), B(.2, .18, .43, 0, 1.02, 0, 0x2a2622, DC)] },
  giwa: { name: '기와 묶음', art: 'roof-tiles', mass: 65, value: 95000, str: 600, parts: [B(.5, .34, .42, 0, .17, 0, 0xffffff, { tex: 'giwa', rough: .7 })] },
  // ---- ski resort (crosswind map: big flat faces, light long bundles)
  vending: { name: '자판기', art: 'vending-machine', mass: 270, value: 2400000, str: 900, parts: [
    B(.95, .6, .75, 0, .3, 0, 0xd8262e, { w: 2, rough: .4 }), B(.95, 1.25, .75, 0, 1.225, 0, 0xd8262e, { rough: .4 }),
    B(.8, 1.3, .012, 0, 1.1, .376, 0xffffff, { d: 1, tex: 'vending', em: 0x333333 })] },
  skis: { name: '스키 묶음', art: 'skis', mass: 14, value: 450000, str: 350, fric: .3, parts: skiBundle() },
  // ---- seaside (cliff map: needs the 2.5 t truck, the kayak is longer than the 1 t bed)
  kayak: { name: '카약', art: 'kayak', mass: 26, value: 950000, str: 800, parts: [
    B(.62, .36, 3.1, 0, .18, 0, 0xffb21f, { rough: .35 }), B(.4, .05, .7, 0, .385, .1, 0x1d1f24, DC), B(.3, .2, .3, 0, .1, 1.5, 0xf29a10, DC), B(.3, .2, .3, 0, .1, -1.5, 0xf29a10, DC)] },
  // ---- night bakery (rain map)
  cake: { name: '웨딩 케이크', art: 'wedding-cake', mass: 8, value: 500000, str: 100, parts: [
    CY(.24, .16, 0, .08, 0, 0xfff6e6, { rough: .6 }), CY(.18, .14, 0, .23, 0, 0xfff1dc, { rough: .6 }), CY(.12, .12, 0, .36, 0, 0xffecd2, { rough: .6 }),
    SP(.035, .06, .44, 0, 0xe0303a, DC), SP(.035, -.05, .44, .03, 0xe0303a, DC), CY(.27, .015, 0, .0, 0, 0xd8c8a8, DC)] },

  // ==== everyday items (any contract)
  // stands on its casters: slides unless it is wedged or laid flat
  suitcase: { name: '여행 가방', art: 'suitcase', mass: 18, value: 180000, str: 900, fric: .28, parts: [
    B(.48, .7, .28, 0, .39, 0, 0x2a9d8f, { rough: .45 }), ...[[-.19, -.1], [.19, -.1], [-.19, .1], [.19, .1]].map(([x, z]) => B(.05, .04, .05, x, .02, z, 0x1d1f24)),
    ...[-.15, -.05, .05, .15].map(x => B(.02, .6, .29, x, .39, 0, 0x23857a, DC)), B(.22, .03, .05, 0, .755, 0, 0x1d1f24, DC)] },
  // the transformer is on the right: lopsided
  microwave: { name: '전자레인지', art: 'microwave', mass: 14, value: 160000, str: 380, parts: [
    B(.36, .29, .38, -.07, .145, 0, 0xe8eaec, { w: .6, rough: .4 }), B(.14, .29, .38, .18, .145, 0, 0xe8eaec, { w: 3, rough: .4 }),
    B(.32, .21, .01, -.07, .145, .192, 0x1b2230, { d: 1, metal: .5, rough: .15 }), B(.1, .05, .01, .18, .23, .192, 0x1b2230, { d: 1, em: 0x1f6f4a }), CY(.025, .02, .18, .1, .195, 0x9aa3ad, { d: 1, axis: 'z' })] },
  // drawers on one side only; small things fit in the knee space
  desk: { name: '사무용 책상', art: 'office-desk', mass: 34, value: 220000, str: 800, parts: [
    B(1.2, .04, .6, 0, .71, 0, 0xd9b98a), B(.4, .69, .54, .38, .345, 0, 0xeceff2, { w: 2 }), B(.04, .69, .54, -.57, .345, 0, 0xeceff2),
    ...[.14, .35, .56].flatMap(y => [B(.37, .19, .01, .38, y, .272, 0xdfe3e8, DC), B(.14, .02, .02, .38, y + .05, .282, 0x8d949c, DC)])] },
  // two wheels and a kickstand: falls towards the side without it
  bicycle: { name: '자전거', art: 'bicycle', mass: 14, value: 450000, str: 300, parts: [
    CY(.33, .05, 0, .33, .53, 0x222326, { axis: 'x', rough: .9 }), CY(.33, .05, 0, .33, -.53, 0x222326, { axis: 'x', rough: .9 }),
    B(.05, .36, .7, 0, .62, 0, 0, { inv: 1 }), B(.5, .05, .05, 0, 1.0, .42, 0x1d1f24), B(.14, .06, .25, 0, .92, -.27, 0x1d1f24), B(.04, .3, .04, -.17, .15, -.1, 0x8d949c),
    CY(.28, .054, 0, .33, .53, 0xc3cad1, { axis: 'x', d: 1, ...STEEL }), CY(.28, .054, 0, .33, -.53, 0xc3cad1, { axis: 'x', d: 1, ...STEEL }),
    B(.045, .045, .68, 0, .78, .06, 0xe8453c, DC), B(.045, .045, .66, 0, .46, .02, 0xe8453c, DC), B(.045, .56, .045, 0, .62, -.27, 0xe8453c, DC), B(.045, .64, .045, 0, .68, .42, 0xe8453c, DC), B(.045, .045, .4, 0, .4, -.4, 0xe8453c, DC)] },
  // a 2 m roll: lay it across the bed or wedge it
  rug: { name: '돌돌 만 러그', art: 'rug-roll', mass: 18, value: 350000, str: 2500, fric: .9, parts: [
    CY(.14, 2.0, 0, .14, 0, 0xa8443a, { axis: 'z', rough: 1 }), CY(.1, 2.006, 0, .14, 0, 0xe9d8b8, { axis: 'z', d: 1, rough: 1 }), CY(.06, 2.012, 0, .14, 0, 0xa8443a, { axis: 'z', d: 1, rough: 1 }),
    ...[-.88, .88].map(z => CY(.143, .08, 0, .14, z, 0xe9d8b8, { axis: 'z', d: 1, rough: 1 })), ...[-.4, .4].map(z => CY(.144, .03, 0, .14, z, 0x2b2f36, { axis: 'z', d: 1 }))] },
  // light springy plastic: hops over bumps, lid caves in under weight
  bin: { name: '리빙 박스', art: 'storage-bin', mass: 8, value: 60000, str: 240, fric: .35, rest: .3, parts: [
    B(.58, .36, .42, 0, .18, 0, 0xbfe3f2, { glass: 1, rough: .2 }), B(.6, .04, .44, 0, .35, 0, 0x2d8fd1, { d: 1, rough: .5 }),
    B(.24, .2, .34, -.13, .11, 0, 0xf2994a, DC), B(.22, .15, .34, .13, .085, 0, 0x6cc26a, DC), B(.03, .1, .16, .3, .3, 0, 0x1f6fa8, DC), B(.03, .1, .16, -.3, .3, 0, 0x1f6fa8, DC)] },

  // ==== items that match a map
  // ---- seaside pension (wind)
  // all the weight sits on thin legs, and nothing can go on the round lid
  grill: { name: '바비큐 그릴', art: 'bbq-grill', mass: 24, value: 260000, str: 450, parts: [
    ...[[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].map(([x, z]) => B(.04, .54, .04, x, .27, z, 0x8d949c, STEEL)),
    CY(.29, .2, 0, .63, 0, 0x1d1f24, { rt: .29, rb: .2, rough: .35 }), SP(.27, 0, .73, 0, 0xc9302a, { rough: .3 }), B(.12, .03, .04, 0, 1.01, 0, 0x2a2019, DC), B(.42, .02, .42, 0, .2, 0, 0x8d949c, DC)] },
  // upright it is a sail, lying down it takes 2.2 m of bed
  parasol: { name: '파라솔', art: 'parasol', mass: 25, value: 180000, str: 600, parts: [
    CY(.27, .09, 0, .045, 0, 0x6f757c, { w: 5, rough: .9 }), CY(.025, 2.1, 0, 1.13, 0, 0xf1f1ec, { w: 3 }), CY(.1, 1.2, 0, 1.5, 0, 0xe8453c, { rt: .035, rb: .1, w: .5 }),
    CY(.075, .05, 0, 1.46, 0, 0xffffff, DC), CY(.1, .05, 0, .93, 0, 0xffffff, DC)] },
  // ---- snowy villa
  // hard, rough and pointed on top: crushes what it lands on, carries nothing
  firewood: { name: '장작 묶음', art: 'firewood', mass: 24, value: 40000, str: 3000, fric: .9, parts: logPile() },
  // a heavy seat on one thin post
  pianostool: { name: '피아노 의자', art: 'piano-stool', mass: 9, value: 250000, str: 320, parts: [
    CY(.19, .04, 0, .02, 0, 0x121216, { rough: .3 }), CY(.035, .4, 0, .24, 0, 0x9aa3ad, STEEL), CY(.2, .1, 0, .49, 0, 0x7a1f24, { w: 2, rough: .5 }), CY(.203, .02, 0, .45, 0, 0x121216, DC)] },
  // ---- café
  // heavy and delicate at once, with a boiler full of water
  espresso: { name: '커피 머신', art: 'espresso-machine', mass: 55, value: 1200000, str: 450, slosh: { share: .2, freq: 1.9, damp: .1 }, parts: [
    B(.76, .48, .5, 0, .27, 0, 0, { inv: 1 }), ...[[-.33, -.2], [.33, -.2], [-.33, .2], [.33, .2]].map(([x, z]) => B(.06, .03, .06, x, .015, z, 0x1d1f24)),
    B(.76, .12, .5, 0, .09, 0, 0xc3cad1, { d: 1, ...STEEL }), B(.76, .2, .26, 0, .25, -.12, 0x2b2f36, DC), B(.76, .17, .5, 0, .425, 0, 0xb3262b, { d: 1, rough: .3 }), B(.6, .03, .4, 0, .52, 0, 0xc3cad1, { d: 1, ...STEEL }),
    ...[-.2, .2].flatMap(x => [CY(.05, .06, x, .31, .13, 0xc3cad1, { d: 1, ...STEEL }), B(.03, .03, .16, x, .28, .22, 0x1d1f24, DC), CY(.035, .06, x, .18, .13, 0xffffff, DC)]),
    CY(.035, .012, 0, .42, .255, 0xffffff, { d: 1, axis: 'z' })] },
  // a full-size jute sack standing up: heavy, and it rolls once it is down
  coffee: { name: '커피 원두 자루', art: 'coffee-sack', mass: 60, value: 420000, str: 1400, fric: .9, rest: 0, parts: [
    CY(.25, .68, 0, .34, 0, 0xffffff, { tex: 'jute', rt: .22, rb: .25, rough: 1 }), CY(.09, .1, 0, .73, 0, 0xb08a55, { rt: .12, rb: .06, rough: 1 }), CY(.065, .02, 0, .69, 0, 0x8a2f24, DC)] },
  // ---- data centre
  // lead in a shoebox: huge load on a small footprint, and it slides
  ups: { name: 'UPS 배터리', art: 'ups-battery', mass: 95, value: 1200000, str: 2600, fric: .3, parts: [
    B(.44, .28, .66, 0, .14, 0, 0x2b2f36, { rough: .4, metal: .3 }), B(.3, .08, .01, 0, .2, .332, 0x1e2a3a, { d: 1, em: 0x2f9a5a }), B(.38, .06, .01, 0, .07, .332, 0xffcc1a, DC),
    ...[-.12, .12].map(x => CY(.025, .03, x, .295, -.2, x < 0 ? 0xd8322c : 0x18181d, DC))] },
  // must stay on its edge; a push from the side folds it over
  monitor: { name: '모니터 상자', art: 'monitor-box', mass: 8, value: 450000, str: 130, parts: [B(.78, .56, .18, 0, .28, 0, 0xffffff, { tex: 'monitorBox' })] },
  // ---- orchard
  apples: { name: '사과 상자', art: 'apple-crate', mass: 16, value: 90000, str: 300, rest: .1, parts: appleCrate() },
  // ---- temple
  // smooth bronze: slides on a slope, and tipped over it rolls round in a circle
  bell: { name: '범종', art: 'bronze-bell', mass: 120, value: 900000, str: 3000, fric: .3, parts: [
    CY(.3, .16, 0, .08, 0, 0x6f7f5a, { rt: .28, rb: .3, metal: .6, rough: .45 }), CY(.28, .4, 0, .36, 0, 0x7d8a5f, { rt: .22, rb: .28, metal: .6, rough: .45 }), CY(.22, .1, 0, .61, 0, 0x7d8a5f, { rt: .13, rb: .22, metal: .6, rough: .45 }),
    CY(.293, .03, 0, .15, 0, 0xb59a4a, { d: 1, metal: .7, rough: .4 }), CY(.246, .03, 0, .45, 0, 0xb59a4a, { d: 1, metal: .7, rough: .4 }), CY(.05, .02, 0, .3, .262, 0xb59a4a, { d: 1, axis: 'z', metal: .7, rough: .4 }),
    B(.03, .1, .04, -.06, .7, 0, 0x5f6b48, DC), B(.03, .1, .04, .06, .7, 0, 0x5f6b48, DC), B(.15, .03, .04, 0, .75, 0, 0x5f6b48, DC)] },
  // ---- night aquarium
  // an open tub on a wet base: sloshes and skates at the same time
  livefish: { name: '활어 통', art: 'live-fish-tub', mass: 85, value: 600000, str: 800, fric: .33, slosh: { share: .8, freq: 1.1, damp: .05 }, parts: [
    B(.8, .5, .56, 0, .25, 0, 0, { inv: 1 }), B(.8, .42, .56, 0, .21, 0, 0x2d6fb0, { d: 1, rough: .5 }),
    ...[-1, 1].flatMap(e => [B(.8, .08, .04, 0, .46, .26 * e, 0x3f8fd8, DC), B(.04, .08, .56, .38 * e, .46, 0, 0x3f8fd8, DC)]),
    B(.72, .04, .48, 0, .45, 0, 0x57b8e0, { d: 1, liquid: 1, glass: 1 }), SP(.05, -.16, .46, .06, 0xff8a1f, DC), SP(.045, .15, .46, -.08, 0xc3cad1, DC), SP(.04, .02, .46, .14, 0xd8322c, DC)] },
  // no flat side at all, and almost no strength
  coral: { name: '산호 장식', art: 'coral', mass: 12, value: 420000, str: 80, parts: [
    CY(.17, .07, 0, .035, 0, 0x8f8a80, { rough: .95, w: 2 }), CY(.06, .3, 0, .22, 0, 0xff7f7a, { rough: .8 }), SP(.1, .13, .34, .04, 0xff9a8f, { rough: .8 }), SP(.1, -.13, .31, -.04, 0xff7f7a, { rough: .8 }), SP(.09, 0, .45, 0, 0xffb0a0, { rough: .8 }),
    SP(.06, .2, .42, .05, 0xff7f7a, DC), SP(.06, -.2, .4, -.05, 0xffb0a0, DC), SP(.05, .05, .54, .02, 0xff7f7a, DC), SP(.06, .02, .3, .13, 0xffb0a0, DC)] },
  // ---- building site
  // dense, and the paper starts to tear once another sack lies on top
  cement: { name: '시멘트 포대', art: 'cement-bag', mass: 40, value: 30000, str: 620, rest: 0, parts: [B(.42, .14, .62, 0, .07, 0, 0xffffff, { tex: 'cement', rough: 1 })] },
  // rubber feet hold it down, but the point carries nothing
  cones: { name: '라바콘 더미', art: 'traffic-cones', mass: 12, value: 70000, str: 1500, fric: .95, rest: .3, parts: [
    B(.4, .07, .4, 0, .035, 0, 0x1d1f24, { w: 5, rough: .9 }), CY(.15, .56, 0, .35, 0, 0xff6a1f, { rt: .095, rb: .15 }), CY(.095, .32, 0, .79, 0, 0xff6a1f, { rt: .055, rb: .095 }), CY(.055, .22, 0, 1.06, 0, 0xff6a1f, { rt: .025, rb: .055 }),
    CY(.14, .12, 0, .42, 0, 0xffffff, { d: 1, rt: .126, rb: .14 }), CY(.085, .1, 0, .84, 0, 0xffffff, { d: 1, rt: .074, rb: .087 }), B(.38, .015, .38, 0, .085, 0, 0xff6a1f, DC), B(.34, .03, .34, 0, .11, 0, 0x1d1f24, DC)] },
  // ---- desert resort
  // long, hollow and springy: jumps on every dune
  sunbed: { name: '선베드', art: 'sun-lounger', mass: 13, value: 180000, str: 420, fric: .32, rest: .28, parts: [
    B(.62, .05, 1.85, 0, .3, 0, 0xf1f1ec), ...[[-.27, -.75], [.27, -.75], [-.27, .75], [.27, .75]].map(([x, z]) => B(.05, .28, .05, x, .14, z, 0xb07a45)), B(.54, .1, .3, 0, .375, -.72, 0xff8a1f, { w: .4, rough: .95 }),
    ...[-.45, -.2, .05, .3, .55, .8].map(z => B(.56, .02, .12, 0, .333, z, z * 4 % 2 ? 0x2a9d8f : 0xe9f5f3, { d: 1, rough: .95 }))] },
  // ---- ski resort (crosswind)
  // a bench with a steel arm sticking up: tall, awkward and catches the wind
  liftchair: { name: '리프트 의자', art: 'lift-chair', mass: 42, value: 800000, str: 800, parts: [
    B(1.15, .07, .45, 0, .36, 0, 0x2d6fd1), B(1.15, .46, .06, 0, .63, -.2, 0x2d6fd1), B(.06, .33, .45, -.5, .165, 0, 0x8d949c, STEEL), B(.06, .33, .45, .5, .165, 0, 0x8d949c, STEEL),
    B(.08, 1.4, .08, 0, 1.0, -.27, 0xa3abb5, { w: 4, ...STEEL }), B(.34, .12, .14, 0, 1.74, -.22, 0x2b2f36, { w: 4 }), B(1.0, .03, .03, 0, .66, .2, 0xf2c230, DC), B(.03, .3, .03, -.49, .52, .2, 0xf2c230, DC), B(.03, .3, .03, .49, .52, .2, 0xf2c230, DC)] },
  // ---- tea farm
  // big, nearly weightless and soft: takes the room of a heavy item but crushes like an egg box
  tea: { name: '찻잎 대바구니', art: 'tea-basket', mass: 7, value: 260000, str: 110, parts: [
    CY(.34, .54, 0, .27, 0, 0xffffff, { tex: 'wicker', rt: .34, rb: .27, rough: 1 }), SP(.25, 0, .37, 0, 0x4f9a3c, { d: 1, rough: 1 }), SP(.17, .12, .46, .06, 0x6cbf52, { d: 1, rough: 1 }), SP(.16, -.12, .46, -.05, 0x3f8a30, { d: 1, rough: 1 }), CY(.348, .03, 0, .535, 0, 0x8a5a2c, DC)] },
  // ---- desert plant
  // 170 kg on two rims: rolls front to back until it is chocked or laid flat
  cabledrum: { name: '전선 드럼', art: 'cable-drum', mass: 170, value: 800000, str: 2500, parts: [
    CY(.48, .06, -.25, .48, 0, 0xc49a62, { axis: 'x', rough: .9 }), CY(.48, .06, .25, .48, 0, 0xc49a62, { axis: 'x', rough: .9 }), CY(.33, .44, 0, .48, 0, 0x1d1f24, { axis: 'x', rough: .6, w: 2.5 }),
    ...[-.14, -.05, .05, .14].map(x => CY(.337, .03, x, .48, 0, 0x2f343c, { axis: 'x', d: 1 })), CY(.09, .57, 0, .48, 0, 0x8d949c, { axis: 'x', d: 1, ...STEEL }), ...[-.281, .281].map(x => CY(.4, .006, x, .48, 0, 0xb58850, { axis: 'x', d: 1, rough: .9 }))] },
  // ---- kayak club (2.5 t truck)
  // wide at both ends, thin in the middle: weight on the shafts snaps them
  paddles: { name: '패들 묶음', art: 'paddle-bundle', mass: 7, value: 320000, str: 160, fric: .35, parts: paddleBundle() },
  // a light springy ball that the wind can carry off
  lifevest: { name: '구명조끼 자루', art: 'life-vest-sack', mass: 6, value: 160000, str: 2500, fric: .8, rest: .35, parts: [
    SP(.33, 0, .33, 0, 0xff7a1f, { rough: .9 }), CY(.332, .06, 0, .33, 0, 0xf2f2ea, { d: 1, rough: .9 }), CY(.08, .1, 0, .68, 0, 0xd85f12, { d: 1, rt: .11, rb: .05 }), CY(.06, .02, 0, .645, 0, 0x1d1f24, DC)] },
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
  suitcase:  { place: PLANK, hit: PLANK, brk: PLANK },
  microwave: { place: MET_M, hit: MET_M, brk: GLASS_M },
  desk:      { place: WOOD_M, hit: WOOD_M, brk: WOOD_H },
  bicycle:   { place: MET_M, hit: MET_M, brk: MET_H },
  rug:       { place: SOFT_H, hit: SOFT_M, brk: SOFT_H },
  bin:       { place: PLANK, hit: PLANK, brk: GLASS_L },
  grill:     { place: MET_M, hit: MET_M, brk: MET_H },
  parasol:   { place: WOOD_M, hit: WOOD_L, brk: WOOD_H },
  firewood:  { place: WOOD_H, hit: WOOD_M, brk: WOOD_H },
  pianostool:{ place: WOOD_L, hit: WOOD_L, brk: WOOD_H },
  espresso:  { place: MET_H, hit: MET_M, brk: GLASS_M },
  coffee:    { place: SOFT_H, hit: SOFT_H, brk: SOFT_H },
  ups:       { place: MET_H, hit: MET_H, brk: MET_H },
  monitor:   { place: SOFT_M, hit: PLANK, brk: GLASS_M },
  apples:    { place: WOOD_M, hit: WOOD_L, brk: PUNCH },
  bell:      { place: PUNCH, hit: MET_H, brk: MET_H },
  livefish:  { place: SOFT_H, hit: PLANK, brk: PUNCH },
  coral:     { place: WOOD_L, hit: GLASS_L, brk: GLASS_M },
  cement:    { place: SOFT_H, hit: SOFT_H, brk: PUNCH },
  cones:     { place: SOFT_M, hit: SOFT_M, brk: PLANK },
  sunbed:    { place: PLANK, hit: PLANK, brk: WOOD_H },
  liftchair: { place: MET_H, hit: MET_M, brk: MET_H },
  tea:       { place: SOFT_M, hit: SOFT_M, brk: WOOD_H },
  cabledrum: { place: WOOD_H, hit: WOOD_H, brk: WOOD_H },
  paddles:   { place: WOOD_L, hit: PLANK, brk: WOOD_H },
  lifevest:  { place: SOFT_M, hit: SOFT_M, brk: SOFT_H },
};
