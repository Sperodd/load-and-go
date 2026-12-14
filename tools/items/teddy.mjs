// 대형 곰인형: a huge prize teddy bear. Takes a lot of room but weighs nothing, never breaks and does not slide.
// Drawn like a real plush: furry spun body and head (fine `lump` ripple), limbs swept along bent spines,
// cupped ears, a snout with a stitched mouth, button eyes, seams, padded soles with toe beans, a satin bow.
// The colliders are invisible.
import { CY, SP, B, BALL, TUBE, LATHE, hit, deco, both, shift, rep, SOUND } from '../itemKit.mjs';
const FUR = 0xc98a4b, FUR2 = 0xb97a3e, LIGHT = 0xf0cf9e, PAD = 0xe9b98b, DARK = 0x2e2424, BOW = 0xf27aa8, BOW2 = 0xd95b8c, STITCH = 0x7d5128;
const FUZZ = { rough: 1 };
const FURRY = [{ amp: .012, k: [28, 20] }, { amp: .008, k: [45, 31], phase: 1.3 }, { amp: .005, k: [71, 53], phase: .4 }];
const f4 = v => +v.toFixed(4);
/** Smooth spun outline: radius r(u) for u = 0 … 1 up a height h, n steps (closed at both poles). */
const profile = (h, r, n = 28) => rep(n + 1, i => { const u = i / n; return [[f4(i === 0 || i === n ? 0 : r(u)), f4(u * h)]]; });

/** Round skin swept along a 3D spine of [x, y, z, radius] keys (Catmull-Rom between them), capped at both ends. */
function limb(keys, c, o = {}, seg = 20, n = 6) {
  const at = i => keys[Math.max(0, Math.min(keys.length - 1, i))], s = [];
  for (let i = 0; i < keys.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    s.push(p1.map((_, j) => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t * t * t)));
  }
  s.push(keys[keys.length - 1]);
  // rounded ends: a few rings shrinking along the end direction like a half ball
  const cap = (e, p) => { const d = e.slice(0, 3).map((v, j) => v - p[j]), l = Math.hypot(...d) || 1;
    return [.5, .8, .95, 1].map(k => { const a = k * Math.PI / 2; return [...e.slice(0, 3).map((v, j) => v + d[j] / l * e[3] * .85 * Math.sin(a)), k === 1 ? 0 : e[3] * Math.cos(a)]; }); };
  const pts = [...cap(s[0], s[1]).reverse(), ...s, ...cap(s[s.length - 1], s[s.length - 2])];
  const rows = pts.map((q, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], tl = Math.hypot(...T) || 1; T.forEach((_, j) => T[j] /= tl);
    const up = Math.abs(T[1]) > .9 ? [0, 0, 1] : [0, 1, 0];
    let S = [T[1] * up[2] - T[2] * up[1], T[2] * up[0] - T[0] * up[2], T[0] * up[1] - T[1] * up[0]]; const sl = Math.hypot(...S); S = S.map(v => v / sl);
    const N = [S[1] * T[2] - S[2] * T[1], S[2] * T[0] - S[0] * T[2], S[0] * T[1] - S[1] * T[0]];
    return rep(seg + 1, j => { const u = -(j % seg) / seg * 2 * Math.PI, cu = Math.cos(u) * q[3], su = Math.sin(u) * q[3]; return [[f4(q[0] + S[0] * cu + N[0] * su), f4(q[1] + S[1] * cu + N[1] * su), f4(q[2] + S[2] * cu + N[2] * su)]]; });
  });
  return { t: 'loft', p: [0, 0, 0], c, d: 1, side2: 1, rows, ...FUZZ, ...o };
}
/** Points of a small circle (radius r) around centre c in the plane with normal along z, for stitched outlines. */
const circleZ = (c, rx, ry, n = 14) => rep(n, i => { const a = i / n * 2 * Math.PI; return [[f4(c[0] + Math.cos(a) * rx), f4(c[1] + Math.sin(a) * ry), c[2]]]; });

const HEAD_Y = .7, HZ = -.02;                                       // bottom of the head lathe, its z
export default {
  name: '대형 곰인형', art: 'teddy-bear', mass: 5, value: 150000, str: 3000, sound: SOUND.soft, fric: .9,
  parts: [
    hit(CY(.36, .72, 0, .36, -.05, FUR)),                                     // sitting body
    hit(SP(.3, 0, 1.0, -.02, FUR)),                                           // head
    hit(B(.62, .2, .36, 0, .1, .32, FUR)),                                    // legs stretched forward
    ...deco([
      // ---- body: plump pear, a lighter oval tummy with a stitched edge, a stubby tail
      shift(LATHE(profile(.675, u => .372 * Math.sin(Math.PI * u) ** .5 * (1 - .3 * u ** 1.6)), FUR, { ...FUZZ, lump: FURRY, seg: 56 }), 0, .02, -.05),
      BALL(.22, .25, .07, 0, .33, .275, LIGHT, { ...FUZZ, rot: [-9, 0, 0] }),
      TUBE(circleZ([0, .33, .335], .2, .23, 20).map(([x, y]) => [x, y, f4(.3 + Math.sqrt(Math.max(0, 1 - (x / .23) ** 2)) * .045 - (y - .33) * .16)]), .005, STITCH, { closed: 1 }),
      BALL(.07, .065, .06, 0, .2, -.41, FUR2, FUZZ),
      // ---- head: broad with cheeks, a seam over the crown
      shift(LATHE(profile(.525, u => .318 * Math.sqrt(1 - (2 * u - 1) ** 2) * (1 + .05 * Math.sin(Math.PI * u) * (1 - u))), FUR, { ...FUZZ, lump: FURRY, seg: 56 }), 0, HEAD_Y, HZ),
      TUBE(rep(9, i => { const a = (i / 8) * Math.PI * .95 + .1; return [[0, f4(HEAD_Y + .2625 + Math.sin(a) * .259), f4(HZ + Math.cos(a) * .315)]]; }), .005, STITCH),
      // snout: a soft rounded block of light fur, nose, mouth seam
      BALL(.15, .11, .12, 0, .87, .2, LIGHT, FUZZ),
      BALL(.06, .04, .036, 0, .915, .315, DARK, { rough: .22 }), BALL(.018, .01, .01, -.015, .935, .345, 0xffffff, { rough: .1 }),
      TUBE([[0, .88, .325], [0, .845, .318]], .005, DARK),
      TUBE([[-.06, .835, .29], [-.035, .82, .31], [0, .845, .318], [.035, .82, .31], [.06, .835, .29]], .006, DARK),
      ...both(s => [
        // glossy button eyes sewn on with a small rim
        BALL(.036, .04, .02, s * .105, 1.0, .262, DARK, { rough: .08 }), BALL(.041, .045, .01, s * .105, 1.0, .252, 0x5a3a22, { rough: .5 }),
        BALL(.011, .013, .006, s * .105 + .012, 1.017, .28, 0xffffff, { rough: .05 }),
        // cheeks a touch pink
        BALL(.04, .025, .01, s * .19, .9, .23, 0xf2a7a0, { rough: 1, rot: [0, s * 35, 0] }),
        // cupped ears: furry back, light inner pad
        BALL(.11, .105, .05, s * .225, 1.19, -.06, FUR, { ...FUZZ, rot: [-10, s * -15, s * -25] }),
        BALL(.07, .068, .02, s * .218, 1.18, -.02, PAD, { ...FUZZ, rot: [-10, s * -15, s * -25] }),
        // arms hang forward over the tummy, paws turned in, pads showing
        limb([[s * .24, .6, -.02, .1], [s * .33, .5, .05, .095], [s * .37, .37, .13, .09], [s * .34, .27, .21, .085]], FUR),
        BALL(.055, .05, .018, s * .32, .24, .285, PAD, { ...FUZZ, rot: [-35, s * -25, 0] }),
        // legs stretched forward, soles facing out with toe beans and a stitched rim
        limb([[s * .17, .14, -.02, .125], [s * .19, .135, .14, .125], [s * .2, .145, .3, .13], [s * .205, .16, .36, .125]], FUR),
        BALL(.1, .105, .02, s * .205, .16, .49, PAD, FUZZ),
        TUBE(circleZ([s * .205, .16, .505], .1, .105, 18), .005, STITCH, { closed: 1 }),
        BALL(.045, .04, .01, s * .205, .135, .51, 0xd99f6f, { rough: .9 }),
        ...rep(3, i => BALL(.022, .022, .008, s * .205 + (i - 1) * .045, .215 - Math.abs(i - 1) * .012, .508, 0xd99f6f, { rough: .9 })),
      ]),
      // ---- satin bow: knot, two loops with folds, two notched tails
      BALL(.045, .045, .035, 0, .715, .265, BOW, { rough: .3 }),
      ...both(s => [
        BALL(.1, .062, .03, s * .1, .72, .25, BOW, { rough: .3, rot: [0, s * -18, s * 12] }),
        BALL(.06, .03, .02, s * .095, .72, .27, BOW2, { rough: .35, rot: [0, s * -18, s * 12] }),
        BALL(.024, .085, .01, s * .05, .62, .275, BOW, { rough: .3, rot: [12, 0, s * -22] }),
        BALL(.014, .02, .011, s * .075, .545, .285, BOW2, { rough: .35, rot: [12, 0, s * -22] }),
      ]),
      // a heart-shaped tag on the left ear
      BALL(.018, .018, .006, -.268, 1.155, .0, 0xe5533d, { rot: [0, -15, 45] }), BALL(.018, .018, .006, -.282, 1.165, .0, 0xe5533d, { rot: [0, -15, 45] }),
    ]),
  ],
};
