// 공기청정기: a narrow upright box, light for its height. Tips over if nothing holds it.
import { B, CY, deco, rep, SOUND } from '../itemKit.mjs';
const BODY = 0xf3f4f2, GREY = 0xb9c0c8;
export default {
  name: '공기청정기', art: 'air-purifier', mass: 9, value: 400000, str: 300, sound: SOUND.screen,
  parts: [
    B(.34, .72, .28, 0, .36, 0, BODY, { rough: .4 }),
    ...deco([
      CY(.12, .012, 0, .726, 0, GREY),                                           // top fan grille
      ...rep(5, i => B(.22, .006, .006, 0, .735, -.08 + i * .04, 0x8d99a6)),
      ...rep(9, i => B(.26, .012, .004, 0, .1 + i * .03, .141, GREY)),         // front intake slits
      B(.08, .03, .004, 0, .6, .141, 0x2b2f36), B(.02, .02, .006, 0, .6, .143, 0x4fa3e3, { em: 0x4fa3e3 }),
    ]),
  ],
};
