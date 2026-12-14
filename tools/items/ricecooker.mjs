// 전기밥솥: a small round cooker. Light and pricey; a hard knock breaks it.
import { CY, BALL, B, BAR, deco, both, SOUND } from '../itemKit.mjs';
const BODY = 0xf1efe9, TRIM = 0x9b2c2c, DARK = 0x2b2f36;
export default {
  name: '전기밥솥', art: 'rice-cooker', mass: 6, value: 300000, str: 220, sound: SOUND.screen,
  parts: [
    CY(.17, .26, 0, .13, 0, BODY, { rough: .4 }),
    ...deco([
      BALL(.165, .06, .165, 0, .26, 0, TRIM, { rough: .35 }),                     // domed lid
      B(.1, .035, .05, 0, .3, .1, DARK),                                         // lid latch
      B(.11, .06, .01, 0, .16, .168, DARK), B(.04, .015, .005, 0, .16, .174, 0x5ee08a, { em: 0x5ee08a }),   // display
      ...both(s => BAR([s * .17, .2, -.04], [s * .17, .2, .04], .012, DARK)),    // side handles
      CY(.16, .015, 0, .0075, 0, DARK),                                          // foot ring
    ]),
  ],
};
