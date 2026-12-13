// 접이식 사다리: long, light aluminium, lying flat. Slides easily (low friction).
// One flat collider for the whole ladder: two thin rails alone made a shaky contact.
// Rungs end inside the rails and the end caps are clearly bigger than the rails, so no faces lie on top of each other.
import { B, hit, deco, rep, both, SOUND } from '../itemKit.mjs';
const ALU = 0xc9d0d7, CAP = 0x2b2f36, MAT = { metal: .6, rough: .35 };
export default {
  name: '접이식 사다리', art: 'ladder', mass: 7, value: 90000, str: 700, sound: SOUND.metal, fric: .3,
  parts: [
    hit(B(.45, .12, 1.8, 0, .06, 0)),
    ...deco([
      ...both(s => B(.05, .11, 1.76, s * .2, .06, 0, ALU, MAT)),
      ...rep(6, i => B(.37, .028, .04, 0, .06, -.75 + i * .3, ALU, MAT)),
      ...both(s => both(e => B(.064, .12, .04, s * .2, .06, e * .88, CAP))),
    ]),
  ],
};
