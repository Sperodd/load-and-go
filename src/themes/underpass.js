// 🌁 Underpass: a grey, hazy business district crossed by elevated expressways.
// Glass towers, ginkgo trees and low concrete underpasses (the `tunnel` mechanic)
// with the client's data centre at the finish. Field reference: city.js.
export default {
  id: 'underpass', icon: 'building-2', tag: '고가도로 도심',

  top: 0x8fb0cc, bot: 0xdfe6ea, fog: [70, 380], sun: 2.2, sunColor: 0xfff4e6, hemi: [0xdde8f0, 0x707468, 1.05],

  terrain: { amp: .2, freq: 1 / 30, slopeW: 6, follow: false, base: 0, cols: { a: 0x7d9468, b: 0x92a676, dirt: 0x8a8070, rock: 0x8a8578 } },

  road: { tex: 'asphalt', tint: 0xe8e8e8, shoulder: { kind: 'sidewalk', tint: 0xcfd2d6 } },

  roadside: { lamps: true },

  scenery: {
    blocks: { chance: .55, style: 'glass', tall: 2.2, colors: [0xc9d6e3] },
    rocks: { chance: .02, color: 0x8a857a },
    trees: { broadleaf: [0xa9c23a, 0xbccf4a, 0x93b43c, 0x86a83a], conifer: [0x2f6b3c], coniferAbove: 1 },
    shrubs: { kind: 'bush', greens: [0x4f8f3a, 0x5f9c45], density: .4, atTrees: .5 },
    landmarks: [
      { kind: 'overpass', at: .22, side: 1, dist: 38, size: [320, 17] },
      { kind: 'overpass', at: .72, side: -1, dist: 48, size: [320, 17] },
      { kind: 'tower', at: .46, side: -1, dist: 26, clear: 16, h: 84, w: 20, d: 18, name: '미래 타워' },
      { kind: 'datacenter', at: 'finish', dist: 16, clear: 18 },
    ],
    mountains: { cols: { foot: 0x7a8494, rock: 0x8a909a, snow: 0xeef2f6 }, far: { height: 150, snowLine: 2 }, near: null },
  },
};
