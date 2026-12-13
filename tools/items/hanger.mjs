// 행거: a tall clothes rack with a few garments on hangers. Narrow feet, so it tips sideways and catches wind.
import { B, CY, BAR, RING, RBOX, deco, both, SOUND } from '../itemKit.mjs';
const CHROME = { metal: .8, rough: .25 }, STEEL = 0xc9d0d7, WIRE = 0x8d99a6, CLOTH = { rough: .9 };
const RAIL = 1.61, TOP = 1.53;            // rail height · shoulder line of the hung clothes
// garment: x position, colour, collar/trim colour, length, kind ('shirt' sleeves, 'coat' long sleeves, 'dress' flared)
const CLOTHES = [
  [-.33, 0xe5533d, 0xffffff, .62, 'shirt'],
  [-.15, 0x3d8fe0, 0x2a5f9e, .82, 'coat'],
  [.03, 0xffcf4d, 0xe0a52c, .72, 'dress'],
  [.21, 0x6cc26a, 0xffffff, .6, 'shirt'],
  [.37, 0x8e5ab8, 0x6a3f8f, .66, 'shirt'],
];

/** A wire hanger with its hook round the rail. */
const hanger = x => [
  RING(.022, .004, x, RAIL, 0, WIRE, { axis: 'x' }),
  ...both(s => BAR([x, RAIL - .03, 0], [x, TOP + .01, s * .19], .005, WIRE)),
  BAR([x, TOP + .01, -.19], [x, TOP + .01, .19], .005, WIRE),
];

/** One garment hanging from the shoulder line at x. */
function garment([x, c, trim, len, kind]) {
  const body = kind === 'dress'
    ? [RBOX(.045, len * .45, .3, .015, x, TOP - len * .22, 0, c, CLOTH), RBOX(.05, len * .58, .44, .02, x, TOP - len * .7, 0, c, CLOTH)]
    : [RBOX(.05, len, .4, .02, x, TOP - len / 2, 0, c, CLOTH)];
  const sleeve = kind === 'coat' ? .55 : kind === 'shirt' ? .24 : 0;
  return [
    ...body,
    ...(sleeve ? both(s => RBOX(.045, sleeve, .09, .02, x, TOP - .03 - sleeve / 2, s * .235, c, { ...CLOTH, rot: [-s * 8, 0, 0] })) : []),
    RBOX(.056, .05, .14, .015, x, TOP - .02, 0, trim, CLOTH),                               // collar
    ...(kind === 'coat' ? [B(.054, len - .1, .012, x, TOP - len / 2 - .03, 0, trim, CLOTH)] : []),   // coat placket
    ...hanger(x),
  ];
}

export default {
  name: '행거', art: 'clothes-rack', mass: 7, value: 60000, str: 250, sound: SOUND.metal,
  parts: [
    ...both(s => [B(.05, .04, .45, s * .48, .02, 0, STEEL, CHROME), CY(.02, 1.56, s * .48, .82, 0, STEEL, CHROME)]),
    CY(.016, 1.0, 0, RAIL, 0, STEEL, { axis: 'x', ...CHROME }),
    ...deco(CLOTHES.flatMap(garment)),
  ],
};
