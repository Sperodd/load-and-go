// Delivery contracts (maps). Each one is a JSON file, content/maps/<id>.json (docs/CONTENT.md);
// the order of "maps" in content/index.json is the order on the contract board.
// Positions along the route are fractions of its length.
//   mechanic  the map's ONE main mechanic id (docs/DEVELOPMENT.md: One Map = One Mechanic)
//   support   other mechanics the map also uses (keep few and mild; listed so it is a deliberate choice)
//   pts       route control points [x, z, y?]
//   bumps     speed bumps            potholes  [[frac, side]]
//   rough     [[from, to, amplitude]]   wind  [[from, to, speed m/s, dir ±1]]
//   snow      true = snowy road     crosswalks  zebra crossings (decoration, start of the 4 m crossing)
//   stoplights  traffic lights (start of the crossing they guard; put a crosswalk at the same spot)
//   parades   [frac]  parade streets crossing the road (the truck stops while the parade goes by)
//   tunnels   [[from, to, height limit m]]   steep  [[from, to, stopAt?]]   rails  [frac] or { at: [frac], train: 'mini' }
//   rubble    [[from, to, stones/m]]   dunes  [[from, to, wavelength m, height m]]
//   puddles   [[frac, side, length?]]   works  [[from, to, shift?]]   plates  [[from, to]]
//   equipment  loading equipment handed out, { strap, divider, pallet, shelf, netFence: count } (src/equipment/); none = no equipment
//   guide     tools taught by the equipment tutorial [{ tool, text }] (ui/tutorial.js, first play)
//   tutorial  'controls': show the controls tutorial on first play (contract #1)
//   Each mechanic's data format is described at the top of its file in src/mechanics/.
//   items     [[type, count, requiredCount]]   (cargo: content/items/<type>.json)
//   unlock    what opens this contract (src/game/unlock.js); none = the previous contract cleared
//             e.g. [{ cleared: 'c13' }, { upgrade: 'truck', level: 1 }, { stars: 20 }]
//   daily     true only on today's delivery, generated from the date (data/daily.js), always the LAST entry
import { CONTENT } from './content.js';
import { dailyContract, dayKey } from './daily.js';

export const CONTRACTS = [...Object.values(CONTENT.maps), dailyContract()];
/** Contracts on the board grid (everything but today's delivery). */
export const BOARD_N = CONTRACTS.length - 1;
export const DAILY_IDX = CONTRACTS.length - 1;

/** After midnight, swap in the new day's delivery. True when it changed. */
export function refreshDaily() {
  if (CONTRACTS[DAILY_IDX].day === dayKey()) return false;
  CONTRACTS[DAILY_IDX] = dailyContract(); return true;
}
