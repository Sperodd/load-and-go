// 🏗 Construction: a new town being built on bare earth. Tower cranes turning
// overhead, concrete frames in green safety net, stacks of drain pipes and
// cones, young street trees. The road works (`works` mechanic) and steel deck
// plates (`plates`) belong to the map. Field reference: city.js.
export default {
  id: 'construction', icon: 'crane', tag: '신도시 공사장',

  top: 0x8fb8e0, bot: 0xeee2cc, fog: [80, 420], sun: 2.6, sunColor: 0xfff0dc, hemi: [0xe8eef8, 0x9a8a68, 1.0],

  terrain: { amp: 1.2, freq: 1 / 40, slopeW: 8, follow: false, base: 0, cols: { a: 0xa08a68, b: 0xb39d78, dirt: 0x8a7458, rock: 0x8a8070 } },

  road: { tex: 'asphalt', tint: 0xf0ece6, shoulder: { kind: 'flat', tex: 'concrete', tint: 0xe6e2da } },

  roadside: { lamps: true },

  scenery: {
    rocks: { chance: .05, color: 0x9a8a72 },
    props: [{ kind: 'pipes', chance: .05, far: 10 }, { kind: 'cone', chance: .06, near: 14 }],
    trees: { broadleaf: [0x6aa548, 0x7ab452], conifer: [0x2f6b3c], coniferAbove: 1, chance: .3 },
    landmarks: [
      { kind: 'batchPlant', at: .34, side: 1, dist: 18, size: [27, 15] },
      { kind: 'crane', at: .15, side: 1, dist: 30, clear: 12, h: 44, phase: 0 },
      { kind: 'siteFrame', at: .2, side: 1, dist: 18, clear: 14, floors: 7 },
      { kind: 'crane', at: .48, side: -1, dist: 34, clear: 12, h: 50, phase: 2 },
      { kind: 'siteFrame', at: .55, side: -1, dist: 20, clear: 14, floors: 9 },
      { kind: 'tower', at: .78, side: 1, dist: 30, clear: 16, h: 60, name: '신도시 센트럴' },
      { kind: 'crane', at: .9, side: -1, dist: 28, clear: 12, h: 38, phase: 4 },
      { kind: 'siteFrame', at: 'finish', dist: 16, clear: 16, floors: 5 },
    ],
    sets: [
      { kind: 'siteOffice', every: 110, near: 4, far: 12 },
      { kind: 'excavator', every: 62, near: 4, far: 16, face: 'any' },
      { kind: 'dumper', every: 66, near: 3.5, far: 10, face: 'along' },
      { kind: 'dozer', every: 95, near: 5, far: 18, face: 'any' },
      { kind: 'materials', every: 48, near: 3, far: 14 },
      { kind: 'mound', every: 40, near: 5, far: 26, face: 'any' },
      { kind: 'toilets', every: 150, near: 3.5, far: 8 },
      { kind: 'lightMast', every: 80, near: 3, far: 7 },
      { kind: 'hoarding', run: true, side: 1, dist: 2.2, at: [.24, .31] },
      { kind: 'hoarding', run: true, side: -1, dist: 2.2, at: [.36, .52] },
      { kind: 'hoarding', run: true, side: 1, dist: 2.2, at: [.66, .78] },
    ],
    mountains: { cols: { foot: 0x6f8a5a, rock: 0x7a7a72, snow: 0xf4f7fb }, far: { height: 180, snowLine: .7 }, near: null },
  },
};
