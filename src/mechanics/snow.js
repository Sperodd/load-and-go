// ❄ Snowy road: the bed floor is slippery (friction ×0.75), the truck sways
// sideways at random as it loses grip, and the packed snow adds small bumps.
//   contract: snow: true
// (Falling snow, snowbanks and the snow road texture belong to the `snow` THEME,
//  content/themes/snow.json, and are visual only.)
import { noise1 } from '../core/util.js';
import { frameAt } from '../world/roadFrame.js';

const BED_FRICTION = .75;           // multiplier on the bed mat friction
const SWAY = 1.1;                   // peak sideways acceleration (m/s²)
const SWAY_FULL_SPEED = 8;          // sway reaches full strength at this speed (m/s)

export default {
  id: 'snow', key: 'snow', name: '눈길', icon: 'snowflake',

  parse: () => ({}),

  roadInput: (_, s, side) => .008 * noise1(s * 1.3, side * 11),

  truckAccel(_, C, s, v, t) {
    if (v <= 1) return null;
    return frameAt(s).left.multiplyScalar(SWAY * noise1(t * 1.5, 2) * Math.min(1, v / SWAY_FULL_SPEED));
  },

  bedFriction: () => BED_FRICTION,

  // no card tag: the theme tag (눈길) already says it
};
