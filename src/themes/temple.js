// 🍁 Temple: an autumn mountain pass up to a temple. Red and gold maples among
// dark pines, rock outcrops, stone lanterns by the road, a stone pagoda and the
// temple hall at the top (steep grades: the `steep` mechanic). Field reference: city.js.
export default {
  id: 'temple', icon: 'maple-leaf', tag: '단풍 산사길',

  top: 0x5c9ee8, bot: 0xf2e6d0, fog: [80, 460], sun: 2.6, sunColor: 0xffe8c8, hemi: [0xe8eeff, 0x8a6a40, 1.0],

  terrain: { amp: 11, freq: 1 / 55, slopeW: 12, follow: true, base: null, cols: { a: 0x8a8a3a, b: 0xa07a38, dirt: 0x8a6a48, rock: 0x7d7468 } },

  road: { tex: 'asphalt', tint: 0xf2e8dc, shoulder: { kind: 'flat', tex: 'gravel', tint: 0xffffff } },

  roadside: { guardrail: { postColor: 0x6b5a48 } },

  scenery: {
    rocks: { chance: .12, color: 0x8a8478 },
    props: [{ kind: 'stoneLantern', chance: .04, near: 10 }],
    trees: { broadleaf: [0xd8402a, 0xe86a2a, 0xf2a62a, 0xc93024, 0xe8c23a], conifer: [0x2d5a3e, 0x274f37, 0x335f45], coniferAbove: .6 },
    shrubs: { kind: 'bush', greens: [0xc8602a, 0xb8862e, 0x6a8a3a], density: .7, atTrees: .5 },
    landmarks: [
      { kind: 'pagoda', at: .55, side: 1, dist: 16, clear: 10 },
      { kind: 'temple', at: 'finish', dist: 16, clear: 18, name: '단풍사' },
    ],
    mountains: { cols: { foot: 0x9a5a30, rock: 0x7d7468, snow: 0xf4f7fb }, far: { height: 260, snowLine: 2 }, near: { height: 120, snowLine: 2 } },
  },
};
