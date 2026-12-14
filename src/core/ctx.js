// Shared mutable game context. Modules read/write fields on these objects
// instead of exporting `let` bindings, so state has exactly one home.
import { V3, Q, G } from './util.js';

export const ctx = {
  /** 'boot' | 'menu' | 'tour' | 'load' | 'drive' | 'arrive' | 'result' */
  state: 'boot',
  curIdx: 0,          // index into CONTRACTS
  course: null,       // built course data (see world/course.js)
  courseG: null,      // THREE.Group holding the course scenery
  truck: null,        // { spec, group, body, cargoRoot, bedFloor, wheels }
  items: [],          // cargo items of the current contract
  equip: [],          // equipment pieces in the truck bed (see equipment/index.js)
  physics: { lw: null, eq: null, fw: null, bed: null, bedFriction: 1, colOwner: new Map(), solverIt: 1 },
  simSpeed: 1,
  paused: false,          // settings panel open during a stage: no simulation steps
  camMode: 0,
  viewInsetR: 0,      // px of screen covered by a side panel on the right (garage 꾸미기 tab): menu camera keeps the truck clear of it
};

/** Drive-simulation state (truck progress, suspension, fictitious forces). */
export const DS = {
  s: 0, v: 0, t: 0, aF: new V3(), quat: new Q(), pos: new V3(), susp: [],
  heave: 0, pitch: 0, roll: 0, heaveA: 0, pitchA: 0, rollA: 0,
  gEff: new V3(0, -G, 0), finished: false, arriveT: 0, warned: new Set(),
  wind: 0, windDir: 0, aLong: 0,
};

/** Debug counters exposed through window.__lg. */
export const DBG = { ev: 0, wind: {}, pairs: [] };
