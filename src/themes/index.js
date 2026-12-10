// Theme registry.
//
// A theme is how a map LOOKS: sky, light, ground, road shoulders, roadside
// furniture and the scenery beyond the road. It has no gameplay effect
// (that is a mechanic, src/mechanics/). Every theme is ONE file in this
// folder holding plain data; the world builders read it and never name a theme.
//
// Adding a theme = write `src/themes/<name>.js`, add it to the list below,
// and use its id in a contract's `theme` field (src/data/contracts.js).
//
// ─── Theme definition ────────────────────────────────────────────────────
// id, tag                   id used by contracts · contract card tag ('🏙 시내')
// top, bot                  sky gradient colours (bot is also the fog colour)
// fog [near, far]           fog distance (m)
// sun, sunColor, hemi [sky, ground, intensity]   light (sunColor optional, warm for sunsets)
// sea, snow                 true = sea plane around the land · falling snow
// terrain                   amp, freq, slopeW, follow, base, cols   (world/terrain.js)
// road                      tex, tint, shoulder, roughTex           (world/road.js)
// roadside                  lamps, guardrail, delineators, bunting  (world/roadside.js)
// scenery                   blocks, houses, rocks, trees, shrubs, landmarks, mountains (world/scenery.js)
// Each field is described in detail at the top of src/themes/city.js.
import city from './city.js';
import hill from './hill.js';
import coast from './coast.js';
import snow from './snow.js';
import downtown from './downtown.js';

export const THEMES = Object.fromEntries([city, hill, coast, snow, downtown].map(t => [t.id, t]));

/** Warn once at startup about contracts that name an unknown theme. */
export function checkThemes(contracts) {
  for (const c of contracts) if (!THEMES[c.theme]) console.warn(`[계약 ${c.id} ${c.title}] 알 수 없는 테마 '${c.theme}' (src/themes/)`);
}
