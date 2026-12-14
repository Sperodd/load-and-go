// 골프백: a tall bag with heavy club heads at the top. Tips over standing up and rolls lying down.
import { CY, B, BALL, BAR, hit, deco, around, SOUND } from '../itemKit.mjs';
const BAG = 0x1f3a5f, TRIM = 0xe5e7ea, HEAD = 0xb9c0c8;
export default {
  name: '골프백', art: 'golf-bag', mass: 12, value: 1200000, str: 600, sound: SOUND.soft,
  parts: [
    CY(.14, .8, 0, .4, 0, BAG, { rough: .8 }),
    hit(CY(.13, .2, 0, .9, 0, 0, { w: 3 })),                                      // club heads: heavy, drawn below
    ...deco([
      CY(.145, .04, 0, .02, 0, 0x111317), CY(.148, .05, 0, .78, 0, TRIM),         // base, collar
      B(.12, .3, .04, 0, .4, .15, 0x2d5a8f, { rough: .8 }),                       // pocket
      BAR([-.13, .72, .05], [-.13, .2, .05], .015, 0x111317),                     // strap
      ...around(6, .085, (x, z, a, i) => { const top = .96 + (i % 3) * .03;
        return [BAR([x * .8, .78, z * .8], [x, top, z], .008, 0x6b7482, { metal: .8, rough: .3 }), BALL(.045, .03, .025, x, top + .02, z, HEAD, { metal: .8, rough: .25, rot: [0, a, 0] })]; }),
      ...around(3, .035, (x, z) => CY(.03, .07, x, 1.02, z, 0x111317, { rough: .9 })),   // head covers of the woods
    ]),
  ],
};
