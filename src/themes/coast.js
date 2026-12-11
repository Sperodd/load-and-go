// 🌊 Coast: sandy shore beside the sea, concrete shoulders with guardrails,
// palm groves with ferns and beach grass, and lots of rocks. Field reference: city.js.
export default {
  id: 'coast', icon: 'waves', tag: '해안도로',

  top: 0x2f8fe6, bot: 0xd9f1ff, fog: [110, 560], sun: 2.9, hemi: [0xd6f0ff, 0xc8b27a, 1.0],
  sea: true,

  terrain: { amp: .5, freq: 1 / 25, slopeW: 18, follow: false, base: -2.6, cols: { a: 0xe3cf98, b: 0xd8c286, dirt: 0xcbb98d, rock: 0x9a9384, wet: 0xb39f72, under: 0x6f8f7c } },

  road: { tex: 'asphalt', tint: 0xfff1e0, shoulder: { kind: 'flat', tex: 'concrete', tint: 0xefe6cf } },

  roadside: { guardrail: { postColor: 0x8d949b } },

  scenery: {
    rocks: { chance: .3, color: 0x9a938a },
    trees: { palm: true, greens: [0x3f9a3a, 0x58ad45, 0x4c8f34, 0x5f9e3a], clump: .45 },
    shrubs: { kind: 'fern', greens: [0x3f8f3a, 0x55a043, 0x6aa63f], density: .9, atTrees: .7, grass: 0x9aa552 },
    mountains: { cols: { foot: 0x5d8a5a, rock: 0x8a8274, snow: 0xe8eef2 }, far: { height: 120, snowLine: .55 }, near: null },
  },
};
