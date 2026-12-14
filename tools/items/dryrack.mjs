// 빨래 건조대 (접은 것): a long flat bundle of thin bars. Light and slippery.
import { B, BAR, hit, deco, rep, both, SOUND } from '../itemKit.mjs';
const STEEL = 0xdfe3e7, CAP = 0x3d8fe0, MAT = { metal: .6, rough: .3 };
export default {
  name: '빨래 건조대', art: 'drying-rack', mass: 4, value: 35000, str: 300, sound: SOUND.metal, fric: .3,
  parts: [
    hit(B(.56, .08, 1.3, 0, .04, 0)),
    ...deco([
      ...both(s => BAR([s * .26, .02, -.64], [s * .26, .02, .64], .012, STEEL, MAT)),
      ...both(s => BAR([s * .26, .06, -.64], [s * .26, .06, .64], .012, STEEL, MAT)),
      ...rep(9, i => BAR([-.25, .04, -.56 + i * .14], [.25, .04, -.56 + i * .14], .006, STEEL, MAT)),
      ...both(s => both(e => B(.04, .07, .03, s * .26, .04, e * .64, CAP))),
    ]),
  ],
};
