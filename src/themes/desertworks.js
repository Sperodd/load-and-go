// 🛢 Desert plant: the desert of map 11, but a gas plant is being built in it —
// storage tanks with a burning flare stack, tower cranes, pipe stacks and
// cones, and long stretches of steel deck plates (`plates` mechanic).
// Built on the desert theme; only what differs is listed. Field reference: city.js.
import desert from './desert.js';

export default {
  ...desert,
  id: 'desertworks', icon: 'cylinder', tag: '사막 플랜트',

  top: 0x5a9ad8, bot: 0xf0d2a0, fog: [90, 520],

  scenery: {
    ...desert.scenery,
    props: [{ kind: 'pipes', chance: .05, far: 10 }, { kind: 'cone', chance: .05, near: 14 }, { kind: 'cactus', chance: .06 }, { kind: 'spire', chance: .03, far: 30 }],
    trees: { ...desert.scenery.trees, chance: .04 },
    landmarks: [
      { kind: 'tanks', at: .3, side: 1, dist: 30, clear: 28 },
      { kind: 'crane', at: .5, side: -1, dist: 26, clear: 12, h: 40, phase: 1 },
      { kind: 'tanks', at: .75, side: -1, dist: 36, clear: 28 },
      { kind: 'crane', at: .85, side: 1, dist: 24, clear: 12, h: 46, phase: 3 },
      { kind: 'siteFrame', at: 'finish', dist: 16, clear: 16, floors: 4 },
    ],
  },
};
