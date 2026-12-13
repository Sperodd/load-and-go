// 1인 소파: a deep armchair; light for its bulk, so it rides up on bumps.
import { B, RBOX, deco, both, SOUND } from '../itemKit.mjs';
const FAB = 0x5f8fc9, ARM = 0x4f7cb5, CUSHION = 0x79a6dc;
export default {
  name: '1인 소파', art: 'armchair', mass: 25, value: 350000, str: 900, sound: SOUND.soft,
  parts: [
    B(.85, .42, .8, 0, .21, 0, FAB),
    B(.85, .45, .2, 0, .645, -.3, FAB),
    ...both(s => B(.15, .22, .6, s * .35, .53, .1, ARM)),   // arms start at the backrest, so their faces do not overlap it
    ...deco([RBOX(.53, .1, .56, .04, 0, .47, .08, CUSHION), RBOX(.53, .32, .1, .04, 0, .65, -.17, CUSHION)]),
  ],
};
