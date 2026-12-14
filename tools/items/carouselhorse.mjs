// 회전목마 말: a carousel horse on its brass pole. Small foot, heavy body up high: tips over at the first jolt.
// Colliders are plain invisible boxes (the physics cannot turn parts); the horse itself is drawn with smooth
// lofted skins: a body, and a neck that curves up into the head, both swept along a spine.
import { B, CY, SP, BAR, BALL, TUBE, RING, LATHE, hit, deco, both, rep, SOUND } from '../itemKit.mjs';
const WHITE = 0xf8f3ea, CREAM = 0xeadfcd, GOLD = 0xe3b341, RED = 0xd9473f, BLUE = 0x4f7cc9, PINK = 0xf27aa8, DARK = 0x2b2f36;
const BRASS = { metal: .85, rough: .25 }, PAINT = { rough: .3 };
const Y = 1.0;                                                                   // body centre height

/** Catmull-Rom through key sections [y, z, rx, ry], n steps between keys. */
function smooth(keys, n = 4) {
  const out = [], at = i => keys[Math.max(0, Math.min(keys.length - 1, i))];
  for (let i = 0; i < keys.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    out.push(p1.map((_, j) => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t * t * t)));
  }
  out.push(keys[keys.length - 1]);
  return out;
}
/** Skin swept along a spine in the y-z plane: each section is an ellipse (rx across, ry in the plane) square to the spine. */
function sweep(keys, c, o = {}, seg = 16) {
  const s = smooth(keys), rows = s.map((q, i) => {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)];
    let ty = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(ty, tz) || 1; ty /= l; tz /= l;
    const ny = tz, nz = -ty;                                                     // in-plane normal (x × tangent)
    return rep(seg + 1, j => { const u = j % seg / seg * 2 * Math.PI; return [[+(Math.cos(u) * q[2]).toFixed(4), +(q[0] + ny * Math.sin(u) * q[3]).toFixed(4), +(q[1] + nz * Math.sin(u) * q[3]).toFixed(4)]]; });
  });
  return { t: 'loft', p: [0, 0, 0], c, d: 1, side2: 1, rows, ...o };
}

const body = sweep([
  [Y + .03, -.47, 0, 0], [Y + .04, -.45, .07, .09], [Y + .03, -.38, .135, .16], [Y + .02, -.26, .155, .18], [Y, -.1, .14, .16],
  [Y, .06, .14, .165], [Y + .03, .2, .15, .175], [Y + .06, .3, .12, .14], [Y + .08, .35, .06, .07], [Y + .09, .365, 0, 0],
], WHITE, PAINT);
const neck = sweep([
  [Y - .02, .16, 0, 0], [Y + .0, .18, .09, .12], [Y + .2, .29, .085, .115], [Y + .38, .36, .074, .1], [Y + .5, .41, .072, .092],
  [Y + .5, .5, .066, .085], [Y + .45, .6, .056, .068], [Y + .41, .67, .05, .055], [Y + .39, .695, 0, 0],
], WHITE, PAINT);

// legs: [hip/shoulder, knee, hoof]
const LEGS = [
  [[.075, Y - .05, .2], [.075, Y - .27, .36], [.075, Y - .33, .24]],            // front legs prance up
  [[-.075, Y - .05, .2], [-.075, Y - .3, .3], [-.075, Y - .45, .27]],
  [[.085, Y - .05, -.3], [.085, Y - .36, -.38], [.085, Y - .58, -.33]],           // hind legs reach back and down
  [[-.085, Y - .05, -.3], [-.085, Y - .33, -.42], [-.085, Y - .55, -.4]],
];
const leg = ([a, k, h]) => [BAR(a, k, .05, WHITE, { r2: .035, ...PAINT }), BALL(.04, .04, .04, ...k, WHITE, PAINT), BAR(k, h, .035, WHITE, { r2: .028, ...PAINT }),
  BALL(.034, .03, .04, h[0], h[1] - .015, h[2], GOLD, BRASS)];

export default {
  name: '회전목마 말', art: 'carousel-horse', mass: 45, value: 3000000, str: 300, sound: SOUND.woodLight,
  parts: [
    CY(.2, .06, 0, .03, 0, GOLD, BRASS),                                       // base disc
    CY(.025, 1.75, 0, .9, 0, GOLD, BRASS),                                     // pole
    hit(B(.24, .3, .66, 0, Y, -.02, WHITE, { w: 1.5 })),                       // body (heavy)
    hit(B(.15, .3, .16, 0, Y + .25, .3, WHITE)),                               // neck
    hit(B(.13, .15, .26, 0, Y + .43, .48, WHITE)),                             // head
    ...deco([
      // stepped base and the pole's collars, twisted stripe and finial
      LATHE([[0, .06], [.17, .06], [.17, .085], [.11, .1], [.06, .13], [0, .13]], GOLD, BRASS),
      ...[.14, Y - .22, Y + .26, 1.62].map(y => CY(.04, .03, 0, y, 0, GOLD, BRASS)),
      TUBE(rep(40, i => [[Math.sin(i * .9) * .027, .16 + i * .0365, Math.cos(i * .9) * .027]]), .007, RED, { rough: .4 }),
      SP(.04, 0, 1.79, 0, GOLD, BRASS), BAR([0, 1.82, 0], [0, 1.9, 0], .025, GOLD, { r2: .002, ...BRASS }),
      // the horse
      body, neck,
      ...LEGS.flatMap(leg),
      ...both(s => [BALL(.02, .055, .025, s * .04, Y + .59, .4, WHITE, { rot: [-15, 0, s * -12], ...PAINT }), BALL(.01, .03, .012, s * .04, Y + .59, .41, PINK, { rot: [-15, 0, s * -12] })]),   // ears
      ...both(s => [BALL(.018, .024, .02, s * .058, Y + .52, .53, DARK, { rough: .15 }), BALL(.006, .006, .006, s * .066, Y + .528, .54, 0xffffff)]),   // eyes
      ...both(s => BALL(.008, .012, .008, s * .022, Y + .42, .685, DARK)),           // nostrils
      // gold mane along the crest, forelock and a flowing tail
      ...rep(7, i => { const t = i / 6; return BALL(.03, .055, .05, 0, Y + .14 + t * .38, .2 + t * .2 - .045, i % 2 ? GOLD : 0xf2c75c, { rot: [-35 - t * 20, 0, (i % 2 ? 1 : -1) * 10], ...BRASS, metal: .5 }); }),
      BALL(.035, .03, .05, 0, Y + .58, .48, GOLD, { rot: [20, 0, 0], ...BRASS, metal: .5 }),
      TUBE([[0, Y + .06, -.44], [0, Y + .02, -.53], [0, Y - .12, -.58], [0, Y - .3, -.55], [0, Y - .4, -.5]], .03, GOLD, { ...BRASS, metal: .5 }),
      // bridle and reins
      RING(.058, .008, 0, Y + .435, .6, RED, { axis: 'z', rot: [-40, 0, 0] }),
      ...both(s => TUBE([[s * .055, Y + .45, .58], [s * .07, Y + .3, .45], [s * .1, Y + .2, .28]], .006, RED)),
      BALL(.022, .022, .01, 0, Y + .5, .61, GOLD, BRASS),
      // saddle, fringed blanket with jewels, breast collar
      BALL(.155, .05, .17, 0, Y + .165, -.05, RED, { rough: .45 }), BALL(.03, .04, .03, 0, Y + .2, .08, RED, { rough: .45 }),
      TUBE(rep(13, i => { const a = (i / 12 - .5) * 2.6; return [[Math.sin(a) * .155, Y + .02 + Math.cos(a) * .17, -.05]]; }), .012, GOLD, BRASS),
      ...both(s => [
        { t: 'prof', p: [s * .148, Y - .02, -.05], c: BLUE, d: 1, w: .012, rot: [0, 0, s * 8], pts: [[-.2, .13], [.17, .13], [.15, -.12], [.08, -.16], [0, -.12], [-.08, -.16], [-.18, -.12]], rough: .5 },
        BALL(.02, .02, .008, s * .158, Y - .03, -.05, PINK, { rot: [0, 0, s * 8] }), BALL(.014, .014, .006, s * .158, Y + .04, .06, 0x7fd1ae), BALL(.014, .014, .006, s * .158, Y + .04, -.16, 0x7fd1ae),
        BAR([s * .15, Y + .1, -.02], [s * .16, Y - .2, -.02], .005, GOLD, BRASS), RING(.025, .005, s * .16, Y - .23, -.02, GOLD, { axis: 'x', ...BRASS }),
      ]),
      TUBE(rep(9, i => { const a = (i / 8 - .5) * 2.4; return [[Math.sin(a) * .15, Y + .04 - Math.cos(a) * .02 + Math.abs(Math.sin(a)) * .06, .24 + Math.cos(a) * .07]]; }), .014, RED),
      ...rep(3, i => BALL(.016, .016, .008, (i - 1) * .07, Y - .01 + (i === 1 ? -.02 : .01), .31, [0xffcf4d, 0x7fd1ae, 0xffcf4d][i], BRASS)),
    ]),
  ],
};
