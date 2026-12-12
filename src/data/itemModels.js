// Detailed models for cargo whose look needs more than boxes, cylinders and balls.
// Each function returns a normal part list for itemsExtra.js:
//   * the h… parts (inv: 1) are the simple colliders. They decide the size and how it rolls / tips.
//   * everything else is decor (d: 1), drawn with the shapes in src/render/itemShapes.js.
// Units are metres; y is up, +z points to the truck's nose.
// Material extras: tex picture · relief: that picture also as surface height · side2: thin sheet · cut: net with holes
const hit = p => ({ ...p, c: 0, inv: 1 });
const hBox = (w, h, d, x, y, z, o = {}) => hit({ t: 'box', s: [w, h, d], p: [x, y, z], ...o });
const hCyl = (r, h, x, y, z, o = {}) => hit({ t: 'cyl', r, h, p: [x, y, z], ...o });
const dec = (t, p, c, o) => ({ t, p, c, d: 1, ...o });
const BAR = (a, b, r, c, o = {}) => dec('bar', a.map((v, i) => (v + b[i]) / 2), c, { v: a.map((q, i) => b[i] - q), r, ...o });   // rod from point a to point b
const TUBE = (pts, r, c, o = {}) => dec('tube', [0, 0, 0], c, { pts, r, ...o });
const RING = (r, tr, x, y, z, c, o = {}) => dec('ring', [x, y, z], c, { r, tr, ...o });
const BAND = (r, w, a0, a1, x, y, z, c, o = {}) => dec('band', [x, y, z], c, { r, w, a0, a1, side2: 1, ...o });
const RBOX = (w, h, d, r, x, y, z, c, o = {}) => dec('rbox', [x, y, z], c, { s: [w, h, d], r, ...o });
const BALL = (sx, sy, sz, x, y, z, c, o = {}) => dec('ball', [x, y, z], c, { s: [sx, sy, sz], ...o });
const LATHE = (pts, c, o = {}) => dec('lathe', [0, 0, 0], c, { pts, ...o });
const PROF = (pts, w, x, c, o = {}) => dec('prof', [x, 0, 0], c, { pts, w, ...o });
const CYL = (r, h, x, y, z, c, o = {}) => dec('cyl', [x, y, z], c, { r, h, ...o });
const BOX = (w, h, d, x, y, z, c, o = {}) => dec('box', [x, y, z], c, { s: [w, h, d], ...o });

const CHROME = { metal: .85, rough: .22 }, STEEL = { metal: .7, rough: .38 }, RUBBER = { rough: .95 }, PAINT = { rough: .28, metal: .15 };
const DARK = 0x1d1f24, SILVER = 0xc9d0d7;
const { PI, sin, cos } = Math;
const range = n => [...Array(n).keys()];
const clamp01 = v => Math.max(0, Math.min(1, v));
/** Mirrored pairs: f(-1) and f(1) joined. */
const both = f => [-1, 1].flatMap(f);
/** A part turned round the model's upright axis by angle a. */
const spin = (p, a) => ({ ...p, p: [p.p[0] * cos(a) + p.p[2] * sin(a), p.p[1], p.p[2] * cos(a) - p.p[0] * sin(a)], rot: [0, a, 0] });
/** Repeatable pseudo-random numbers, so a model always looks the same. */
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** City bicycle: front wheel towards +z, kickstand on the left (-x). */
export function bicycleParts() {
  const red = 0xd8372f, R = .33, ZF = .53, BB = [0, .3, -.1];
  const wheel = z => [
    RING(R - .019, .02, 0, R, z, 0x222326, { axis: 'x', ...RUBBER }), RING(R - .046, .0115, 0, R, z, SILVER, { axis: 'x', ...CHROME }),
    CYL(.02, .085, 0, R, z, 0x8d949c, { axis: 'x', ...STEEL }),
    ...range(20).map(i => {       // spokes lean from the hub flanges to the rim, crossing each other
      const a = i / 20 * PI * 2, b = a + (i % 4 < 2 ? .5 : -.5), x = i % 2 ? .03 : -.03;
      return BAR([x, R + sin(b) * .02, z + cos(b) * .02], [0, R + sin(a) * (R - .05), z + cos(a) * (R - .05)], .0028, SILVER, { ...CHROME, seg: 5 });
    })];
  return [
    hCyl(R, .05, 0, R, ZF, { axis: 'x' }), hCyl(R, .05, 0, R, -ZF, { axis: 'x' }),
    hBox(.05, .36, .7, 0, .62, 0), hBox(.5, .05, .05, 0, 1.0, .42), hBox(.14, .06, .25, 0, .92, -.27), hBox(.04, .3, .04, -.17, .15, -.1),
    ...wheel(ZF), ...wheel(-ZF),
    // frame tubes
    BAR(BB, [0, .82, -.265], .0175, red, PAINT), BAR(BB, [0, .735, .365], .021, red, PAINT), BAR([0, .765, -.25], [0, .81, .345], .0165, red, PAINT),
    BAR([0, .69, .378], [0, .86, .332], .024, red, PAINT), CYL(.032, .075, 0, .3, -.1, 0x8d949c, { axis: 'x', ...STEEL }),
    ...both(e => [BAR([.018 * e, .3, -.13], [.048 * e, R, -ZF], .0105, red, PAINT), BAR([.016 * e, .755, -.25], [.048 * e, R, -ZF], .009, red, PAINT),
      TUBE([[.03 * e, .69, .378], [.046 * e, .62, .40], [.048 * e, .46, .45], [.048 * e, R, ZF]], .012, red, PAINT)]),
    RBOX(.085, .03, .045, .012, 0, .692, .378, SILVER, CHROME),
    // mudguards with stays
    BAND(.352, .05, .75, 3.0, 0, R, -ZF, red, { axis: 'x', ...PAINT }), BAND(.352, .05, .35, 1.95, 0, R, ZF, red, { axis: 'x', ...PAINT }),
    ...both(e => [BAR([.05 * e, R, -ZF], [.024 * e, R + sin(2.7) * .35, -ZF + cos(2.7) * .35], .003, SILVER, CHROME), BAR([.05 * e, R, ZF], [.024 * e, R + sin(.5) * .35, ZF + cos(.5) * .35], .003, SILVER, CHROME)]),
    // saddle and seat post
    BAR([0, .8, -.259], [0, .895, -.287], .0125, SILVER, CHROME), BALL(.078, .026, .085, 0, .928, -.325, DARK, { rough: .6 }), BALL(.034, .02, .13, 0, .93, -.235, DARK, { rough: .6 }),
    ...both(e => [BAR([.045 * e, .885, -.345], [.045 * e, .925, -.35], .012, SILVER, CHROME)]),
    // stem, swept-back bar, grips, brake levers, cables, bell, lamp
    BAR([0, .85, .335], [0, .965, .31], .0125, SILVER, CHROME), BAR([0, .965, .31], [0, .985, .4], .014, SILVER, CHROME),
    TUBE([[-.245, 1.0, .27], [-.2, 1.005, .315], [-.11, 1.0, .39], [0, .985, .405], [.11, 1.0, .39], [.2, 1.005, .315], [.245, 1.0, .27]], .0105, SILVER, CHROME),
    ...both(e => [BAR([.19 * e, 1.005, .325], [.252 * e, .999, .263], .0165, DARK, RUBBER), BAR([.15 * e, .99, .375], [.225 * e, .975, .315], .005, SILVER, CHROME),
      TUBE([[.15 * e, .99, .375], [.1 * e, .93, .46], [.02 * e, .8, .4]], .0035, DARK, { seg: 14 })]),
    BALL(.02, .016, .02, -.09, 1.022, .395, 0xd8b04a, CHROME), BAR([0, .86, .37], [0, .86, .43], .027, DARK), CYL(.024, .006, 0, .86, .432, 0xfff4cc, { axis: 'z', em: 0x665522 }),
    // chain set on the right
    RING(.082, .006, .06, .3, -.1, 0x8d949c, { axis: 'x', ...STEEL }), CYL(.03, .008, .06, .3, -.1, 0x8d949c, { axis: 'x', ...STEEL }),
    ...range(5).map(i => BAR([.06, .3, -.1], [.06, .3 + sin(i * 1.257) * .08, -.1 + cos(i * 1.257) * .08], .006, 0x8d949c, { ...STEEL, seg: 6 })),
    CYL(.038, .02, .05, R, -ZF, 0x6f757c, { axis: 'x', ...STEEL }), BAR([.056, .384, -.1], [.052, R + .038, -ZF], .005, 0x3a3d42, STEEL), BAR([.056, .217, -.1], [.052, R - .038, -ZF], .005, 0x3a3d42, STEEL),
    ...both(e => [BAR([.075 * e, .3, -.1], [.09 * e, .3 - .13 * e, -.1 + .1 * e], .009, SILVER, CHROME), RBOX(.085, .02, .06, .006, .135 * e, .3 - .13 * e, -.1 + .1 * e, DARK, RUBBER)]),
    // kickstand, rear reflector, bottle
    BAR([-.03, .29, -.14], [-.18, .008, -.1], .008, SILVER, CHROME), RBOX(.045, .03, .012, .005, 0, .55, -.83, 0xff3b30, { em: 0x550a08, rough: .2 }),
    BAR([0, .43, .07], [0, .575, .2], .034, 0x2d8fd1, { rough: .4 }), BAR([0, .575, .2], [0, .598, .22], .018, 0xf1f1ec)];
}

/** Kettle barbecue: enamel bowl and lid on a tube stand with a wire shelf. */
export function grillParts() {
  const wood = 0x8a5a34, red = 0xb8261f, pipe = 0xb4bbc3, enamel = { rough: .18, metal: .2 };
  const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  return [
    ...legs.map(([x, z]) => hBox(.04, .54, .04, x * .2, .27, z * .2)), hCyl(.29, .2, 0, .63, 0), hit({ t: 'sph', r: .27, p: [0, .73, 0] }),
    // bowl, its rolled rim, the lid and its lip
    LATHE([[.05, .462], [.11, .475], [.18, .512], [.235, .565], [.268, .625], [.282, .69], [.284, .735]], 0x17181c, { ...enamel, side2: 1 }),
    RING(.284, .0075, 0, .735, 0, 0x2b2d33, enamel), RING(.289, .0085, 0, .75, 0, SILVER, CHROME),
    LATHE([[.291, .75], [.291, .772], [.281, .822], [.255, .878], [.212, .928], [.15, .966], [.08, .986], [0, .992]], red, enamel),
    // lid handle on steel brackets
    ...both(e => [BAR([.075 * e, .975, 0], [.075 * e, 1.02, 0], .006, SILVER, CHROME)]), BAR([-.1, 1.025, 0], [.1, 1.025, 0], .0155, wood, { rough: .7 }),
    // vent wheel and thermometer on the lid
    CYL(.042, .008, .13, .965, -.09, SILVER, { ...CHROME, rot: [-.35, 0, -.5] }), CYL(.013, .02, .13, .968, -.09, DARK, { rot: [-.35, 0, -.5] }),
    CYL(.036, .014, 0, .872, .262, SILVER, { ...CHROME, rot: [1.0, 0, 0] }), CYL(.03, .016, 0, .8725, .2628, 0xf6f4ea, { rot: [1.0, 0, 0], rough: .4 }), BOX(.005, .017, .03, .004, .8735, .2645, 0xd8322c, { rot: [1.0, 0, 0] }),
    // side handles
    ...both(e => [TUBE([[.278 * e, .70, -.06], [.315 * e, .70, -.05], [.318 * e, .70, 0], [.315 * e, .70, .05], [.278 * e, .70, .06]], .006, SILVER, CHROME), BAR([.318 * e, .70, -.042], [.318 * e, .70, .042], .013, wood, { rough: .7 })]),
    // tube stand: splayed legs, wheels at the back, rubber feet at the front
    ...legs.map(([x, z]) => BAR([.215 * x, z < 0 ? .06 : .012, .215 * z], [.165 * x, .60, .165 * z], .0125, pipe, STEEL)),
    ...both(e => [CYL(.06, .028, .235 * e, .06, -.215, DARK, { axis: 'x', ...RUBBER }), CYL(.032, .031, .235 * e, .06, -.215, pipe, { axis: 'x', ...STEEL }), BAR([.215 * e, 0, .215], [.212 * e, .05, .212], .0165, DARK, RUBBER)]),
    BAR([-.235, .06, -.215], [.235, .06, -.215], .007, pipe, STEEL),
    // wire shelf
    ...both(e => [BAR([.203 * e, .2, -.203], [.203 * e, .2, .203], .006, SILVER, CHROME), BAR([-.203, .2, .203 * e], [.203, .2, .203 * e], .006, SILVER, CHROME)]),
    ...range(9).map(i => BAR([-.16 + i * .04, .203, -.2], [-.16 + i * .04, .203, .2], .0028, SILVER, { ...CHROME, seg: 5 })),
    // ash pan under the bowl
    BAR([0, .40, 0], [0, .47, 0], .012, SILVER, STEEL), LATHE([[0, .385], [.07, .388], [.105, .405], [.118, .43], [.122, .432]], SILVER, { ...STEEL, side2: 1 }),
    BAR([.1, .42, .04], [.2, .43, .08], .006, SILVER, CHROME), BALL(.014, .014, .014, .205, .43, .082, wood)];
}

/** Full jute sack standing up, tied at the neck. */
export function coffeeParts() {
  const rope = { rough: 1 }, RC = 0xe2cd9c;
  // soft dents low down, gathered folds that get deeper towards the neck
  const lump = (a, y) => {
    const fold = clamp01((y - .44) / .22), sag = Math.max(0, 1 - Math.abs(y - .25) * 2.4);
    return 1 + sag * (.022 * sin(a * 3 + y * 7) + .014 * sin(a * 5 - y * 11 + 1)) + fold * .13 * (cos(a * 13) * .65 + cos(a * 7 + 1) * .35);
  };
  const seamR = [.243, .249, .252, .254, .256, .256, .255, .252, .247, .24, .229];
  return [
    hCyl(.25, .68, 0, .34, 0), hCyl(.12, .1, 0, .73, 0),
    LATHE([[0, .004], [.15, 0], [.205, .008], [.232, .03], [.245, .07], [.252, .14], [.255, .22], [.254, .3], [.249, .38], [.238, .45], [.218, .51], [.188, .56], [.15, .60], [.11, .635], [.078, .66], [.062, .68],
      [.06, .695], [.072, .715], [.092, .74], [.108, .765], [.113, .78]], 0xffffff, { tex: 'jute', relief: 2.2, rough: 1, side2: 1, lump, seg: 78 }),
    // cord wound round the neck, with a knot and two loose ends
    ...[.672, .684, .696].map((y, i) => RING(.07 - i * .001, .008, 0, y, 0, RC, rope)),
    BALL(.02, .016, .016, 0, .683, .078, RC, rope), TUBE([[.008, .68, .085], [.05, .65, .125], [.065, .59, .175], [.07, .53, .222]], .006, RC, rope), TUBE([[-.008, .68, .085], [-.035, .64, .13], [-.06, .6, .168], [-.05, .555, .205]], .006, RC, rope),
    BALL(.011, .015, .011, .07, .527, .224, RC, rope), BALL(.011, .015, .011, -.05, .55, .208, RC, rope),
    // sewn seam down one side
    ...seamR.map((r, i) => BAR([r + .002, .06 + i * .038, -.014], [r + .002, .074 + i * .038, .014], .0038, 0xefe0b8, { ...rope, seg: 5 }))];
}

/** Two-seat chairlift chair with its hanger arm and rope grip, standing on its own frame. */
export function liftChairParts() {
  const blue = 0x1f5fbf, blueD = 0x17468f, pipe = 0xb9c1ca, yel = 0xf2c230, lean = { rot: [-.08, 0, 0] };
  return [
    hBox(1.15, .07, .45, 0, .36, 0), hBox(1.15, .46, .06, 0, .63, -.2), hBox(.06, .33, .45, -.5, .165, 0), hBox(.06, .33, .45, .5, .165, 0),
    hBox(.08, 1.4, .08, 0, 1.0, -.27, { w: 4 }), hBox(.34, .12, .14, 0, 1.74, -.22, { w: 4 }),
    // seat and back pads, one pair per rider, on steel pans
    ...both(e => [RBOX(.52, .07, .40, .03, .272 * e, .375, .015, blue, { rough: .55 }), RBOX(.52, .40, .06, .028, .272 * e, .655, -.185, blue, { rough: .55, ...lean }),
      ...[-.1, .1].flatMap(x => [BOX(.006, .30, .006, .272 * e + x, .655, -.154, blueD, lean), BOX(.006, .006, .30, .272 * e + x, .409, .02, blueD)])]),
    BOX(1.10, .012, .42, 0, .335, 0, 0x6f757c, STEEL), RBOX(1.10, .42, .012, .005, 0, .65, -.222, 0x6f757c, { ...STEEL, ...lean }),
    // side frames: one bent tube each = leg, arm rest, back post
    ...both(e => [
      TUBE([[.555 * e, .015, .20], [.555 * e, .30, .205], [.555 * e, .55, .20], [.555 * e, .60, .15], [.555 * e, .605, 0], [.555 * e, .62, -.16], [.555 * e, .80, -.225]], .016, pipe, { ...STEEL, seg: 44 }),
      BAR([.555 * e, .015, -.2], [.555 * e, .62, -.17], .016, pipe, STEEL), BAR([.555 * e, .33, -.2], [.555 * e, .33, .205], .014, pipe, STEEL),
      RBOX(.045, .025, .26, .01, .555 * e, .625, .03, DARK, RUBBER), BAR([.555 * e, .014, -.225], [.555 * e, .014, .225], .014, DARK, RUBBER)]),
    BAR([-.555, .34, .205], [.555, .34, .205], .016, pipe, STEEL), BAR([-.555, .80, -.225], [.555, .80, -.225], .016, pipe, STEEL), BAR([-.555, .335, -.215], [.555, .335, -.215], .016, pipe, STEEL),
    // safety bar with its foot rests, folded down in front of the riders
    TUBE([[-.53, .63, -.12], [-.535, .70, .06], [-.50, .70, .21], [-.42, .70, .235], [0, .70, .24], [.42, .70, .235], [.50, .70, .21], [.535, .70, .06], [.53, .63, -.12]], .014, yel, { rough: .4, seg: 70 }),
    ...both(e => [BAR([.27 * e, .70, .238], [.27 * e, .16, .26], .010, yel, { rough: .4 }), BAR([.12 * e, .155, .26], [.43 * e, .155, .26], .014, DARK, RUBBER)]),
    // hanger: foot plate with bolts, round arm with a goose neck up to the grip, two braces
    RBOX(.11, .50, .035, .01, 0, .56, -.255, pipe, STEEL), ...[.40, .72].flatMap(y => both(e => [CYL(.011, .02, .034 * e, y, -.278, DARK, { axis: 'z', ...STEEL })])),
    TUBE([[0, .34, -.27], [0, .8, -.275], [0, 1.3, -.275], [0, 1.5, -.27], [0, 1.62, -.245], [0, 1.70, -.22]], .029, pipe, { ...STEEL, seg: 46, rad: 12 }),
    ...both(e => [BAR([.52 * e, .80, -.225], [.015 * e, 1.16, -.272], .012, pipe, STEEL)]), CYL(.038, .05, 0, 1.16, -.275, 0x6f757c, STEEL),
    // rope grip: clamp body, jaws, guide wheels, springs
    RBOX(.17, .085, .10, .018, 0, 1.745, -.22, 0x2b2f36, { metal: .4, rough: .45 }),
    ...both(e => [RBOX(.07, .05, .12, .012, .115 * e, 1.765, -.22, yel, { rough: .4 }), CYL(.032, .03, .145 * e, 1.735, -.155, DARK, { axis: 'z', ...RUBBER }), CYL(.016, .036, .145 * e, 1.735, -.155, pipe, { axis: 'z', ...STEEL })]),
    ...range(5).map(i => RING(.021, .0045, -.04 + i * .02, 1.742, -.15, pipe, { axis: 'x', ...CHROME, seg: 16 })), BAR([-.17, 1.788, -.22], [.17, 1.788, -.22], .012, 0x8d949c, CHROME),
    // number plate on the arm
    RBOX(.16, .13, .012, .005, 0, 1.36, -.236, 0xf6f4ea, { rough: .4 }), BOX(.15, .12, .004, 0, 1.36, -.229, 0xffffff, { tex: 'chairNo', rough: .4 })];
}

/** Woven bamboo basket full of fresh tea leaves. */
export function teaParts() {
  const r = rnd(77), cane = { rough: .85 }, at = [[], [], []], C = [0x9a6a30, 0xb98a48, 0x84571f];
  for (let i = 0; i < 230; i++) {
    const a = r() * PI * 2, d = Math.sqrt(r()) * .30;
    at[i % 3].push([cos(a) * d, .553 - d * d * .62 + r() * .018, sin(a) * d, r() * PI * 2, (r() - .5) * 1.1, .07 + r() * .045]);
  }
  const wall = y => .272 + .064 * Math.pow(y / .54, .75);          // radius of the basket wall at height y
  // strand number ph of a twisted cane ring at height y
  const twist = (y, rad, amp, n, ph) => range(96).map(i => { const a = i / 96 * PI * 2, b = a * n + ph, q = rad + cos(b) * amp; return [cos(a) * q, y + sin(b) * amp, sin(a) * q]; });
  return [
    { ...hCyl(.34, .54, 0, .27, 0), rt: .34, rb: .27 },
    LATHE([[0, .012], [.24, .01], [.262, .012], ...range(10).map(i => [wall(.03 + i * .055), .03 + i * .055])], 0xffffff, { tex: 'wicker', relief: 3, rough: .9, side2: 1, seg: 48 }),
    // upright canes the weave goes round
    ...range(24).map(i => { const a = i / 24 * PI * 2, p = y => [cos(a) * (wall(y) + .002), y, sin(a) * (wall(y) + .002)]; return TUBE([p(.015), p(.2), p(.37), p(.53)], .0055, C[1], { ...cane, seg: 6, rad: 5 }); }),
    // twisted rims at the top and the waist, a plain one at the foot
    ...[0, 1, 2].map(i => TUBE(twist(.53, .338, .009, 12, i * PI * 2 / 3), .0095, C[i], { ...cane, closed: 1, seg: 128, rad: 6 })),
    ...[0, 1].map(i => TUBE(twist(.28, wall(.28) + .006, .006, 14, i * PI), .006, C[i * 2], { ...cane, closed: 1, seg: 128, rad: 5 })),
    RING(.272, .013, 0, .016, 0, C[2], cane),
    // carrying loops
    ...both(e => [0, 1].map(k => TUBE([[.325 * e, .40, -.085], [.358 * e, .47, -.075], [.372 * e, .525, -.03], [.372 * e, .525, .03], [.358 * e, .47, .075], [.325 * e, .40, .085]].map(([x, y, z]) => [x + k * .010 * e, y + k * .008, z]), .009, C[2 - k], { ...cane, seg: 30 }))),
    // the heap: a dark bed with three shades of leaf lying on it
    LATHE([[0, .552], [.06, .55], [.15, .54], [.25, .512], [.326, .485]], 0x2f6a26, { rough: 1, side2: 1 }),
    ...[0x3f8a30, 0x62b548, 0x8ccf5c].map((c, i) => dec('leaves', [0, 0, 0], c, { at: at[i], rough: .7, side2: 1 }))];
}

/** Net bag stuffed with life vests: the collider is one ball, so it rolls and bounces. */
export function lifeVestParts() {
  const OR = 0xff6a1a, cols = [OR, 0xffc21f, OR, 0xe8412c], vest = [];
  /** One folded vest seen at latitude / longitude of the bag: foam, reflective stripe, strap, buckle. */
  const add = (lat, lon, s, c, roll) => {
    const rot = [-lat, lon, roll], n = [sin(lon) * cos(lat), sin(lat), cos(lon) * cos(lat)], P = k => [n[0] * k, .33 + n[1] * k, n[2] * k];
    vest.push(dec('rbox', P(.248), c, { s: [s, s, .11], r: .04, seg: 2, rot, rough: .8 }), dec('box', P(.300), 0xe9eef2, { s: [s * .84, .034, .012], rot, rough: .25, metal: .35 }),
      dec('box', P(.299), 0x2b3550, { s: [.022, s * .84, .010], rot, rough: .8 }), dec('box', P(.304), DARK, { s: [.044, .03, .014], rot, rough: .5 }));
  };
  range(6).forEach(i => add(0, i / 6 * PI * 2, .235, cols[i % 4], i % 2 ? .12 : -.1));
  range(4).forEach(i => add(.95, i / 4 * PI * 2 + .4, .2, cols[(i + 1) % 4], i * .3));
  range(4).forEach(i => add(-.95, i / 4 * PI * 2 + .2, .2, cols[(i + 2) % 4], -i * .3));
  const round = range(17).map(i => { const a = -PI / 2 + i / 16 * (PI / 2 + 1.05); return [cos(a) * .332, .33 + sin(a) * .328]; });
  const folds = (a, y) => 1 + clamp01((y - .62) / .05) * .16 * cos(a * 12);
  return [
    hit({ t: 'sph', r: .33, p: [0, .33, 0] }),
    BALL(.262, .262, .262, 0, .33, 0, 0xc94f16, { rough: 1 }), ...vest,
    LATHE(round, 0xffffff, { tex: 'net', cut: 1, side2: 1, rough: .9, seg: 48, flatUv: 1 }),
    // navy collar pulled shut with a cord
    LATHE([[.17, .612], [.12, .642], [.07, .664], [.045, .682], [.05, .70], [.075, .725], [.088, .742]], 0x1f3a66, { rough: .95, side2: 1, lump: folds, seg: 72 }), RING(.172, .009, 0, .612, 0, 0x1f3a66),
    RING(.052, .0085, 0, .684, 0, 0xf1f1ec), RBOX(.032, .03, .024, .008, 0, .684, .066, DARK),
    ...both(e => [TUBE([[.006 * e, .684, .075], [.03 * e, .665, .12], [.05 * e, .61, .19]], .005, 0xf1f1ec, { seg: 12 }), BALL(.009, .013, .009, .051 * e, .604, .195, 0xf1f1ec)])];
}

/** Two-group café espresso machine. */
export function espressoParts() {
  const red = 0xa81f24, steel = 0xc6cdd4, W = .94, gloss = { rough: .2, metal: .15 }, brushed = { metal: .75, rough: .32 }, lean = { rot: [-.16, 0, 0] };   // lean: the head's sloping front
  const feet = [[-.4, -.25], [.4, -.25], [-.4, .25], [.4, .25]];
  // side outline: deep drip tray, open working space, overhanging head
  const outline = [[-.31, .075], [.30, .075], [.31, .09], [.31, .185], [.29, .20], [.10, .205], [.05, .24], [.045, .43], [.07, .465], [.27, .485], [.305, .51], [.31, .55], [.285, .70], [.265, .72], [-.31, .72]];
  const cup = (x, y, z, s = 1) => [
    dec('lathe', [x, y, z], 0xfaf8f2, { pts: [[0, 0], [.02, 0], [.022, .006], [.034, .03], [.037, .052], [.034, .052], [.03, .03], [0, .012]].map(([r, h]) => [r * s, h * s]), rough: .25, seg: 16, side2: 1 }),
    dec('ring', [x + .043 * s, y + .03 * s, z], 0xfaf8f2, { r: .013 * s, tr: .0035 * s, rot: [PI / 2, 0, 0], rough: .25, side2: 1, seg: 12, rad: 6 })];
  const group = x => [
    CYL(.052, .05, x, .455, .17, steel, CHROME), CYL(.058, .022, x, .425, .17, 0x9aa3ad, CHROME), CYL(.046, .03, x, .402, .17, steel, CHROME),
    BAR([x, .398, .205], [x, .392, .26], .009, steel, CHROME), BAR([x, .392, .255], [x, .378, .375], .016, DARK, { rough: .5, r2: .0195 }), BALL(.0195, .0195, .012, x, .3775, .377, DARK, { rough: .5 }),
    ...both(e => [BAR([x, .39, .17], [x + .02 * e, .358, .17], .009, steel, CHROME)]), ...cup(x - .045, .208, .17), ...cup(x + .05, .208, .17),
    // buttons above the group, one of them lit
    ...range(4).map(i => CYL(.011, .01, x - .048 + i * .032, .60, .302, i === 1 ? 0x9fffc0 : 0xeef1f4, { axis: 'z', ...lean, em: i === 1 ? 0x2fae62 : undefined, rough: .3 }))];
  return [
    hBox(W, .74, .62, 0, .43, 0), ...feet.map(([x, z]) => hBox(.07, .06, .07, x, .03, z)),
    ...feet.flatMap(([x, z]) => [CYL(.026, .05, x, .05, z, steel, CHROME), CYL(.036, .022, x, .011, z, DARK, RUBBER)]),
    PROF(outline.map(([z, y]) => [z * .965, .4 + (y - .4) * .97]), W - .08, 0, steel, brushed), ...both(e => [PROF(outline, .045, (W / 2 - .0225) * e, red, { ...gloss, bevel: .012 })]),
    // back: red band with the badge, cooling slots, service plate, water pipe sockets
    RBOX(W - .1, .16, .014, .006, 0, .61, -.302, red, gloss), BOX(.26, .058, .006, 0, .61, -.311, 0xffffff, { tex: 'cafeBadge', rot: [0, PI, 0], rough: .35 }),
    ...range(6).map(i => RBOX(.30, .014, .008, .003, -.2, .46 - i * .032, -.301, DARK)), RBOX(.26, .20, .01, .004, .22, .38, -.30, 0xaab2ba, brushed), ...both(e => both(f => [CYL(.007, .006, .22 + .115 * e, .38 + .085 * f, -.306, DARK, { axis: 'z' })])),
    ...both(e => [CYL(.02, .03, .05 * e, .15, -.305, 0xd8b04a, { axis: 'z', ...CHROME })]),
    // red front of the head, badge, chrome line
    RBOX(W - .1, .15, .02, .008, 0, .60, .288, red, { ...gloss, ...lean }), BOX(W - .1, .008, .012, 0, .517, .307, steel, CHROME), BOX(.2, .045, .006, 0, .653, .2895, 0xffffff, { tex: 'cafeBadge', ...lean, rough: .35 }),
    // drip tray with its grid
    BOX(W - .12, .006, .24, 0, .2, .175, 0x14161a), ...range(19).map(i => BAR([-.396 + i * .044, .206, .065], [-.396 + i * .044, .206, .288], .0038, steel, { ...CHROME, seg: 6 })), ...[.07, .175, .285].map(z => BAR([-.41, .204, z], [.41, .204, z], .0045, steel, { ...CHROME, seg: 6 })),
    BOX(.34, .05, .006, 0, .135, .308, 0x8f979f, brushed),
    ...group(-.2), ...group(.2),
    // two gauges between the groups
    ...both(e => [CYL(.036, .016, .042 * e, .59, .303, steel, { axis: 'z', ...lean, ...CHROME }), CYL(.03, .019, .042 * e, .59, .304, 0xfbfaf4, { axis: 'z', ...lean, rough: .4 }), BOX(.004, .024, .004, .042 * e + .003, .597, .313, 0xd8322c, { rot: [-.16, 0, .5 * e] })]),
    // steam wands with their knobs at both ends, hot water spout in the middle
    ...both(e => [TUBE([[.375 * e, .48, .22], [.375 * e, .455, .27], [.385 * e, .40, .295], [.39 * e, .30, .30], [.385 * e, .245, .285]], .0075, steel, { ...CHROME, seg: 26 }), BAR([.39 * e, .37, .3], [.3895 * e, .32, .301], .0125, DARK, RUBBER), BALL(.0105, .013, .0105, .385 * e, .242, .284, steel, CHROME),
      CYL(.032, .03, .375 * e, .60, .313, DARK, { axis: 'z', ...lean, rough: .5 }), CYL(.014, .034, .375 * e, .60, .314, steel, { axis: 'z', ...lean, ...CHROME })]),
    TUBE([[0, .48, .2], [0, .455, .235], [0, .40, .24], [0, .375, .235]], .009, steel, { ...CHROME, seg: 18 }),
    // cup warmer: a rail on posts and rows of cups
    BOX(W - .1, .01, .55, 0, .724, -.02, 0x8f979f, brushed), TUBE([[-.425, .79, -.28], [-.425, .79, .23], [-.40, .79, .255], [.40, .79, .255], [.425, .79, .23], [.425, .79, -.28], [.40, .79, -.30], [-.40, .79, -.30]], .0075, steel, { ...CHROME, closed: 1, ten: .1, seg: 120 }),
    ...[[-.425, -.27], [-.425, -.02], [-.425, .22], [.425, -.27], [.425, -.02], [.425, .22], [-.14, .255], [.14, .255], [-.14, -.30], [.14, -.30]].map(([x, z]) => BAR([x, .72, z], [x, .79, z], .006, steel, { ...CHROME, seg: 8 })),
    ...range(21).filter(i => i !== 3 && i !== 5).flatMap(i => cup(-.345 + (i % 7) * .112, .73, -.2 + Math.floor(i / 7) * .16, 1.15))];
}

/** Round red rubber tub of live sea fish: net on top, air pump on the rim. Nothing like the glass fish tank. */
export function liveFishParts() {
  const rubber = 0x9c3526, R = .40, H = .52, WL = .44, green = 0x2f9a6a, cord = 0xe8dcc0;   // WL: water level
  /** A fish at the surface, its back out of the water: turn = heading, s = size. */
  const fish = (x, z, turn, s, c, belly) => {
    const rot = [0, turn, 0], P = (dx, y, dz) => [x + (sin(turn) * dz + cos(turn) * dx) * s, WL + y * s, z + (cos(turn) * dz - sin(turn) * dx) * s];
    const fin = pts => ({ pts: pts.map(q => q.map(v => v * s)), w: .012 * s, bevel: .002, rot, rough: .4 });
    return [dec('ball', P(0, 0, 0), c, { s: [.042 * s, .055 * s, .15 * s], rot, rough: .3, metal: .25 }), dec('ball', P(0, -.012, .01), belly, { s: [.0435 * s, .045 * s, .13 * s], rot, rough: .3, metal: .25 }),
      dec('prof', P(0, .045, -.02), c, fin([[-.09, -.01], [.06, -.01], [.03, .028], [-.03, .036]])), dec('prof', P(0, .005, -.145), c, fin([[.02, -.012], [.02, .012], [-.065, .06], [-.045, 0], [-.065, -.05]])),
      ...both(e => [dec('ball', P(.036 * e, .016, .105), 0xf6f4ea, { s: [.008 * s, .012 * s, .012 * s], rot, rough: .2 }), dec('ball', P(.041 * e, .017, .107), 0x111111, { s: [.006 * s, .007 * s, .007 * s], rot, rough: .1 })])];
  };
  // net: cords both ways, sagging a little in the middle
  const strand = (k, flip) => {
    const u = k * .098, h = Math.sqrt(R * R - u * u);
    return TUBE(range(5).map(i => { const v = -h + i * h / 2, [x, z] = flip ? [v, u] : [u, v]; return [x, H + .012 - .03 * (1 - (x * x + z * z) / (R * R)) + flip * .004, z]; }), .0036, green, { rough: .9, seg: 14, rad: 5 });
  };
  const r = rnd(5);
  return [
    hCyl(R, H, 0, H / 2, 0),
    // thick rubber wall with moulded ribs and a rolled rim; the inside shows above the water
    LATHE([[0, 0], [.30, 0], [.325, .012], [.338, .06], [.352, .16], [.358, .165], [.362, .185], [.359, .205], [.372, .33], [.378, .335], [.382, .355], [.379, .375], [.388, .47], [.40, .485], [.408, .505], [.40, .524], [.385, .524], [.374, .505], [.366, .40], [.36, .34]], rubber, { rough: .7, side2: 1, seg: 56 }),
    dec('cyl', [0, WL - .01, 0], 0x1d6a80, { r: .362, h: .03, liquid: 1, glass: 1, rough: .1, metal: .1 }), CYL(.355, .02, 0, .33, 0, 0x123a48),
    ...fish(-.13, .05, .5, 1.25, 0x8c9aa6, 0xdfe6ea), ...fish(.14, -.06, 3.5, 1.2, 0xc8564a, 0xf0b9a6), ...fish(.06, .2, 1.9, 1, 0x8c9aa6, 0xdfe6ea), ...fish(-.04, -.21, 4.6, 1.05, 0x6f7a58, 0xd8d6b4),
    ...range(16).map(() => { const a = r() * 6.28, d = .06 + r() * .06; return BALL(.008, .006, .008, .22 + cos(a) * d * .6, WL + .008, .12 + sin(a) * d, 0xeaf8ff, { rough: .1, seg: 8 }); }),
    ...[-3, -2, -1, 0, 1, 2, 3].flatMap(k => [strand(k, 0), strand(k, 1)]), RING(.394, .009, 0, .468, 0, green, { rough: .9 }),
    // rope handles left and right
    ...both(e => [TUBE([[.375 * e, .40, -.10], [.412 * e, .35, -.08], [.425 * e, .325, 0], [.412 * e, .35, .08], [.375 * e, .40, .10]], .012, cord, { rough: 1, seg: 24 }), ...both(s => [BALL(.016, .02, .02, .378 * e, .405, .10 * s, cord, { rough: 1 })])]),
    // battery air pump hooked on the side, its hose in the water
    ...[RBOX(.05, .15, .13, .014, .402, .40, 0, 0xf2c230, { rough: .45 }), BOX(.006, .05, .07, .428, .42, 0, 0x2b2f36), CYL(.012, .008, .43, .355, .03, 0x5ee08a, { axis: 'x', em: 0x1f8a4a }), RBOX(.07, .012, .07, .004, .39, .528, 0, 0x3a3f47),
      TUBE([[.40, .475, .04], [.405, .56, .06], [.35, .575, .09], [.27, .52, .12], [.23, .42, .13]], .0075, 0xd7ecf2, { rough: .3, seg: 26 })].map(p => spin(p, -.8)),
    // label wrapped round the front
    BAND(.3745, .115, -.42, .42, 0, .262, 0, 0xffffff, { tex: 'liveFish', rough: .5 })];
}

/** A living-reef display piece: rock on a wooden stand with staghorn, fan, brain, plate and tube corals. */
export function coralParts() {
  const r = rnd(41), live = { rough: .62 }, pink = [0xe9566b, 0xf0677a, 0xf67c8b, 0xff95a0, 0xffe3e2];
  const out = [
    { ...hCyl(.17, .07, 0, .035, 0), w: 2 }, hCyl(.06, .3, 0, .22, 0), ...[[.1, .13, .34, .04], [.1, -.13, .31, -.04], [.09, 0, .45, 0]].map(([q, x, y, z]) => hit({ t: 'sph', r: q, p: [x, y, z] })),
    // walnut stand with a brass plate, and the rock
    LATHE([[0, 0], [.165, 0], [.17, .006], [.17, .02], [.16, .03], [0, .03]], 0x4a2c1a, { rough: .35 }), BAND(.1715, .013, -.22, .22, 0, .0125, 0, 0xd8b04a, CHROME),
    LATHE([[.152, .028], [.158, .045], [.15, .068], [.125, .09], [.085, .112], [.04, .122], [0, .124]], 0xffffff, { tex: 'reefRock', relief: 4, rough: 1, seg: 40, lump: (a, y) => 1 + .07 * sin(a * 3 + 1) + .05 * sin(a * 7 + y * 60) + .03 * sin(a * 13 - y * 90) })];
  /** Staghorn: a branch that bends upwards, carries little cups and splits until it is thin; its tips are pale. */
  const grow = (a, dir, len, rad, depth) => {
    const steps = 2; let p = a, d = dir, q = rad;
    for (let k = 0; k < steps; k++) {
      d = [d[0] + (r() - .5) * .35, d[1] + .16, d[2] + (r() - .5) * .35]; const m = Math.hypot(...d); d = d.map(v => v / m);
      const b = p.map((v, i) => v + d[i] * len / steps), q2 = q * .88;
      if (Math.abs(b[0]) > .215 || Math.abs(b[2]) > .155 || b[1] > .52) break;
      const c = pink[Math.min(3, depth)], seg = depth > 1 ? 6 : 8;
      out.push(BAR(p, b, q, c, { ...live, r2: q2, seg }));
      if (k || depth < 2) out.push(BALL(q2, q2, q2, ...b, c, { ...live, seg }));
      for (let n = 0; n < 2; n++) {       // cups on the bark
        const t = r(), w = r() * 6.28, o = p.map((v, i) => v + (b[i] - v) * t), e = [cos(w) * q * 1.45, q * .7, sin(w) * q * 1.45];
        out.push(BAR(o, o.map((v, i) => v + e[i]), q * .5, pink[Math.min(3, depth + 1)], { ...live, r2: q * .34, seg: 5 }));
      }
      p = b; q = q2;
    }
    if (depth >= 3 || q < .007) { out.push(BAR(p, p.map((v, i) => v + d[i] * .016), q * .97, pink[4], { ...live, r2: q * .55, seg: 6 })); return; }
    const n = depth ? 2 : 3, w0 = r() * 6.28;
    for (let i = 0; i < n; i++) { const w = w0 + i / n * 6.28, s = .62 + r() * .2; grow(p, [d[0] + cos(w) * s, d[1] * .9, d[2] + sin(w) * s], len * .8, q * .84, depth + 1); }
  };
  for (const [x, z, dx, dz, len] of [[0, 0, 0, 0, .15], [.035, .01, .75, .12, .13], [-.04, -.01, -.8, -.15, .125], [.01, -.04, .25, -.55, .13], [-.01, .035, -.25, .5, .12]]) grow([x, .10, z], [dx, 1, dz], len, .022, 0);
  // purple sea fan: flat, finely split, behind the left side
  const fan = (x, y, ang, len, rad, depth) => {
    const X = x + sin(ang) * len, Y = y + cos(ang) * len, z = v => -.095 - v * .06;
    if (X < -.222 || X > .03 || Y > .41) return;
    out.push(BAR([x, y, z(y)], [X, Y, z(Y)], rad, depth < 2 ? 0x6b3fa0 : 0x9a63cf, { ...live, r2: rad * .82, seg: 5 }));
    if (depth < 6) { fan(X, Y, ang - .2 - r() * .16, len * .86, rad * .8, depth + 1); fan(X, Y, ang + .2 + r() * .16, len * .86, rad * .8, depth + 1); }
  };
  fan(-.085, .085, -.12, .068, .0085, 0);
  // brain corals, plate corals, tube sponges
  const brain = (x, y, z, q) => dec('ball', [x, y, z], 0xffffff, { s: [q, q * .8, q], tex: 'brainCoral', relief: 5, rough: .8, seg: 26 });
  out.push(brain(.088, .085, .088, .056), brain(.118, .062, .02, .034));
  for (const [x, y, z, q, t] of [[-.105, .105, .055, .062, .12], [-.085, .132, .06, .046, -.1], [-.12, .085, .0, .045, .2]]) {
    const wavy = (a, h) => 1 + .09 * sin(a * 5 + x * 90) + .05 * sin(a * 11);
    out.push(dec('lathe', [x, y, z], 0x35b3a2, { pts: [[.006, -.03], [.01, -.012], [q * .6, -.002], [q, .010]], rot: [t, 0, t], rough: .7, side2: 1, seg: 30, lump: wavy }),
      dec('lathe', [x, y + .0015, z], 0xbff0e2, { pts: [[q * .93, .0085], [q * 1.02, .0115]], rot: [t, 0, t], rough: .7, side2: 1, seg: 30, lump: wavy }));
  }
  for (const [x, z, h, q] of [[-.018, .118, .085, .014], [.016, .125, .062, .012], [.0, .098, .11, .0135], [.034, .104, .05, .010]]) {
    const at = [x, .062, z], rot = [z * 1.2, 0, -x * 5];
    out.push(dec('lathe', at, 0xf5b324, { pts: [[q * .8, 0], [q * .92, h * .4], [q, h * .85], [q * 1.12, h], [q * .95, h + .003], [q * .72, h * .95], [q * .66, h * .6]], rot, rough: .75, side2: 1, seg: 14 }),
      dec('cyl', at, 0x7a4a10, { r: q * .7, h: h * 1.3, rot }));
  }
  // anemone with pale tips, starfish, shell
  for (let i = 0; i < 26; i++) {
    const w = i * 2.4, q = Math.sqrt(i / 26) * .022, a = [.125 + cos(w) * q * .5, .078, -.06 + sin(w) * q * .5], b = [.125 + cos(w) * q * 1.5, .128 - q * .8, -.06 + sin(w) * q * 1.5];
    out.push(BAR(a, b, .0034, 0x7bd36a, { ...live, r2: .0028, seg: 5 }), BALL(.0042, .0042, .0042, ...b, 0xf4b6e6, { ...live, seg: 6 }));
  }
  const star = [.045, .077, .138], lie = ([x, y, z]) => [star[0] + x, star[1] + y - z * .75, star[2] + z];
  range(5).forEach(i => { const w = i * 1.257 + .3; out.push(BAR(lie([0, 0, 0]), lie([cos(w) * .027, 0, sin(w) * .027]), .0085, 0xff8a2b, { rough: .9, r2: .003, seg: 7 })); range(3).forEach(k => out.push(BALL(.0018, .0018, .0018, ...lie([cos(w) * (.006 + k * .007), .0078 - k * .0017, sin(w) * (.006 + k * .007)]), 0xffe0b0, { seg: 5 }))); });
  return out;
}

/** Sea kayak: two-colour hull with a cockpit, hatches, deck cords and carrying toggles. */
export function kayakParts() {
  const deckC = 0xffa51f, hullC = 0xf6f2e6, L = 1.54, CZ = -.12, CA = .19, CB = .40;       // cockpit centre, half width, half length
  const wide = t => .31 * Math.pow(1 - Math.pow(Math.abs(t), 2.5), .8), keel = t => .20 * Math.pow(Math.abs(t), 3.4), sheer = t => .205 + .105 * t * t;
  const deckY = (x, z) => { const t = z / L, b = Math.max(wide(t), .004), k = Math.min(1, Math.abs(x) / b); return sheer(t) + .075 * (1 - Math.abs(t)) * (1 - k * k) + .012 * (1 - k); };
  /** Deck cross-section: two wings from the edge to the cockpit opening, with a drop between them where there is one. */
  const deckRow = t => {
    const z = t * L, b = wide(t), q = (z - CZ) / CB, h = Math.abs(q) < 1 ? CA * Math.sqrt(1 - q * q) * .98 : 0;
    const wing = range(9).map(i => -b + (b - h) * i / 8).map(x => [x, deckY(x, z), z]), drop = [-h * .99, h ? .07 : deckY(0, z), z];
    return [...wing, drop, ...[drop, ...wing.reverse()].map(([x, y]) => [-x, y, z])];
  };
  const line = (xf, n = 40) => range(n + 1).map(i => { const t = -.985 + i / n * 1.97; return [xf(t), sheer(t), t * L]; });
  const cord = pts => {                      // follows the curve of the deck between its hooks
    const way = pts.slice(1).flatMap(([x, z], i) => range(5).map(k => [pts[i][0] + (x - pts[i][0]) * k / 5, pts[i][1] + (z - pts[i][1]) * k / 5])).concat([pts.at(-1)]);
    return TUBE(way.map(([x, z]) => [x, deckY(x, z) + .007, z]), .006, DARK, { ten: .1, rad: 5, seg: way.length * 2 });
  };
  const hatch = z => [CYL(.112, .016, 0, deckY(0, z) - .002, z, DARK, { rough: .6 }), CYL(.09, .02, 0, deckY(0, z) + .002, z, 0x2c3038, { rough: .5 }), BOX(.11, .008, .016, 0, deckY(0, z) + .015, z, DARK)];
  return [
    hBox(.62, .36, 3.1, 0, .18, 0),
    dec('loft', [0, 0, 0], hullC, { n: 44, side2: 1, rough: .25, sec: t => range(15).map(i => { const a = PI * i / 14, b = wide(t); return [-cos(a) * b, sheer(t) - Math.pow(sin(a), .62) * (sheer(t) - keel(t)), t * L]; }) }),
    dec('loft', [0, 0, 0], deckC, { n: 110, side2: 1, rough: .25, sec: deckRow }),
    // seam strip between hull and deck
    ...both(e => [TUBE(line(t => (wide(t) + .003) * e), .0085, DARK, { seg: 60, rad: 6 })]),
    // cockpit: dark liner, raised rim, seat with back rest, foot pegs
    dec('lathe', [0, 0, CZ], 0x24272e, { pts: [[0, .10], [.55, .10], [.86, .125], [1, .262]], sc: [CA, 1, CB], side2: 1, rough: .8, seg: 36 }),
    TUBE(range(28).map(i => { const a = i / 28 * PI * 2, x = cos(a) * CA, z = CZ + sin(a) * CB; return [x, deckY(x, z) + .018, z]; }), .014, DARK, { closed: 1, seg: 84, rough: .6 }),
    RBOX(.29, .05, .30, .02, 0, .135, CZ - .13, 0x3a3f49, { rough: .9 }), RBOX(.27, .19, .04, .018, 0, .255, CZ - .30, 0x3a3f49, { rough: .9, rot: [-.25, 0, 0] }),
    ...hatch(.92), ...hatch(-.98),
    // elastic cords in front, safety line round the ends, toggles
    cord([[-.2, .34], [.18, .46], [-.17, .58], [.14, .70]]), cord([[.2, .34], [-.18, .46], [.17, .58], [-.14, .70]]), cord([[-.17, -.64], [.14, -.78]]), cord([[.17, -.64], [-.14, -.78]]),
    ...both(e => [...[[.2, .34], [.18, .46], [.17, .58], [.14, .70], [.17, -.64], [.14, -.78]].map(([x, z]) => BALL(.011, .009, .011, x * e, deckY(x, z) + .004, z, 0x8d949c, { ...STEEL, seg: 8 })),
      TUBE([[0, .30, 1.44 * e], [0, .345, 1.47 * e], [0, .345, 1.5 * e], [0, .30, 1.51 * e]], .005, DARK, { seg: 12, rad: 5 }), BAR([-.05, .35, 1.485 * e], [.05, .35, 1.485 * e], .013, 0xe8453c, { rough: .6 })]),
    // white flash on the bow
    ...both(e => [cordStripe(e)])];
  function cordStripe(e) { return TUBE(range(9).map(i => { const z = .95 + i * .055, x = wide(z / L) * .62 * e; return [x, deckY(x, z) + .001, z]; }), .009, 0xffffff, { rough: .3, seg: 20, rad: 5 }); }
}

/** Korean glazed jar with a lid: light enough to load four of them. */
export function onggiParts() {
  const glaze = { tex: 'onggi', rough: .24, seg: 40 };
  return [
    hCyl(.27, .3, 0, .15, 0, { w: 1.3 }), hCyl(.27, .26, 0, .43, 0),
    LATHE([[0, 0], [.172, 0], [.182, .012], [.205, .055], [.232, .115], [.255, .185], [.268, .255], [.27, .305], [.262, .36], [.242, .41], [.215, .447], [.198, .462], [.193, .472], [.203, .482], [.212, .492], [.206, .503], [.19, .505]], 0xffffff, glaze),
    // raised rings, two small lugs
    ...[[.2685, .33], [.2465, .404]].map(([r, y]) => RING(r, .0055, 0, y, 0, 0x4a2614, { rough: .26, rad: 5 })),
    ...both(e => [TUBE([[.258 * e, .378, -.045], [.278 * e, .372, -.03], [.284 * e, .366, 0], [.278 * e, .372, .03], [.258 * e, .378, .045]], .010, 0x57301a, { rough: .28, seg: 12, rad: 6 })]),
    LATHE([[.222, .500], [.224, .508], [.21, .520], [.16, .534], [.07, .541], [.052, .543], [.046, .550], [.056, .562], [.05, .572], [.02, .576], [0, .576]], 0x5f3520, { rough: .24, seg: 36 })];
}

/** Octagonal temple lantern carved from granite. */
export function lanternParts() {
  const st = { tex: 'granite', relief: 1.2, rough: .95 }, W = 0xffffff, turn = { rot: [0, PI / 8, 0] };
  const oct = (pts, o = {}) => LATHE(pts, W, { ...st, seg: 8, flat: 1, ...turn, ...o });
  const petals = (n, amp) => a => 1 + amp * Math.abs(cos(a * n / 2));
  return [
    hBox(.5, .22, .5, 0, .11, 0), hCyl(.1, .62, 0, .53, 0), hBox(.42, .36, .42, 0, 1.02, 0, { w: 1.5 }), hBox(.66, .12, .66, 0, 1.26, 0, { w: 1.5 }),
    // square plinth with carved panels, lotus foot, octagonal shaft with a ring
    dec('rbox', [0, .05, 0], W, { s: [.5, .10, .5], r: .012, ...st }), ...both(e => [-1, 1].flatMap(k => [BOX(.18, .045, .006, .11 * k, .05, .25 * e, 0x6c675e, { rough: 1 }), BOX(.006, .045, .18, .25 * e, .05, .11 * k, 0x6c675e, { rough: 1 })])),
    LATHE([[.20, .10], [.212, .115], [.205, .145], [.17, .185], [.125, .212], [.11, .222]], W, { ...st, seg: 64, lump: petals(8, .10) }), RING(.122, .012, 0, .222, 0, 0x857f75, { rough: 1 }),
    oct([[.108, .215], [.100, .24], [.092, .50], [.100, .76], [.108, .78]]), oct([[.10, .485], [.122, .495], [.122, .525], [.10, .535]]),
    // lotus capital under the light chamber
    LATHE([[.10, .765], [.14, .785], [.185, .815], [.205, .845], [.20, .855]], W, { ...st, seg: 64, lump: petals(8, .10) }), oct([[0, .853], [.232, .853], [.238, .862], [.238, .878], [0, .879]]),
    // light chamber with four framed windows
    oct([[.198, .878], [.198, 1.185]]),
    ...range(4).flatMap(i => { const a = i * PI / 2, at = (d, y) => [sin(a) * d, y, cos(a) * d], rot = [0, a, 0], R = .183;
      return [dec('box', at(R, 1.03), 0x1b130c, { s: [.092, .19, .008], rot, em: 0x140802, rough: 1 }), ...[-1, 1].map(k => dec('box', [sin(a) * (R + .004) + cos(a) * .052 * k, 1.03, cos(a) * (R + .004) - sin(a) * .052 * k], 0x8f8a80, { s: [.014, .215, .014], rot, rough: 1 })), ...[-1, 1].map(k => dec('box', at(R + .004, 1.03 + .101 * k), 0x8f8a80, { s: [.118, .014, .014], rot, rough: 1 }))]; }),
    // roof stone: stepped underside, sweeping slopes, a ridge and a curled flower on each corner
    oct([[.20, 1.18], [.235, 1.185], [.235, 1.20], [.30, 1.205], [.352, 1.212], [.352, 1.236], [.285, 1.256], [.205, 1.286], [.13, 1.318], [.10, 1.328], [0, 1.33]]),
    ...range(8).flatMap(i => { const a = i * PI / 4 + PI / 8, P = (r, y) => [sin(a) * r, y, cos(a) * r]; return [TUBE([P(.11, 1.328), P(.205, 1.292), P(.29, 1.262), P(.345, 1.25), P(.36, 1.27)], .0105, 0x8a857b, { rough: 1, seg: 12, rad: 5 }), BALL(.02, .024, .02, ...P(.355, 1.274), 0x8a857b, { rough: 1, seg: 8 })]; }),
    // jewel on top
    LATHE([[.085, 1.325], [.095, 1.338], [.07, 1.352], [.045, 1.36], [.066, 1.378], [.072, 1.40], [.058, 1.428], [.026, 1.452], [.008, 1.468], [0, 1.47]], W, { ...st, seg: 24 })];
}

/** Filled sacks lying down: plump in the middle, pinched at the sewn ends. */
const sagging = (amp, k) => (x, z) => 1 + amp * (sin(x * 17 * k + z * 9) * .5 + sin(z * 23 * k - x * 12 + 2) * .5);
export function riceParts() {
  return [
    hBox(.48, .2, .78, 0, .1, 0),
    dec('pillow', [0, .1, 0], 0xffffff, { s: [.485, .205, .77], pw: [5, 4], lump: sagging(.05, 1), tex: 'sack', relief: 1.2, rough: .9 }),
    // folded and stitched ends
    ...both(e => [RBOX(.43, .016, .045, .006, 0, .1, .372 * e, 0xe6dcc2, { rough: 1, seg: 2 }), ...range(12).map(i => BAR([-.195 + i * .0345, .1095, .366 * e], [-.178 + i * .0345, .1095, .366 * e], .0026, 0xc8402f, { seg: 4 }))])];
}
export function cementParts() {
  const crease = (x, z) => 1 + .03 * sin(x * 31 + z * 14) + .03 * sin(z * 37 - x * 19 + 1) + .02 * sin((x + z) * 60);
  return [
    hBox(.42, .14, .62, 0, .07, 0),
    dec('pillow', [0, .07, 0], 0xffffff, { s: [.425, .145, .60], pw: [7, 7], lump: crease, tex: 'cement', relief: 1.5, rough: .95 }),
    // ends closed with a paper tape and one line of stitches
    ...both(e => [RBOX(.385, .014, .040, .005, 0, .07, .292 * e, 0xe4d7b8, { rough: 1, seg: 2 }), ...range(12).map(i => BAR([-.175 + i * .0305, .0785, .301 * e], [-.158 + i * .0305, .0785, .301 * e], .0022, 0x2f5688, { seg: 4 }))])];
}

/** Three used tyres stacked, hollow in the middle. */
export function tireParts() {
  const H = .22, rub = 0x26272b;
  const one = (i, dx, dz, a) => {
    const y = H * i + H / 2, at = [dx, y, dz], rot = [0, a, 0], wall = e => [[.318, .098], [.298, .107], [.262, .109], [.258, .1055], [.236, .1055], [.232, .109], [.205, .104], [.188, .092], [.183, .075], [.196, .066], [.23, .06]].map(([r, h]) => [r, h * e]);
    return [
      dec('lathe', at, 0xffffff, { pts: [[.3375, -.072], [.3395, -.04], [.3395, .04], [.3375, .072]], tex: 'tread', relief: 6, rough: .95, seg: 48, rot }),
      ...both(e => [dec('lathe', at, rub, { pts: e > 0 ? [[.3375, .072], [.332, .088], ...wall(1)] : [...wall(-1).reverse(), [.332, -.088], [.3375, -.072]], rough: .85, seg: 48, side2: 1 })]),
      dec('lathe', at, 0x17181b, { pts: [[.315, -.07], [.322, 0], [.315, .07]], rough: 1, side2: 1, seg: 32 }),     // inside of the tread
      // shoulder blocks, size marking
      ...range(30).flatMap(k => { const w = k / 30 * PI * 2 + a; return both(e => [dec('box', [dx + sin(w) * .327, y + .084 * e, dz + cos(w) * .327], rub, { s: [.034, .022, .016], rot: [.5 * -e, w, 0], rough: .95 })]); })];
  };
  return [hCyl(.34, .66, 0, .33, 0), ...one(0, 0, 0, 0), ...one(1, .006, -.005, .9), ...one(2, -.005, .004, 2.1),
    ...[[0, .4], [1, 2.6], [2, -1.9]].map(([i, a]) => dec('band', [0, H * i + H / 2, 0], 0xf2c230, { r: .3475, w: .05, a0: a, a1: a + .09, side2: 1, rough: .9, seg: 3 }))];   // chalk marks of the tyre shop
}

/** Upright piano in black polish; the plain wooden back is what the loading camera often sees. */
export function pianoParts() {
  const black = 0x0d0d11, gloss = { rough: .1, metal: .1 }, gold = { metal: .85, rough: .25 }, G = 0xd8b04a, wood = 0xa9794a;
  const side = [[-.3, .03], [.26, .03], [.28, .05], [.28, .62], [.52, .66], [.575, .69], [.58, .72], [.575, .80], [.54, .825], [.36, .835], [.30, .87], [.285, 1.21], [-.3, 1.21]];
  const K = 52, kw = 1.27 / K, x0 = -1.27 / 2 + kw / 2;
  return [
    hBox(1.5, 1.25, .6, 0, .625, 0), hBox(1.5, .1, .28, 0, .72, .44),
    ...both(e => [PROF(side, .05, .725 * e, black, { ...gloss, bevel: .006 })]), RBOX(1.5, .035, .62, .01, 0, 1.2325, -.005, black, gloss), BOX(1.4, 1.15, .40, 0, .61, 0, 0x15151a, { rough: .5 }),
    // front: lower panel, upper panel with a gold line, name
    RBOX(1.38, .52, .03, .008, 0, .34, .225, black, gloss), BOX(1.4, .06, .26, 0, .06, .12, black, gloss), RBOX(1.38, .30, .025, .008, 0, 1.03, .235, black, { ...gloss, rot: [-.06, 0, 0] }),
    ...both(e => [BOX(.005, .22, .004, .64 * e, 1.03, .249, G, { ...gold, rot: [-.06, 0, 0] }), BOX(1.28, .005, .004, 0, 1.03 + .11 * e, .249 - .0066 * e, G, { ...gold, rot: [-.06, 0, 0] })]),
    // key bed, cheek blocks, felt, keys, open fall board with the name
    BOX(1.4, .07, .33, 0, .675, .40, black, gloss), BOX(1.4, .035, .022, 0, .727, .555, black, gloss), ...both(e => [RBOX(.06, .06, .22, .008, .668 * e, .74, .43, black, gloss)]),
    BOX(1.28, .005, .012, 0, .756, .347, 0xa31f2b, { rough: 1 }), BOX(1.28, .03, .19, 0, .72, .44, 0x0b0b0d),
    ...range(K).map(i => BOX(kw * .93, .022, .186, x0 + i * kw, .742, .444, 0xfaf8f0, { rough: .25 })),
    ...range(K - 1).filter(i => ![1, 4].includes(i % 7)).map(i => BOX(kw * .5, .016, .115, x0 + (i + .5) * kw, .760, .410, 0x111114, { rough: .3 })),
    RBOX(1.28, .115, .014, .005, 0, .812, .322, black, { ...gloss, rot: [-.22, 0, 0] }), BOX(.24, .036, .003, 0, .815, .331, 0xffffff, { tex: 'pianoName', rot: [-.22, 0, 0], rough: .3 }),
    // music desk with an open score
    RBOX(.86, .20, .012, .005, 0, .985, .285, 0x17171c, { ...gloss, rot: [-.2, 0, 0] }), RBOX(.88, .012, .04, .004, 0, .889, .318, black, gloss), ...both(e => [BOX(.175, .22, .003, .088 * e, 1.005, .298, 0xffffff, { tex: 'score', rough: .9, rot: [-.2, .12 * -e, 0] })]),
    // turned front legs on toe blocks, castors, pedals
    ...both(e => [dec('lathe', [.66 * e, 0, .50], black, { pts: [[0, .075], [.03, .075], [.034, .10], [.022, .13], [.026, .20], [.036, .42], [.04, .55], [.026, .60], [.038, .62], [.038, .645]], ...gloss, seg: 18 }), RBOX(.085, .05, .36, .012, .66 * e, .05, .39, black, gloss),
      ...[-.24, .51].map(z => CYL(.024, .022, .66 * e, .024, z, G, { axis: 'x', ...gold }))]),
    ...[-.09, 0, .09].map(x => BAR([x, .075, .24], [x, .055, .375], .011, G, { ...gold, r2: .017 })),
    // back: sound board behind wooden posts, with two carrying handles
    BOX(1.36, 1.10, .02, 0, .63, -.215, 0xc99a62, { tex: 'wood', rough: .8 }), ...[-.62, -.31, 0, .31, .62].map(x => BOX(.07, 1.14, .075, x, .62, -.262, wood, { rough: .8 })), ...[.09, 1.15].map(y => BOX(1.4, .09, .08, 0, y, -.26, wood, { rough: .8 })),
    ...both(e => [RBOX(.12, .035, .012, .005, .465 * e, 1.15, -.303, 0x1d1f24, { rough: .7 })])];
}

/** Three-tier wedding cake with roses, piped pearls, garlands and a couple on top. */
export function cakeParts() {
  const cream = 0xfff8ec, ice = { rough: .55 }, rose = [0xf28ca0, 0xf7b3bd, 0xfde0e0], leaf = [];
  const tier = (r, y0, y1) => LATHE([[0, y0], [r - .003, y0], [r, y0 + .006], [r, y1 - .018], [r - .005, y1 - .006], [r - .018, y1], [0, y1]], cream, { ...ice, seg: 44 });
  const pearls = (r, y, n, q) => range(n).map(i => { const a = i / n * PI * 2; return BALL(q, q * .9, q, sin(a) * r, y, cos(a) * r, 0xffffff, { rough: .35, seg: 7 }); });
  const swags = (r, y, n, drop) => range(n).flatMap(i => { const P = (k, h) => { const a = (i + k) / n * PI * 2; return [sin(a) * (r + .004), h, cos(a) * (r + .004)]; }; return [TUBE([P(0, y), P(.25, y - drop * .75), P(.5, y - drop), P(.75, y - drop * .75), P(1, y)], .0042, 0xfbe3c4, { ...ice, seg: 10, rad: 5 }), BALL(.0085, .0085, .006, ...P(0, y), rose[1], { ...ice, seg: 7 })]; });
  /** A rose of three nested ruffled cups, facing direction (tilt, turn). */
  const flower = (x, y, z, s, turn, tilt, c) => {
    leaf.push([x + sin(turn + 1) * s * .9, y, z + cos(turn + 1) * s * .9, turn + 1, .3, s * 1.5], [x + sin(turn - 1.2) * s * .9, y, z + cos(turn - 1.2) * s * .9, turn - 1.2, .3, s * 1.5]);
    return [[1, .55, 5, 0], [.72, .75, 4, 1], [.42, .9, 3, 2]].map(([k, h, n, ci]) => dec('lathe', [x, y, z], c === 2 ? [0xfff6ea, 0xfdeacb, 0xf9d79b][ci] : rose[2 - ci], { pts: [[.05 * s, 0], [k * s * .6, h * s * .12], [k * s * .9, h * s * .5], [k * s, h * s]], lump: a => 1 + .09 * sin(a * n + ci), rot: [tilt, turn, 0], side2: 1, rough: .7, seg: 14 }));
  };
  const out = [
    hCyl(.24, .16, 0, .08, 0), hCyl(.18, .14, 0, .23, 0), hCyl(.12, .12, 0, .36, 0),
    LATHE([[0, 0], [.268, 0], [.272, .004], [.272, .011], [.266, .015], [0, .015]], 0xd9b45a, { metal: .7, rough: .3, seg: 44 }),
    tier(.24, .012, .16), tier(.18, .158, .30), tier(.12, .298, .42),
    // satin ribbons, pearls at the foot of each tier, garlands
    ...[[.2415, .034], [.1815, .18], [.1215, .318]].map(([r, y]) => BAND(r, .02, 0, PI * 2, 0, y, 0, 0xf2a7b5, { rough: .3, seg: 44 })),
    ...pearls(.244, .019, 46, .0085), ...pearls(.184, .165, 36, .0075), ...pearls(.124, .304, 26, .0065), ...swags(.24, .138, 10, .05), ...swags(.18, .28, 8, .042), ...swags(.12, .402, 7, .034)];
  // roses winding down the front and the back, and round the couple
  for (const [a, r, y, s, t, c] of [[.15, .10, .42, .030, .5, 0], [.75, .155, .30, .034, .8, 2], [.28, .150, .302, .030, .9, 1], [1.15, .212, .16, .036, .8, 0], [.72, .212, .16, .030, .9, 2],
    [3.3, .10, .42, .028, .5, 2], [3.75, .155, .30, .034, .8, 0], [3.3, .152, .30, .027, .9, 2], [4.2, .212, .16, .036, .8, 2], [3.8, .214, .16, .029, .9, 0]]) out.push(...flower(sin(a) * r, y, cos(a) * r, s, a, t, c));
  out.push(dec('leaves', [0, 0, 0], 0x5f9a4c, { at: leaf, rough: .8, side2: 1 }),
    // bride and groom
    LATHE([[.030, .42], [.026, .435], [.012, .462], [.011, .478], [.005, .484], [0, .485]], 0xffffff, { ...ice, seg: 16 }), BALL(.009, .010, .009, 0, .493, 0, 0xf3c9a5, { seg: 10 }));
  const bride = out.splice(-2).map(p => ({ ...p, p: [p.p[0] + .02, p.p[1], p.p[2]] }));
  out.push(...bride, BALL(.0105, .009, .0105, .02, .4965, -.002, 0x5a3420, { seg: 10 }), BALL(.004, .026, .012, .02, .478, -.012, 0xffffff, { seg: 8 }),
    BAR([-.02, .42, 0], [-.02, .476, 0], .0085, 0x1c1f28, { r2: .012 }), BALL(.012, .008, .010, -.02, .477, 0, 0x1c1f28, { seg: 10 }), BOX(.006, .02, .003, -.02, .468, .0105, 0xffffff), BALL(.009, .010, .009, -.02, .493, 0, 0xf3c9a5, { seg: 10 }), BALL(.0098, .007, .0098, -.02, .4985, -.001, 0x1d1712, { seg: 10 }));
  return out;
}
