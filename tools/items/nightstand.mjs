// 협탁: small bedside table with a drawer and an open shelf.
import { B, BALL, deco, SOUND } from '../itemKit.mjs';
export default {
  name: '협탁', art: 'nightstand', mass: 12, value: 90000, str: 700, sound: SOUND.woodLight,
  parts: [
    B(.45, .52, .4, 0, .26, 0, 0xa86f43),
    ...deco([
      B(.48, .03, .43, 0, .535, 0, 0x8a5733),
      B(.39, .17, .02, 0, .38, .202, 0xbd8253), BALL(.025, .025, .02, 0, .38, .22, 0x5a3a22),
      B(.39, .2, .02, 0, .14, .202, 0x4a3020),          // open shelf (dark inside)
    ]),
  ],
};
