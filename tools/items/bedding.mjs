// 이불 보따리: a big soft bundle tied with a strap. Light, grippy and hard to break.
import { B, RBOX, BALL, hit, deco, SOUND } from '../itemKit.mjs';
const CLOTH = 0x9fc5e8, TIE = 0x5a7fb0;
export default {
  name: '이불 보따리', art: 'bedding', mass: 7, value: 150000, str: 600, sound: SOUND.soft, fric: .9,
  parts: [
    hit(B(.75, .4, .55, 0, .2, 0)),
    ...deco([
      RBOX(.76, .4, .56, .15, 0, .2, 0, CLOTH, { rough: .95 }),
      B(.06, .41, .57, 0, .2, 0, TIE, { rough: .9 }), B(.77, .41, .06, 0, .2, 0, TIE, { rough: .9 }),
      BALL(.09, .05, .07, 0, .41, 0, TIE, { rough: .9 }),
    ]),
  ],
};
