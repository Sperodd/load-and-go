// 마스코트 탈 머리: the big round head of a park mascot costume. Light and springy: it rolls and bounces about.
import { SP, BALL, CY, deco, both, SOUND } from '../itemKit.mjs';
const SKIN = 0xffd2e1, CHEEK = 0xf27aa8, WHITE = 0xffffff, DARK = 0x2b2f36;
export default {
  name: '마스코트 탈 머리', art: 'mascot-head', mass: 4, value: 400000, str: 200, sound: SOUND.soft, rest: .35,
  parts: [
    SP(.38, 0, .38, 0, SKIN, { rough: .7 }),
    ...deco([
      ...both(s => [
        BALL(.11, .2, .06, s * .22, .74, -.02, SKIN, { rough: .7, rot: [0, 0, s * -18] }),   // ears
        BALL(.06, .12, .02, s * .22, .74, .02, CHEEK, { rough: .7, rot: [0, 0, s * -18] }),
        BALL(.085, .1, .03, s * .13, .45, .335, WHITE, { rough: .3 }),                      // eyes
        BALL(.045, .06, .02, s * .13, .44, .36, DARK, { rough: .2 }),
        BALL(.018, .02, .01, s * .13 + .015, .47, .372, WHITE, { rough: .2 }),               // eye shine
        BALL(.06, .035, .015, s * .23, .32, .3, CHEEK, { rough: .7 }),                      // blush
      ]),
      BALL(.11, .05, .03, 0, .27, .35, 0xd9473f, { rough: .5 }),                             // open smile
      BALL(.03, .025, .02, 0, .35, .37, CHEEK, { rough: .5 }),                                // nose
      CY(.2, .01, 0, .006, 0, DARK),                                                         // neck opening underneath
    ]),
  ],
};
