// 책 상자: an open card box packed with books, flaps folded out. Small but heavy: it crushes what is under it.
import { B, hit, deco, rep, both, SOUND } from '../itemKit.mjs';
const W = .35, D = .35, H = .26, T = .012;                  // box outside size · wall thickness
const CARD = { tex: 'card' }, INSIDE = 0xb07a45;
const COLOURS = [0xc0392b, 0x2e6fb5, 0x3e8e4e, 0xe0a52c, 0x6b3f8f, 0x1f2f4a, 0xd35400, 0x7f8c8d, 0x8e2d2d];
// books stand in one row along x, spines up: thickness, height, depth, colour
const BOOKS = [[.04, .27, .27], [.032, .25, .25], [.045, .29, .3], [.03, .23, .24], [.038, .26, .28], [.035, .28, .26], [.042, .24, .3], [.03, .27, .25]];

function books() {
  let x = -W / 2 + T + .004;
  return BOOKS.map(([t, h, d], i) => {
    const c = COLOURS[i % COLOURS.length], cx = x + t / 2; x += t + .001;
    return [
      B(t, h, d, cx, T + h / 2, 0, c, { rough: .7 }),
      B(t + .002, .012, d * .96, cx, T + h - .03, 0, 0xf1e3b8, { rough: .6 }),    // spine band
    ];
  });
}

export default {
  name: '책 상자', art: 'book-box', mass: 22, value: 50000, str: 900, sound: SOUND.boxHeavy,
  parts: [
    hit(B(W, .3, D, 0, .15, 0)),
    ...deco([
      B(W, T, D, 0, T / 2, 0, INSIDE),                                                  // floor
      ...both(s => B(W, H, T, 0, H / 2, s * (D / 2 - T / 2), 0xffffff, CARD)),          // front, back
      ...both(s => B(T, H, D - 2 * T, s * (W / 2 - T / 2), H / 2, 0, 0xffffff, CARD)),  // sides
      ...both(s => B(W - .01, .006, .11, 0, H + .04, s * (D / 2 + .028), 0xffffff, { ...CARD, rot: [-s * 55, 0, 0] })),   // flaps folded out
      ...books(),
    ]),
  ],
};
