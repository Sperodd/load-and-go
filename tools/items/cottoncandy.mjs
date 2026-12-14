// 솜사탕 기계: a striped cart with a wide spinning bowl on top. Nothing can be stacked on the round bowl.
import { B, CY, BALL, BAR, LATHE, hit, deco, both, rep, SOUND } from '../itemKit.mjs';
const PINK = 0xf27aa8, WHITE = 0xfff7fb, STEEL = { metal: .85, rough: .2 }, CANDY = [0xffb3d1, 0xb8e4ff, 0xffd9a8];
export default {
  name: '솜사탕 기계', art: 'cotton-candy', mass: 30, value: 700000, str: 250, sound: SOUND.metal,
  parts: [
    B(.7, .74, .5, 0, .37, 0, WHITE, { rough: .5 }),                            // cart
    hit(CY(.3, .2, 0, .84, 0, 0xd9dde2, STEEL)),                                     // spinning bowl
    ...deco([
      ...rep(4, i => B(.1, .7, .005, -.24 + i * .16, .39, .2525, PINK)),        // candy stripes
      B(.72, .04, .52, 0, .76, 0, PINK),                                         // counter top
      LATHE([[0, .74], [.24, .74], [.3, .78], [.31, .94], [.29, .95], [.27, .8], [0, .8]], 0xd9dde2, STEEL),   // bowl rim
      BALL(.24, .12, .24, 0, .86, 0, 0xffc2dc, { rough: 1 }),                    // candy floss spinning inside
      BALL(.3, .2, .3, 0, .96, 0, 0xdff3fb, { glass: 1, rough: .05 }),           // clear bubble guard
      ...both(s => [CY(.07, .05, s * .27, .06, .2, 0x2b2f36, { axis: 'x' }), CY(.07, .05, s * .27, .06, -.2, 0x2b2f36, { axis: 'x' })]),   // wheels
      BAR([.35, .5, -.25], [.48, .5, -.25], .015, 0x9aa3ad, STEEL), BAR([.35, .5, .25], [.48, .5, .25], .015, 0x9aa3ad, STEEL), BAR([.48, .5, -.25], [.48, .5, .25], .015, 0x9aa3ad, STEEL),   // push handle
      // finished candy on sticks in a holder
      B(.12, .06, .12, -.28, .79, .16, PINK),
      ...rep(3, i => [BAR([-.31 + i * .03, .8, .16], [-.31 + i * .03, .95, .16], .004, 0xf5f2ea), BALL(.06, .07, .06, -.31 + i * .03, 1.0, .16, CANDY[i], { rough: 1 })]),
    ]),
  ],
};
