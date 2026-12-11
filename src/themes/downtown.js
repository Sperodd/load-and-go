// 🌇 Downtown at sunset: the old café street of map 5. Golden-hour light,
// cherry blossom trees, brick shop houses with striped awnings, cast-iron
// lamps and pennants across the road, with a Ferris wheel and a clock tower
// on the skyline and the client's café at the finish. Field reference: city.js.
const BLOSSOM = [0xf7b6c8, 0xf3a2bb, 0xfbcadb, 0xee93ae, 0xf9d6e2];

export default {
  id: 'downtown', icon: 'sunset', tag: '노을 카페거리',

  top: 0x3b5cc4, bot: 0xffc48e, fog: [85, 440], sun: 2.4, sunColor: 0xffb877, hemi: [0xffd3a8, 0x8a6a52, 1.0],

  terrain: { amp: .2, freq: 1 / 30, slopeW: 6, follow: false, base: 0, cols: { a: 0x86a052, b: 0x9cae5e, dirt: 0x9a7f62, rock: 0x8a8578 } },

  road: { tex: 'asphalt', tint: 0xf6e4d4, shoulder: { kind: 'sidewalk', tint: 0xf0b89a } },   // warm brick-red pavers

  roadside: { lamps: { style: 'classic' }, bunting: { every: 34, colors: [0xe85d5d, 0xf2b33d, 0x4fb3d9, 0x7cc66b, 0xfff3e0, 0xb57ce0] } },

  scenery: {
    blocks: { chance: .5, style: 'shops', maxH: 13, colors: [0xb5654a, 0xc9876a, 0xe9d4b4, 0xd8b48a, 0xa45a48, 0xf0e2c8], awnings: [0xd9473f, 0x2f7a5a, 0x2c5d9e, 0xe08a2e, 0x7a3e8e] },
    rocks: { chance: .03, color: 0x8a857a },
    trees: { broadleaf: BLOSSOM, conifer: [0x2f6b3c], coniferAbove: 1 },
    shrubs: { kind: 'bush', greens: [0x5f9c45, 0x4f8f3a, 0xe58fb0], density: .5, atTrees: .6 },
    landmarks: [
      { kind: 'ferris', at: .5, side: 1, dist: 95, clear: 30 },
      { kind: 'clocktower', at: .3, side: -1, dist: 40, clear: 9 },
      { kind: 'cafe', at: 'finish', dist: 14, clear: 12 },   // terrace reaches ~9 m in front of the building,
    ],
    mountains: { cols: { foot: 0x6a6a7e, rock: 0x8a7f8f, snow: 0xf7e7e0 }, far: { height: 170, snowLine: 2 }, near: null },
  },
};