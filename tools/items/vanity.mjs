// 화장대: a low dressing table with a mirror standing on its back edge. The mirror makes it top-heavy and breaks easily.
import { B, BALL, deco, both, rep, SOUND } from '../itemKit.mjs';
const WOOD = 0xf0e6d8, EDGE = 0xd8c8b0, KNOB = 0xb08d57;
export default {
  name: '화장대', art: 'vanity', mass: 26, value: 320000, str: 260, sound: SOUND.glass,
  parts: [
    B(.8, .04, .4, 0, .73, 0, WOOD),                                             // top
    ...both(s => B(.24, .71, .38, s * .27, .355, 0, WOOD)),                      // drawer columns
    B(.56, .62, .04, 0, 1.06, -.17, WOOD),                                       // mirror frame
    ...deco([
      B(.48, .54, .01, 0, 1.06, -.145, 0xdff3fb, { metal: .3, rough: .08 }),     // mirror glass
      ...both(s => rep(3, i => [B(.21, .19, .01, s * .27, .12 + i * .22, .191, EDGE), BALL(.015, .015, .012, s * .27, .12 + i * .22, .2, KNOB, { metal: .7 })])),
    ]),
  ],
};
