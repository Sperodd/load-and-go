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
// id, icon, tag             id used by contracts · contract card tag: icon name (ui/icons.js) and text ('시내')
// top, bot                  sky gradient colours (bot is also the fog colour)
// fog [near, far]           fog distance (m)
// sun, sunColor, hemi [sky, ground, intensity]   light (sunColor optional, warm for sunsets)
// sea, snow, rain, night    true = sea plane around the land · falling snow · rain streaks ·
//                           night (headlights on the truck, glowing lamps with light pools, lit windows)
// terrain                   amp, freq, slopeW, follow, base, cols   (world/terrain.js)
// road                      tex, tint, wet, shoulder, roughTex      (world/road.js; wet = glossy asphalt)
// roadside                  lamps, guardrail, delineators, bunting  (world/roadside.js)
// scenery                   blocks, houses, rocks, props, trees, shrubs, landmarks, sets, mountains (world/scenery.js)
// Each field is described in detail at the top of src/themes/city.js.
import city from './city.js';
import hill from './hill.js';
import coast from './coast.js';
import snow from './snow.js';
import downtown from './downtown.js';
import underpass from './underpass.js';
import orchard from './orchard.js';
import temple from './temple.js';
import rainnight from './rainnight.js';
import construction from './construction.js';
import desert from './desert.js';
import snowfield from './snowfield.js';
import teahill from './teahill.js';
import desertworks from './desertworks.js';
import cliff from './cliff.js';

export const THEMES = Object.fromEntries([city, hill, coast, snow, downtown, underpass, orchard, temple, rainnight, construction, desert, snowfield, teahill, desertworks, cliff].map(t => [t.id, t]));

/** Warn once at startup about contracts that name an unknown theme. */
export function checkThemes(contracts) {
  for (const c of contracts) if (!THEMES[c.theme]) console.warn(`[계약 ${c.id} ${c.title}] 알 수 없는 테마 '${c.theme}' (src/themes/)`);
}
