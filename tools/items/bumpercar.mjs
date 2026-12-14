// 범퍼카: heavy but ringed with a rubber bumper, so it bounces off everything. Rugged; it hurts what it hits.
// A rounded fibreglass tub in a fat rubber ring, a bulging nose, armrest flanks, a tall scooped back that
// carries the pick-up pole, and a proper steering wheel: column out of the dash, wheel tilted towards
// the seat, rubber rim with grips, three spokes and a horn button.
import { B, CY, BAR, RBOX, BALL, RING, TUBE, hit, deco, both, rep, SOUND } from '../itemKit.mjs';
const RUBBER = 0x2b2f36, BODY = 0xe5533d, DEEP = 0xb73a2c, TRIM = 0xffcf4d, SEAT = 0x3d4452, DASH = 0x30343c;
const CHROME = { metal: .9, rough: .18 }, GLOSS = { rough: .18, metal: .15 }, GRIP = { rough: .9 };

/** Rounded-rectangle loop (half sizes hx, hz, corner radius r) at height y, as points for a closed tube. */
const loop = (hx, hz, r, y, n = 6) => {
  const pts = [], C = [[hx - r, hz - r, 0], [-(hx - r), hz - r, 90], [-(hx - r), -(hz - r), 180], [hx - r, -(hz - r), 270]];
  for (const [cx, cz, a0] of C) for (let i = 0; i < n; i++) { const a = (a0 + i * 90 / (n - 1)) * Math.PI / 180; pts.push([+(cx + Math.cos(a) * r).toFixed(4), y, +(cz + Math.sin(a) * r).toFixed(4)]); }
  return pts;
};

// ---- steering: the wheel's plane is square to the column, which leans back towards the seat
const TILT = -42;                                            // degrees about x (0 = wheel lying flat)
const t = TILT * Math.PI / 180, U = [1, 0, 0], V = [0, -Math.sin(t), Math.cos(t)], N = [0, Math.cos(t), Math.sin(t)];
const HUB = [0, .84, .12], WR = .13;                         // wheel centre and rim radius
const onWheel = (a, r = WR, lift = 0) => [0, 1, 2].map(k => +(HUB[k] + r * (Math.cos(a) * U[k] + Math.sin(a) * V[k]) + lift * N[k]).toFixed(4));
const arc = (a0, a1, r = WR, n = 7) => rep(n, i => [onWheel(a0 + (a1 - a0) * i / (n - 1), r)]);
const D2R = Math.PI / 180;
const COL0 = [0, .62, .33];                                  // where the column leaves the dash
const steering = [
  BAR(COL0, onWheel(0, 0, -.03), .028, 0x6b7482, { r2: .022, ...CHROME }),               // column
  { t: 'cyl', p: onWheel(0, 0, -.05), r: .045, h: .06, c: DASH, d: 1, rot: [TILT, 0, 0] },   // boss behind the wheel
  RING(WR, .019, ...HUB, RUBBER, { ...GRIP, rot: [TILT, 0, 0], seg: 48 }),                 // rim
  // padded grips at 3 and 9 o'clock, closed with rounded ends
  ...[[-50, 50], [130, 230]].flatMap(([a0, a1]) => [TUBE(arc(a0 * D2R, a1 * D2R), .025, BODY, GRIP),
    ...[a0, a1].flatMap(a => [BALL(.025, .025, .025, ...onWheel(a * D2R), BODY, GRIP)])]),
  ...[90, 210, 330].map(a => BAR(onWheel(0, 0, .004), onWheel(a * D2R, WR - .012), .013, 0xc3c8cf, { metal: .6, rough: .25, r2: .009 })),   // three spokes
  { t: 'cyl', p: onWheel(0, 0, .012), r: .042, h: .025, c: TRIM, d: 1, rot: [TILT, 0, 0], ...GLOSS },     // horn button
  BALL(.018, .018, .006, ...onWheel(0, 0, .026), 0xffffff),
];

export default {
  name: '범퍼카', art: 'bumper-car', mass: 140, value: 1800000, str: 3000, sound: SOUND.metalHeavy, rest: .4,
  parts: [
    hit(B(1.1, .26, 1.5, 0, .13, 0, RUBBER, { w: 1.6 })),                   // rubber bumper ring and floor pan
    hit(B(.92, .28, 1.28, 0, .4, 0, BODY)),                                  // body shell
    hit(B(.7, .42, .14, 0, .75, -.42, SEAT)),                                // seat back
    CY(.02, .95, 0, 1.0, -.6, 0x9aa3ad, CHROME),                             // pick-up pole
    ...deco([
      // chassis plate and the fat rubber bumper all the way round, with a moulded ridge
      RBOX(.98, .1, 1.38, .05, 0, .07, 0, 0x4a4f57, { rough: .6, metal: .3 }),
      TUBE(loop(.47, .67, .2, .17), .11, RUBBER, { closed: 1, rough: .95 }),
      TUBE(loop(.47, .67, .2, .27), .018, 0x55595f, { closed: 1, rough: .8 }),
      // the tub, bulging nose and armrest flanks with chrome strips
      RBOX(.9, .3, 1.24, .12, 0, .38, 0, BODY, GLOSS),
      BALL(.42, .17, .26, 0, .5, .4, BODY, GLOSS),
      BALL(.2, .06, .14, 0, .63, .43, TRIM, GLOSS),                                      // nose stripe
      ...both(s => [RBOX(.15, .2, .86, .07, s * .375, .57, -.1, BODY, GLOSS), BAR([s * .375, .675, .3], [s * .375, .675, -.52], .012, 0xd9dde2, CHROME)]),
      // dashboard facing the seat with two gauges and a pedal on the floor
      RBOX(.6, .14, .16, .05, 0, .6, .3, DASH, { rough: .5, rot: [-20, 0, 0] }),
      ...both(s => [BALL(.035, .035, .008, s * .17, .63, .225, 0xf5f2ea, { rot: [-20, 0, 0] }), RING(.037, .006, s * .17, .63, .223, 0xd9dde2, { axis: 'z', rot: [-20, 0, 0], ...CHROME }),
        BAR([s * .17, .63, .218], [s * .17 + .02, .645, .214], .003, 0xe5533d)]),
      RBOX(.12, .03, .16, .015, .1, .55, .22, 0x6b7482, { rot: [25, 0, 0], ...CHROME }),
      // padded seat with headrest
      RBOX(.6, .1, .42, .05, 0, .56, -.15, SEAT, { rough: .8 }),
      RBOX(.6, .4, .12, .05, 0, .8, -.36, SEAT, { rough: .8, rot: [-8, 0, 0] }),
      ...rep(3, i => B(.006, .32, .125, -.15 + i * .15, .79, -.355, 0x30353f, { rot: [-8, 0, 0] })),
      RBOX(.3, .12, .1, .04, 0, 1.07, -.39, SEAT, { rough: .8 }),
      // tall scooped back carrying the pole, fin and tail lights
      BALL(.46, .36, .2, 0, .66, -.52, DEEP, GLOSS),
      RBOX(.05, .2, .26, .025, 0, .98, -.56, TRIM, GLOSS),
      ...both(s => [BALL(.06, .04, .02, s * .27, .62, -.715, 0xff5040, { em: 0x991a10 }), BALL(.03, .03, .03, s * .42, .74, -.48, TRIM, GLOSS)]),
      // steering wheel
      ...steering,
      // headlights with chrome rims, side stripes, number roundel
      ...both(s => [BALL(.05, .05, .025, s * .26, .5, .655, 0xfff3b0, { em: 0xffe27a }), RING(.052, .009, s * .26, .5, .652, 0x9aa3ad, { axis: 'z', ...CHROME })]),
      ...both(s => [B(.006, .07, 1.0, s * .452, .4, 0, TRIM), B(.006, .03, 1.0, s * .452, .46, 0, 0xffffff)]),
      BALL(.09, .09, .01, 0, .45, .655, 0xffffff), RING(.09, .008, 0, .45, .656, TRIM, { axis: 'z' }),
      B(.024, .09, .012, .006, .45, .662, BODY), B(.03, .018, .012, -.012, .485, .662, BODY, { rot: [0, 0, -35] }), B(.06, .016, .012, .006, .406, .662, BODY),   // a proper "1"
      // the pole: spring at the base, a sprung arm with the contact shoe, and a pennant
      TUBE(rep(26, i => [[.035 * Math.sin(i * .8), .72 + i * .006, -.6 + .035 * Math.cos(i * .8)]]), .007, 0x9aa3ad, CHROME),
      BAR([0, 1.46, -.6], [0, 1.5, -.46], .014, 0x9aa3ad, CHROME), B(.1, .025, .06, 0, 1.51, -.44, 0xb87333, { metal: .8, rough: .3 }),
      { t: 'prof', p: [0, 1.33, -.6], c: TRIM, d: 1, w: .01, rot: [0, 90, 0], pts: [[0, 0], [.22, .06], [0, .12]], rough: .5 },
    ]),
  ],
};
