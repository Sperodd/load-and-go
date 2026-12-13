// 서랍장: three drawers in a wooden body. Heavy for its size and stacks well.
import { B, BALL, deco, rep, both, SOUND } from '../itemKit.mjs';
const WOOD = 0xa86f43, TOP = 0x8a5733, FRONT = 0xbd8253, KNOB = 0x5a3a22;
export default {
  name: '서랍장', art: 'dresser', mass: 40, value: 260000, str: 1000, sound: SOUND.wood,
  parts: [
    B(.8, .9, .45, 0, .45, 0, WOOD),
    ...deco([
      B(.84, .03, .48, 0, .915, 0, TOP),
      ...rep(3, i => [B(.72, .24, .02, 0, .16 + i * .28, .232, FRONT), ...both(s => BALL(.025, .025, .02, s * .18, .16 + i * .28, .25, KNOB))]),
    ]),
  ],
};
