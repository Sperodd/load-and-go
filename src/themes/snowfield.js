// 🌨 Snow plateau: a wide, open snowfield in a blizzard. Wind turbines turning
// on the ridge, wooden snow fences, snow-capped firs, guardrails and the ski
// lodge at the finish. Nothing stops the crosswind here (`wind` mechanic on a
// `snow` road). Field reference: city.js.
export default {
  id: 'snowfield', icon: 'cloud-snow', tag: '눈보라 고원',

  top: 0xa9b9c9, bot: 0xeef2f6, fog: [35, 260], sun: 1.5, hemi: [0xf0f4ff, 0xc8d0dc, 1.3],
  snow: true,

  terrain: { amp: 3, freq: 1 / 80, slopeW: 10, follow: true, base: null, cols: { a: 0xf3f6fa, b: 0xe6ecf3, dirt: 0xd8dee6, rock: 0x8a909a } },

  road: { tex: 'asphaltSnow', tint: 0xf2f4f8, shoulder: { kind: 'snowbank' }, roughTex: 'snowRough' },

  roadside: { guardrail: { postColor: 0x6b7078 }, delineators: true },

  scenery: {
    rocks: { chance: .03, color: 0x8a909a },
    props: [{ kind: 'snowfence', chance: .1, near: 30 }],
    trees: { broadleaf: [0x2d5a3e], conifer: [0x2d5a3e, 0x274f37, 0x335f45], coniferAbove: -1, snowCaps: true, chance: .35 },
    landmarks: [
      { kind: 'skiLift', at: .2, side: -1, dist: 24, size: [160, 9] },
      { kind: 'skiLift', at: .72, side: 1, dist: 30, len: 125, size: [135, 9] },
      { kind: 'turbine', at: .12, side: 1, dist: 70, clear: 14, phase: 0 },
      { kind: 'turbine', at: .3, side: 1, dist: 95, clear: 14, phase: 1 },
      { kind: 'turbine', at: .45, side: -1, dist: 80, clear: 14, phase: 2 },
      { kind: 'turbine', at: .62, side: 1, dist: 75, clear: 14, phase: 3 },
      { kind: 'turbine', at: .8, side: -1, dist: 90, clear: 14, phase: 4 },
      { kind: 'lodge', at: 'finish', dist: 14, clear: 16 },
    ],
    sets: [
      { kind: 'logCabin', every: 95, near: 6, far: 24 },
      { kind: 'igloo', every: 88, near: 4, far: 16 },
      { kind: 'snowcat', every: 105, near: 4, far: 14, face: 'any' },
      { kind: 'skiRack', every: 72, near: 2.4, far: 6 },
      { kind: 'slalom', every: 15, near: 5, far: 18 },
      { kind: 'iceSpikes', every: 48, near: 5, far: 30, face: 'any' },
      { kind: 'snowman', every: 90, near: 2.4, far: 7 },
      { kind: 'weather', every: 150, near: 3, far: 9 },
      { kind: 'sled', every: 110, near: 2.4, far: 8 },
    ],
    mountains: { cols: { foot: 0xb8c4d0, rock: 0x8a94a0, snow: 0xf6f9fc }, far: { height: 200, snowLine: .2 }, near: { height: 70, snowLine: .1 } },
  },
};
