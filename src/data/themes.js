// Environment presets per course theme (sky, fog, light, ground colours).
export const THEMES = {
  city: { top: 0x4f9cf0, bot: 0xd5ebff, ground: 0x7dae62, shoulder: 0x9a9a92, fog: [90, 480], sun: 2.6, hemi: [0xcfe6ff, 0x6f8a52, .95], edgeY: 0, groundY: -.12, road: 0xffffff },
  hill: { top: 0x5aa8f5, bot: 0xeaf4ff, ground: 0x8bbd5a, shoulder: 0xa3926e, fog: [100, 520], sun: 2.7, hemi: [0xd8ecff, 0x748f4a, .95], edgeY: 0, groundY: -.12, road: 0xffffff },
  coast: { top: 0x2f8fe6, bot: 0xd9f1ff, ground: 0xe6d29b, shoulder: 0xcdb98a, fog: [110, 560], sun: 2.9, hemi: [0xd6f0ff, 0xc8b27a, 1.0], edgeY: -2.6, groundY: -3.2, road: 0xffffff, sea: true },
  snow: { top: 0x8fa9c2, bot: 0xe6ecf2, ground: 0xf3f6fa, shoulder: 0xdfe5ec, fog: [40, 300], sun: 1.7, hemi: [0xe8f0ff, 0xb9c4d2, 1.25], edgeY: 0, groundY: -.12, road: 0xd2d8de, snow: true },
};
