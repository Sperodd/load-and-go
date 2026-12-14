// Theme registry.
//
// A theme is how a map LOOKS: sky, light, ground, road shoulders, roadside
// furniture and the scenery beyond the road. It has no gameplay effect
// (that is a mechanic, src/mechanics/). Every theme is ONE JSON file,
// content/themes/<id>.json (docs/CONTENT.md); the world builders read it and never name a theme.
// In JSON colours are "#rrggbb" strings (src/data/content.js turns them into numbers).
//
// Adding a theme = write content/themes/<id>.json, add the id to "themes" in content/index.json,
// and use the id in a contract's `theme` field (content/maps/<id>.json).
//
// ─── Theme definition ────────────────────────────────────────────────────
// id, icon, tag             id used by contracts · contract card tag: icon name (ui/icons.js) and text ('시내')
// accent                    the contract's own colour in the menu (ui/menu.js: list tile, detail band, selection); every theme a different one
// top, bot                  sky gradient colours (bot is also the fog colour)
// fog [near, far]           fog distance (m)
// sun, sunColor, hemi [sky, ground, intensity]   light (sunColor optional, warm for sunsets)
// sea, snow, rain, night    true = sea plane around the land · falling snow · rain streaks ·
//                           night (headlights on the truck, glowing lamps with light pools, lit windows)
// terrain                   amp, freq, slopeW, follow, base, cols   (world/terrain.js)
// road                      tex, tint, wet, shoulder, roughTex      (world/road.js; wet = glossy asphalt)
// roadside                  lamps, guardrail, delineators, bunting  (world/roadside.js)
// scenery                   blocks, houses, rocks, props, trees, shrubs, landmarks, sets, mountains (world/scenery.js)
//
// ─── Field details ───────────────────────────────────────────────────────
// ---- sky, fog and light (render/stage.js)
//   moon        optional { el, az, size, lightEl, color } (night maps): a moon in the sky instead of
//               the sun disc, el/az in degrees (az from the course heading, + = right), size its
//               angular radius; the sun light then shines from lightEl on the moon's side (moonlight)
// ---- ground (world/terrain.js)
//   amp     hill noise height (m)          freq    noise frequency (1/m)
//   slopeW  embankment width beyond the shoulder (m)
//   follow  terrain follows the road height   base  far-field height (null = mean road height)
//   drop    optional { side, to, w }: ground on that side of the road (1 left, -1 right) falls to
//           height `to` within w metres (sea cliffs)
//   cols    a / b grass mix, dirt near the road, rock on steep slopes (+ wet / under for beaches)
// ---- road surface (world/road.js)
//   tex, tint   asphalt texture key and colour
//   shoulder    { kind: 'sidewalk', tint }                 kerb + paver sidewalk (15 cm up), tint optional
//               { kind: 'flat', tex, tint }                 flat strip of a texture (gravel, concrete)
//               { kind: 'snowbank' }                        packed snow + ploughed snowbank
//   roughTex    texture of rough-road patches (default 'dirtRoad')
// ---- roadside furniture (world/roadside.js)
//   lamps        street lamps on the sidewalk (true, or { style: 'classic' } for cast-iron globe lamps in pairs;
//                { start: true } adds a lamp that really lights the truck at the start, for night maps)
//   guardrail    { postColor }  steel guardrail on both sides
//   delineators  red / white posts marking the road edge
//   bunting      { every, colors }  pennant strings across the road (src/world/landmarks.js)
// ---- scenery beyond the road (world/scenery.js); chances are per scatter spot, checked in this order
//   blocks     { chance, colors }        office blocks with window texture (not near start / finish)
//              + trim: true → roof edge, roof hut and ground floor on those blocks
//              + style: 'shops', awnings, maxH → brick shop houses with awnings and signs instead
//              + style: 'glass' (glass towers) or 'neon' (glass towers and neon-sign towers), tall: height factor
//   houses     { chance, walls, roofs }  small houses with pyramid roofs
//   rocks      { chance, color }
//   props      [{ kind, chance, near, far }]   scattered props from src/world/sceneryProps.js
//              (bale, teaRow, cactus, spire, pipes, cone, snowfence, stoneLantern); near / far: only
//              closer / further than this from the road. teaGreen, spireColor tint tea rows / spires
//   trees      { palm: true, greens, clump }  or  { broadleaf, conifer, coniferAbove, snowCaps }
//              a tree is a conifer when its random value (0..1) > coniferAbove (1 = never, -1 = always)
//              clump: share of palms that get 1–2 smaller palms beside them
//              chance: share of free spots that get a tree (default all) · fruit: colours of fruit on broadleaf crowns
//   shrubs     { kind: 'bush' | 'fern', greens, density, atTrees, grass }   undergrowth (optional)
//              density: shrubs per 3 m of road, atTrees: share of trees with a shrub at their foot,
//              grass: colour of beach-grass tufts (optional)
//   landmarks  [{ kind, at, side, dist, clear, ...options }]   one-off structures from src/world/landmarks.js
//              (ferris, clocktower, cafe) and landmarksMore.js (overpass, tower, datacenter, station, barn,
//              pagoda, temple, aquarium, neonTower, crane, siteFrame, resort, tanks, turbine, lodge, lighthouse, pavilion)
//              and landmarksKit.js (school, studioFlats, chapel, newlyHome, pier, pension, villa, batchPlant,
//              oasis, rockArch, desertFort, skiLift, refinery, pumpjack), or JSON in content/landmarks (windmill)
//              at 0..1 along the route or 'finish' (replaces the client house), dist m beyond the shoulder,
//              ground kept free: clear (m, circle) or size [width, depth, centre shift to the front] for long ones; y: fixed height
//   sets       [{ kind, every, near, far, ... }]   set pieces repeated along the road (src/world/sets.js, options in
//              src/world/placement.js): one about every `every` m; run: true = unbroken line (hedge, fence, pipeline)
//   mountains  { cols: { foot, rock, snow }, far: { height, snowLine }, near: { height, snowLine } | null }
import { CONTENT } from '../data/content.js';

export const THEMES = CONTENT.themes;

/** Warn once at startup about contracts that name an unknown theme. */
export function checkThemes(contracts) {
  for (const c of contracts) if (!THEMES[c.theme]) console.warn(`[계약 ${c.id} ${c.title}] 알 수 없는 테마 '${c.theme}' (content/themes/)`);
}
