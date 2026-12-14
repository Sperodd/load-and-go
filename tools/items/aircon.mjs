// 스탠드 에어컨: tall, narrow and expensive. Stood up it tips at the first jolt; laid down it takes up the floor.
import { B, RBOX, deco, rep, SOUND } from '../itemKit.mjs';
const BODY = 0xf5f6f4, PANEL = 0xe6e9ec;
export default {
  name: '스탠드 에어컨', art: 'standing-ac', mass: 40, value: 1800000, str: 600, sound: SOUND.appliance,
  parts: [
    B(.46, 1.78, .34, 0, .89, 0, BODY, { rough: .35 }),
    ...deco([
      RBOX(.4, 1.1, .02, .01, 0, 1.05, .17, PANEL, { rough: .25 }),
      ...rep(6, i => B(.36, .012, .012, 0, 1.5 + i * .035, .176, 0x8d99a6)),     // top outlet vanes
      B(.12, .06, .01, 0, 1.2, .182, 0x2b2f36), B(.05, .025, .005, 0, 1.2, .188, 0x4fa3e3, { em: 0x4fa3e3 }),
      ...rep(10, i => B(.36, .01, .006, 0, .1 + i * .035, .172, 0xb9c0c8)),      // bottom intake
    ]),
  ],
};
