// 🌊 Sea cliffs: a road carved along high cliffs above the open sea, through
// tunnels in the headlands (`tunnel`) with gusts at every exit (`wind`).
// Coastal pines, bare rock, a lighthouse on the point and the kayak club at
// the finish. Field reference: city.js.
export default {
  id: 'cliff', icon: 'waves', tag: '해안 절벽길',

  top: 0x3a8ee6, bot: 0xd8eefc, fog: [110, 600], sun: 2.8, hemi: [0xd6f0ff, 0x7a8a62, 1.0],
  sea: true,

  terrain: { amp: 10, freq: 1 / 55, slopeW: 10, follow: true, base: -8, drop: { side: 1, to: -8, w: 9 }, cols: { a: 0x6f9a4a, b: 0x88a85a, dirt: 0x8a7a60, rock: 0x857c70, wet: 0xb39f72, under: 0x6f8f7c } },

  road: { tex: 'asphalt', tint: 0xfff1e0, shoulder: { kind: 'flat', tex: 'concrete', tint: 0xefe6cf } },

  roadside: { guardrail: { postColor: 0x8d949b } },

  scenery: {
    rocks: { chance: .2, color: 0x857c70 },
    trees: { broadleaf: [0x3f7a3a], conifer: [0x2a5a3a, 0x325f3e, 0x264f34], coniferAbove: -1, chance: .7 },
    shrubs: { kind: 'fern', greens: [0x3f8f3a, 0x55a043], density: .5, atTrees: .4, grass: 0x8a9a52 },
    landmarks: [
      { kind: 'lighthouse', at: .58, side: -1, dist: 26, clear: 12 },
      { kind: 'resort', at: 'finish', dist: 14, clear: 20, name: '절벽 카약 클럽' },
    ],
    mountains: { cols: { foot: 0x4f7a4a, rock: 0x7a7a72, snow: 0xe8eef2 }, far: { height: 120, snowLine: 2 }, near: null },
  },
};
