// 기타 케이스: a hard guitar case lying flat. Light and expensive; its rounded body rocks under other cargo.
import { CY, B, BALL, RBOX, deco, both, SOUND } from '../itemKit.mjs';
const CASE = 0x23262d, LID = 0x2b2f37, TRIM = 0x8d99a6, BRASS = 0xc9a85a, MAT = { rough: .6 };
const H = .12;                                                                  // case thickness
export default {
  name: '기타 케이스', art: 'guitar-case', mass: 5, value: 500000, str: 220, sound: SOUND.woodLight,
  parts: [
    CY(.21, H, 0, H / 2, -.3, CASE, MAT),                                       // lower bout
    CY(.17, H, 0, H / 2, .02, CASE, MAT),                                       // upper bout
    B(.1, .085, .36, 0, .0425, .33, CASE, MAT),                                 // neck
    B(.15, .09, .18, 0, .045, .59, CASE, MAT),                                  // headstock end
    ...deco([
      // moulded lid: low domes over the bouts and rounded tops on the neck and head
      BALL(.2, .025, .2, 0, H, -.3, LID, { rough: .45 }), BALL(.16, .022, .16, 0, H, .02, LID, { rough: .45 }),
      RBOX(.09, .02, .36, .008, 0, .088, .33, LID, { rough: .45 }), RBOX(.14, .02, .17, .008, 0, .093, .59, LID, { rough: .45 }),
      // seam between lid and base, all the way round
      CY(.213, .01, 0, .05, -.3, TRIM, { metal: .6, rough: .3 }), CY(.173, .01, 0, .05, .02, TRIM, { metal: .6, rough: .3 }),
      B(.104, .01, .36, 0, .05, .33, TRIM, { metal: .6, rough: .3 }), B(.154, .01, .18, 0, .05, .59, TRIM, { metal: .6, rough: .3 }),
      // brass latches on both long sides, carry handle and badge
      ...both(s => [B(.02, .035, .045, s * .175, .06, -.42, BRASS, { metal: .8, rough: .3 }), B(.02, .035, .045, s * .165, .06, .06, BRASS, { metal: .8, rough: .3 })]),
      B(.02, .035, .045, .077, .06, .56, BRASS, { metal: .8, rough: .3 }),
      RBOX(.035, .025, .13, .01, .222, .06, -.24, 0x111317),
      CY(.035, .006, 0, .148, -.36, BRASS, { metal: .8, rough: .3 }),
    ]),
  ],
};
