// 🚸 Crosswalk: zebra stripes, stop lines and signs. Decoration only — the truck
// does not slow down or stop, so it never counts as a map's mechanic.
//   contract: crosswalks: [frac, ...]   (start of the 4 m crossing)

export const CROSS_LEN = 4;         // crossing length along the road (m)

export default {
  id: 'crosswalk', key: 'crosswalks', name: '횡단보도', icon: 'crosswalk', gameplay: false,

  parse: (raw, L) => raw.map(f => f * L),

  markingCuts(list) {
    return {
      centre: list.map(c => [c - 2.6, c + CROSS_LEN + 2.6]),
      edge: list.map(c => [c - .2, c + CROSS_LEN + .2]),
    };
  },

  /** Zebra bars run along the road, plus a stop line on each side. */
  buildRoad(list, { add, buildStrip, R, DECAL, whiteM }) {
    for (const cw of list) {
      for (let o = -R + .35; o + .45 <= R - .3; o += .9) add(buildStrip([{ o, dy: DECAL, u: 0 }, { o: o + .45, dy: DECAL, u: 1 }], cw, cw + CROSS_LEN, { ds: 1, vScale: 2 }), whiteM);
      add(buildStrip([{ o: -R + .3, dy: DECAL, u: 0 }, { o: -.25, dy: DECAL, u: 1 }], cw - 2.4, cw - 2.0, { ds: .4 }), whiteM);                    // our lane
      add(buildStrip([{ o: .25, dy: DECAL, u: 0 }, { o: R - .3, dy: DECAL, u: 1 }], cw + CROSS_LEN + 2.0, cw + CROSS_LEN + 2.4, { ds: .4 }), whiteM); // oncoming
    }
  },

  /** Signs on both sides, facing approaching traffic. */
  buildRoadside(list, { sign }) {
    for (const cw of list) for (const side of [-1, 1]) {
      const g = sign(cw + (side < 0 ? -.3 : CROSS_LEN + .3), side, 'crossSign', .7, .7);
      if (side > 0) g.rotation.y += Math.PI;
    }
  },
};
