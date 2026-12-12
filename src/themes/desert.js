// 🏜 Desert: sand under a hard sun, red rock spires and mesas, saguaro cacti,
// a few oasis palms and the domed resort at the finish. The sand swells across
// the road are the `dunes` mechanic. Field reference: city.js.
export default {
  id: 'desert', icon: 'dunes', tag: '사막 오아시스',

  top: 0x3f8fe0, bot: 0xf6dfb0, fog: [120, 600], sun: 3.1, sunColor: 0xfff0d0, hemi: [0xffe8c8, 0xc89a60, 1.1],

  terrain: { amp: 4, freq: 1 / 45, slopeW: 10, follow: false, base: 0, cols: { a: 0xe6c487, b: 0xd9b170, dirt: 0xd8b47a, rock: 0xb07a50 } },

  road: { tex: 'asphalt', tint: 0xf2e2c8, shoulder: { kind: 'flat', tex: 'gravel', tint: 0xf0d8a8 } },

  roadside: { delineators: true },

  scenery: {
    rocks: { chance: .1, color: 0xb8784a },
    props: [{ kind: 'cactus', chance: .14 }, { kind: 'spire', chance: .05, far: 25 }],
    trees: { palm: true, greens: [0x5f9a3a, 0x6aa040, 0x4f8a34], clump: .5, chance: .12 },
    shrubs: { kind: 'bush', greens: [0x9a9a5a, 0xa8a060], density: .2, atTrees: .3, grass: 0xc8b070 },
    spireColor: 0xb8724a,
    landmarks: [
      { kind: 'oasis', at: .16, side: -1, dist: 18, size: [26, 26] },
      { kind: 'rockArch', at: .42, side: 1, dist: 24, size: [25, 10] },
      { kind: 'desertFort', at: .7, side: -1, dist: 16, size: [30, 22, -5.5] },
      { kind: 'resort', at: 'finish', dist: 14, clear: 20 },
    ],
    sets: [
      { kind: 'mudHouse', every: 70, near: 5, far: 22 },
      { kind: 'tent', every: 64, near: 4, far: 18 },
      { kind: 'camels', every: 78, near: 4, far: 16 },
      { kind: 'ruins', every: 120, near: 5, far: 24 },
      { kind: 'stall', every: 110, near: 3, far: 6 },
      { kind: 'well', every: 130, near: 3, far: 9 },
      { kind: 'deadTree', every: 55, near: 3, far: 20, face: 'any' },
    ],
    mountains: { cols: { foot: 0xd09a62, rock: 0xb06a40, snow: 0xf2d8b0 }, far: { height: 140, snowLine: 2 }, near: { height: 55, snowLine: 2 } },
  },
};
