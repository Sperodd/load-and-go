// 🍵 Tea hills: terraced tea fields on steep green hills in a soft spring rain
// and mist, dark cedars along the ridges, a wooden pavilion and the tea house
// at the top. Steep grades (`steep`) on a rain-wet road. Field reference: city.js.
export default {
  id: 'teahill', icon: 'leaf', tag: '비 내리는 녹차밭',

  top: 0x9fb3b8, bot: 0xd9e2e0, fog: [25, 210], sun: 1.3, hemi: [0xe0ece8, 0x6a8a5a, 1.25],
  rain: true,

  terrain: { amp: 9, freq: 1 / 50, slopeW: 12, follow: true, base: null, cols: { a: 0x5f9a3a, b: 0x7ab048, dirt: 0x7a6a50, rock: 0x6f7268 } },

  road: { tex: 'asphalt', tint: 0xd8dcd8, wet: true, shoulder: { kind: 'flat', tex: 'gravel', tint: 0xdddddd } },

  roadside: { guardrail: { postColor: 0x6b7078 } },

  scenery: {
    rocks: { chance: .03, color: 0x6f7268 },
    props: [{ kind: 'teaRow', chance: .5, far: 6 }],
    teaGreen: 0x4f9a3a,
    trees: { broadleaf: [0x3f7a3a], conifer: [0x24503a, 0x2a5a40, 0x1f4a34], coniferAbove: .1, chance: .6 },
    landmarks: [
      { kind: 'pavilion', at: .45, side: 1, dist: 18, clear: 10 },
      { kind: 'temple', at: 'finish', dist: 16, clear: 18, name: '보향 다원' },
    ],
    mountains: { cols: { foot: 0x4f7a52, rock: 0x6a7a6a, snow: 0xe8eeec }, far: { height: 200, snowLine: 2 }, near: { height: 90, snowLine: 2 } },
  },
};
