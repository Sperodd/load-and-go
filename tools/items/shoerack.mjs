// 신발장: a tall, shallow cabinet with two doors. Falls forward or back at the first jolt.
import { B, deco, both, SOUND } from '../itemKit.mjs';
const BODY = 0xe8dfd0, DOOR = 0xf3ece0, HANDLE = 0x8d99a6;
export default {
  name: '신발장', art: 'shoe-cabinet', mass: 30, value: 220000, str: 800, sound: SOUND.wood,
  parts: [
    B(.8, 1.1, .32, 0, .55, 0, BODY),
    ...deco([
      ...both(s => [B(.385, 1.04, .015, s * .197, .56, .1645, DOOR), B(.015, .16, .02, s * .035, .62, .18, HANDLE, { metal: .7 })]),
      B(.82, .03, .34, 0, 1.115, 0, 0xcbbfa9),
    ]),
  ],
};
