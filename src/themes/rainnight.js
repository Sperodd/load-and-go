// 🌧 Rainy night: a downtown street at night in the rain. Neon towers and lit
// glass, glossy wet asphalt reflecting the lamps, pools of lamplight and the
// truck's headlights; the aquarium shop glows at the finish. Puddles are the
// `rain` mechanic. Field reference: city.js.
export default {
  id: 'rainnight', icon: 'cloud-rain', tag: '비 오는 밤거리',

  top: 0x0b1226, bot: 0x26304a, fog: [30, 260],
  // moonlight: the directional light, cool and soft, from high on the moon's side; a dim blue sky fill
  // keeps the truck and its cargo readable without turning the night into day
  sun: 1.05, sunColor: 0xaebfe6, hemi: [0x7084b4, 0x2a2e38, 1.15],
  // moon in the sky: el/az in degrees (az from the course heading, + = right), size = angular radius,
  // lightEl = elevation the moonlight comes from (high, so the street is not lost in building shadow)
  moon: { el: 17, az: 22, size: 1.3, lightEl: 58, color: 0xf3efe2 },
  rain: true, night: true,

  terrain: { amp: .2, freq: 1 / 30, slopeW: 6, follow: false, base: 0, cols: { a: 0x3a4a38, b: 0x46543f, dirt: 0x4a4640, rock: 0x55524c } },

  road: { tex: 'asphalt', tint: 0x9aa0aa, wet: true, shoulder: { kind: 'sidewalk', tint: 0x8a8f98 } },

  roadside: { lamps: { start: true } },   // start: a bright lamp over the loading spot, so the cargo is easy to see

  scenery: {
    blocks: { chance: .6, style: 'neon', tall: 1.5, colors: [0x3a4050] },
    rocks: { chance: .01, color: 0x55524c },
    trees: { broadleaf: [0x2f5a32, 0x284e2c, 0x35623a], conifer: [0x1f3f2a], coniferAbove: 1, chance: .35 },
    landmarks: [
      { kind: 'neonTower', at: .4, side: 1, dist: 22, clear: 12, h: 42, seed: 11 },
      { kind: 'aquarium', at: 'finish', dist: 14, clear: 14 },
    ],
    mountains: { cols: { foot: 0x1d2333, rock: 0x252c3e, snow: 0x3a4258 }, far: { height: 120, snowLine: 2 }, near: null },
  },
};
