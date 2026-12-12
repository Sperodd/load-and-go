// ⛰ Hill: rolling green countryside, gravel shoulders, scattered farmhouses
// and a mix of broadleaf trees and conifers. Field reference: city.js.
export default {
  id: 'hill', icon: 'mountain', tag: '언덕길',

  top: 0x5aa8f5, bot: 0xeaf4ff, fog: [100, 520], sun: 2.7, hemi: [0xd8ecff, 0x748f4a, .95],

  terrain: { amp: 7, freq: 1 / 60, slopeW: 14, follow: true, base: null, cols: { a: 0x79a64a, b: 0x9dbf5c, dirt: 0x9a8461, rock: 0x8b8272 } },

  road: { tex: 'asphalt', tint: 0xfff1e0, shoulder: { kind: 'flat', tex: 'gravel', tint: 0xffffff } },

  roadside: {},

  scenery: {
    rocks: { chance: .07, color: 0x8a857a },
    trees: { broadleaf: [0x4c9a3e, 0x5fae48, 0x3f8a33, 0x77b84a, 0x4b8f5a], conifer: [0x2f6b3c, 0x3a7a42, 0x285e36], coniferAbove: .62 },
    shrubs: { kind: 'bush', greens: [0x5a9640, 0x6aa548, 0x4a8638, 0x7aa84a], density: .9, atTrees: .6 },
    landmarks: [
      { kind: 'windmill', at: .3, side: 1, dist: 30, size: [9, 9] },
      { kind: 'chapel', at: .62, side: 1, dist: 18, size: [9, 17, -.5] },
      { kind: 'newlyHome', at: 'finish', dist: 10, size: [12, 13, 1] },
    ],
    sets: [
      { kind: 'cottage', every: 24, near: 5, far: 34 },
      { kind: 'sheepPen', every: 85, near: 3.5, far: 14 },
      { kind: 'flowerField', every: 46, near: 2.6, far: 12 },
      { kind: 'vegField', every: 70, near: 3, far: 18 },
      { kind: 'picnic', every: 80, near: 2.6, far: 8 },
      { kind: 'woodFence', run: true, side: -1, dist: 2.1, at: [.14, .3] },
      { kind: 'woodFence', run: true, side: 1, dist: 2.1, at: [.4, .55] },
      { kind: 'woodFence', run: true, side: -1, dist: 2.1, at: [.7, .86] },
    ],
    mountains: { cols: { foot: 0x3f7f3e, rock: 0x6f756c, snow: 0xf4f7fb }, far: { height: 210, snowLine: .55 }, near: { height: 70, snowLine: 2 } },
  },
};
