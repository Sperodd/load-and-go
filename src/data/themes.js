// Environment presets per course theme.
//   sky/fog/light   : top, bot, fog [near, far], sun, hemi [sky, ground, intensity]
//   road            : style ('city' sidewalks | 'rural' gravel | 'coast' concrete + guardrail | 'snow' snowbanks),
//                     asphalt texture key and tint
//   terrain         : amp  hill noise height (m) · freq  noise frequency (1/m)
//                     slopeW  embankment width beyond the shoulder (m) · follow  terrain follows road height
//                     base  far-field height (null = mean road height) · cols  vertex colour palette
export const THEMES = {
  city: {
    top: 0x4f9cf0, bot: 0xd5ebff, fog: [90, 480], sun: 2.6, hemi: [0xcfe6ff, 0x6f8a52, .95],
    road: { style: 'city', tex: 'asphalt', tint: 0xfff1e0 },
    terrain: { amp: .25, freq: 1 / 30, slopeW: 6, follow: false, base: 0, cols: { a: 0x6f9e4f, b: 0x8bb35e, dirt: 0x8c7b5c, rock: 0x8a8578 } },
  },
  hill: {
    top: 0x5aa8f5, bot: 0xeaf4ff, fog: [100, 520], sun: 2.7, hemi: [0xd8ecff, 0x748f4a, .95],
    road: { style: 'rural', tex: 'asphalt', tint: 0xfff1e0 },
    terrain: { amp: 7, freq: 1 / 60, slopeW: 14, follow: true, base: null, cols: { a: 0x79a64a, b: 0x9dbf5c, dirt: 0x9a8461, rock: 0x8b8272 } },
  },
  coast: {
    top: 0x2f8fe6, bot: 0xd9f1ff, fog: [110, 560], sun: 2.9, hemi: [0xd6f0ff, 0xc8b27a, 1.0], sea: true,
    road: { style: 'coast', tex: 'asphalt', tint: 0xfff1e0 },
    terrain: { amp: .5, freq: 1 / 25, slopeW: 18, follow: false, base: -2.6, cols: { a: 0xe3cf98, b: 0xd8c286, dirt: 0xcbb98d, rock: 0x9a9384, wet: 0xb39f72, under: 0x6f8f7c } },
  },
  snow: {
    top: 0x8fa9c2, bot: 0xe6ecf2, fog: [40, 300], sun: 1.7, hemi: [0xe8f0ff, 0xb9c4d2, 1.25], snow: true,
    road: { style: 'snow', tex: 'asphaltSnow', tint: 0xf2f4f8 },
    terrain: { amp: 9, freq: 1 / 50, slopeW: 12, follow: true, base: null, cols: { a: 0xf1f4f9, b: 0xe3e9f1, dirt: 0xd6dbe2, rock: 0x7d828a } },
  },
};
