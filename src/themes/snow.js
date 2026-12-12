// ❄ Snow: snowy mountains with falling snow, snowbanks, guardrails and
// delineator posts, snow-capped conifers and white-roofed cabins.
// Visual only: the slippery road is the `snow` MECHANIC (src/mechanics/snow.js).
// Field reference: city.js.
export default {
  id: 'snow', icon: 'snowflake', tag: '눈길',

  top: 0x8fa9c2, bot: 0xe6ecf2, fog: [40, 300], sun: 1.7, hemi: [0xe8f0ff, 0xb9c4d2, 1.25],
  snow: true,

  terrain: { amp: 9, freq: 1 / 50, slopeW: 12, follow: true, base: null, cols: { a: 0xf1f4f9, b: 0xe3e9f1, dirt: 0xd6dbe2, rock: 0x7d828a } },

  road: { tex: 'asphaltSnow', tint: 0xf2f4f8, shoulder: { kind: 'snowbank' }, roughTex: 'snowRough' },

  roadside: { guardrail: { postColor: 0x6b7078 }, delineators: true },

  scenery: {
    rocks: { chance: .07, color: 0x7f858e },
    trees: { broadleaf: [0x2d5a3e, 0x274f37, 0x335f45], conifer: [0x2d5a3e, 0x274f37, 0x335f45], coniferAbove: -1, snowCaps: true },
    landmarks: [
      { kind: 'chapel', snow: true, at: .36, side: 1, dist: 20, size: [10, 17, -.5] },
      { kind: 'villa', at: 'finish', dist: 12, size: [17, 16, 1] },
    ],
    sets: [
      { kind: 'logCabin', every: 34, near: 5, far: 26 },
      { kind: 'icePond', every: 95, near: 4, far: 20 },
      { kind: 'snowman', every: 46, near: 2.4, far: 7 },
      { kind: 'logPile', every: 44, near: 2.6, far: 10, face: 'along' },
      { kind: 'deer', every: 52, near: 6, far: 22, face: 'any' },
      { kind: 'sled', every: 70, near: 2.4, far: 8 },
    ],
    mountains: { cols: { foot: 0x9aa7b4, rock: 0x7e8794, snow: 0xf6f9fc }, far: { height: 210, snowLine: .3 }, near: { height: 110, snowLine: .25 } },
  },
};
