// 헬륨 가스통: a small pastel balloon-gas cylinder. Rugged, but it rolls once it falls over.
import { CY, BALL, B, deco, rep, SOUND } from '../itemKit.mjs';
const TANK = 0x9fd8e8, BAND = 0xffffff, STEEL = { metal: .85, rough: .25 };
export default {
  name: '헬륨 가스통', art: 'helium-tank', mass: 35, value: 200000, str: 2500, sound: SOUND.metal,
  parts: [
    CY(.12, .9, 0, .45, 0, TANK, { rough: .35 }),
    ...deco([
      BALL(.12, .06, .12, 0, .9, 0, TANK, { rough: .35 }),                       // shoulder
      CY(.03, .06, 0, .98, 0, 0x9aa3ad, STEEL), CY(.018, .05, .04, 1.0, 0, 0x9aa3ad, { ...STEEL, axis: 'x' }),   // valve and nozzle
      CY(.035, .015, 0, 1.02, 0, 0xe5533d),                                       // valve knob
      CY(.122, .12, 0, .55, 0, BAND),                                             // label band
      ...rep(3, i => { const a = (i - 1) * 25 * Math.PI / 180; return BALL(.025, .03, .006, Math.sin(a) * .123, .56 + (i % 2) * .02, Math.cos(a) * .123, [0xf27aa8, 0xffcf4d, 0x7fd1ae][i], { rot: [0, (i - 1) * 25, 0] }); }),   // printed balloons
      CY(.125, .03, 0, .015, 0, 0x6b7482, STEEL),                                 // foot ring
    ]),
  ],
};
