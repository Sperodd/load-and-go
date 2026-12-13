// 컴퓨터 본체: small, light and very expensive; a knock does real damage.
import { B, deco, rep, SOUND } from '../itemKit.mjs';
export default {
  name: '컴퓨터 본체', art: 'pc-tower', mass: 11, value: 1500000, str: 250, sound: SOUND.screen,
  parts: [
    B(.2, .45, .45, 0, .225, 0, 0x2b2f36, { rough: .4 }),
    ...deco([
      B(.17, .42, .01, 0, .225, .226, 0x1d2026),
      ...rep(3, i => B(.12, .015, .005, 0, .3 + i * .03, .232, 0x6b7482)),
      B(.03, .03, .01, 0, .4, .232, 0x5ee08a, { em: 0x5ee08a }),
      B(.006, .3, .34, .101, .25, 0, 0x7fb6ff, { em: 0x3a6fd0, glass: 1 }),     // side window with blue light
    ]),
  ],
};
