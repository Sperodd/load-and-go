// 김치냉장고: a low, wide chest with two lids on top. Heavy but low, so it hardly tips.
import { B, RBOX, deco, both, SOUND } from '../itemKit.mjs';
const BODY = 0xeef0ef, LID = 0xdfe3e6, STEEL = 0xa3abb5;
export default {
  name: '김치냉장고', art: 'kimchi-fridge', mass: 65, value: 1100000, str: 1300, sound: SOUND.appliance,
  parts: [
    B(.95, .82, .62, 0, .41, 0, BODY, { rough: .35 }),
    ...deco([
      ...both(s => [RBOX(.44, .03, .58, .01, s * .235, .83, 0, LID, { rough: .3 }), B(.3, .03, .03, s * .235, .78, .325, STEEL, { metal: .8, rough: .25 })]),
      B(.22, .08, .01, 0, .62, .311, 0x4a5563), B(.03, .03, .01, .07, .62, .317, 0x5ee08a, { em: 0x5ee08a }),
    ]),
  ],
};
