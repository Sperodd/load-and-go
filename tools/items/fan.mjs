// 스탠드 선풍기: tall and light with the weight up top. Tips over at the first push.
import { CY, BALL, RING, BAR, hit, deco, rep, around, SOUND } from '../itemKit.mjs';
const W = 0xf2f2f2, BLADE = 0x7fb6e8;
const HEAD = 1.08;
export default {
  name: '스탠드 선풍기', art: 'fan', mass: 4, value: 50000, str: 150, sound: SOUND.metal,
  parts: [
    CY(.18, .05, 0, .025, 0, W),
    CY(.022, .95, 0, .525, 0, 0xdcdcdc, { metal: .4, rough: .4 }),
    CY(.08, .14, 0, HEAD, -.06, W, { axis: 'z', w: 2 }),
    hit(CY(.2, .1, 0, HEAD, .06, 0, { axis: 'z' })),      // the guard: drawn below as rings and wires
    ...deco([
      ...rep(3, i => { const a = i * 120; return BALL(.085, .035, .008, Math.sin(a * Math.PI / 180) * .09, HEAD + Math.cos(a * Math.PI / 180) * .09, .07, BLADE, { rot: [0, 0, -a] }); }),
      CY(.035, .03, 0, HEAD, .085, W, { axis: 'z' }),                                     // hub
      ...[.02, .11].map(z => RING(.2, .008, 0, HEAD, z, 0xdcdcdc, { axis: 'z' })), RING(.1, .005, 0, HEAD, .11, 0xdcdcdc, { axis: 'z' }),
      ...around(8, .2, (x, y) => BAR([x, HEAD + y, .02], [x, HEAD + y, .11], .005, 0xdcdcdc)),   // guard wires front to back
    ]),
  ],
};
