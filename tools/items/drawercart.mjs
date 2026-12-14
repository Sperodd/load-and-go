// 플라스틱 서랍장: a light 4-drawer plastic unit on a smooth base. Slides and bounces about.
import { B, deco, rep, SOUND } from '../itemKit.mjs';
const FRAME = 0xf5f5f2, DRAWER = 0xdfe9ee, PULL = 0x9fb3bf;
export default {
  name: '플라스틱 서랍장', art: 'drawer-cart', mass: 7, value: 45000, str: 280, sound: SOUND.box, fric: .35, rest: .2,
  parts: [
    B(.4, .82, .45, 0, .41, 0, FRAME, { rough: .5 }),
    ...deco(rep(4, i => [
      B(.36, .17, .01, 0, .11 + i * .195, .226, DRAWER, { rough: .3, glass: 1 }),
      B(.12, .02, .015, 0, .17 + i * .195, .232, PULL),
    ])),
  ],
};
