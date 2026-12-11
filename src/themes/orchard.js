// 🍎 Orchard: golden late-summer farmland with apple orchards, white silage
// bales in the fields, a red barn and a small country station on the railway
// that the road keeps crossing (the `rail` mechanic). Field reference: city.js.
export default {
  id: 'orchard', icon: 'apple', tag: '기찻길 과수원',

  top: 0x4f9ce8, bot: 0xf4ecd2, fog: [100, 520], sun: 2.8, sunColor: 0xfff0d0, hemi: [0xe8f0ff, 0x8a9a4a, 1.0],

  terrain: { amp: 1.6, freq: 1 / 70, slopeW: 10, follow: false, base: 0, cols: { a: 0x9ab44a, b: 0xc2c25a, dirt: 0x9a8461, rock: 0x8b8272 } },

  road: { tex: 'asphalt', tint: 0xf6ecdc, shoulder: { kind: 'flat', tex: 'gravel', tint: 0xffffff } },

  roadside: { delineators: true },

  scenery: {
    houses: { chance: .05, walls: [0xf4ead5, 0xffffff, 0xe9d3b5], roofs: [0x2f6fb5, 0xc9452c, 0xe08a2e, 0x3a8a5a] },
    rocks: { chance: .02, color: 0x8a857a },
    props: [{ kind: 'bale', chance: .14, far: 14 }],
    trees: { broadleaf: [0x4f9a3c, 0x5fae48, 0x478f36], conifer: [0x2f6b3c, 0x3a7a42], coniferAbove: .93, fruit: [0xd8262e, 0xe8452c, 0xc81e2a, 0xf29a1a] },
    shrubs: { kind: 'bush', greens: [0x6aa548, 0x7aa84a, 0x5a9640], density: .5, atTrees: .4 },
    landmarks: [
      { kind: 'station', at: .3, side: 1, dist: 14, clear: 16, name: '사과골역' },
      { kind: 'barn', at: .62, side: -1, dist: 22, clear: 14 },
      { kind: 'barn', at: 'finish', dist: 12, clear: 14 },
    ],
    mountains: { cols: { foot: 0x4f8a42, rock: 0x6f756c, snow: 0xf4f7fb }, far: { height: 170, snowLine: 2 }, near: { height: 60, snowLine: 2 } },
  },
};
