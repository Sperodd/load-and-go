// 좌식 밥상: a light low table. Small cargo fits underneath, but its thin legs give under weight.
import { B, RBOX, deco, both, SOUND } from '../itemKit.mjs';
const TOP = 0xa66a3f, LEG = 0x7a4a2a;
export default {
  name: '좌식 밥상', art: 'low-table', mass: 6, value: 60000, str: 400, sound: SOUND.woodLight,
  parts: [
    B(.9, .04, .6, 0, .3, 0, TOP),
    ...both(s => both(e => B(.045, .28, .045, s * .4, .14, e * .25, LEG))),
    ...deco([RBOX(.9, .015, .6, .006, 0, .3275, 0, 0xb87a4b), ...both(s => B(.8, .04, .02, 0, .26, s * .27, LEG))]),
  ],
};
