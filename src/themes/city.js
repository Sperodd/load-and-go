// 🏙 City: flat downtown streets with kerbs and sidewalks, office blocks,
// street lamps and broadleaf trees. Also the reference for every theme field.
const BROADLEAF = [0x4c9a3e, 0x5fae48, 0x3f8a33, 0x77b84a, 0x4b8f5a];

export default {
  id: 'city', icon: 'building-2', tag: '시내',

  // ---- sky, fog and light (render/stage.js)
  top: 0x4f9cf0, bot: 0xd5ebff,            // sky gradient top / horizon (horizon = fog colour)
  fog: [90, 480],                          // fog starts / is full at these distances (m)
  sun: 2.6,                                // sun intensity
  hemi: [0xcfe6ff, 0x6f8a52, .95],         // ambient sky colour, ground colour, intensity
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
  terrain: { amp: .25, freq: 1 / 30, slopeW: 6, follow: false, base: 0, cols: { a: 0x6f9e4f, b: 0x8bb35e, dirt: 0x8c7b5c, rock: 0x8a8578 } },

  // ---- road surface (world/road.js)
  //   tex, tint   asphalt texture key and colour
  //   shoulder    { kind: 'sidewalk', tint }                 kerb + paver sidewalk (15 cm up), tint optional
  //               { kind: 'flat', tex, tint }                 flat strip of a texture (gravel, concrete)
  //               { kind: 'snowbank' }                        packed snow + ploughed snowbank
  //   roughTex    texture of rough-road patches (default 'dirtRoad')
  road: { tex: 'asphalt', tint: 0xfff1e0, shoulder: { kind: 'sidewalk' } },

  // ---- roadside furniture (world/roadside.js)
  //   lamps        street lamps on the sidewalk (true, or { style: 'classic' } for cast-iron globe lamps in pairs;
  //                { start: true } adds a lamp that really lights the truck at the start, for night maps)
  //   guardrail    { postColor }  steel guardrail on both sides
  //   delineators  red / white posts marking the road edge
  //   bunting      { every, colors }  pennant strings across the road (src/world/landmarks.js)
  roadside: { lamps: true },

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
  //              and landmarksKit.js (school, studioFlats, windmill, chapel, newlyHome, pier, pension, villa, batchPlant,
  //              oasis, rockArch, desertFort, skiLift, refinery, pumpjack)
  //              at 0..1 along the route or 'finish' (replaces the client house), dist m beyond the shoulder,
  //              ground kept free: clear (m, circle) or size [width, depth, centre shift to the front] for long ones; y: fixed height
  //   sets       [{ kind, every, near, far, ... }]   set pieces repeated along the road (src/world/sets.js, options in
  //              src/world/placement.js): one about every `every` m; run: true = unbroken line (hedge, fence, pipeline)
  //   mountains  { cols: { foot, rock, snow }, far: { height, snowLine }, near: { height, snowLine } | null }
  scenery: {
    blocks: { chance: .45, trim: true, colors: [0xe8d7c0, 0xc9d6e3, 0xf0c9a8, 0xd9e4cf, 0xbfc6d1, 0xf3e1a6] },
    rocks: { chance: .07, color: 0x8a857a },
    trees: { broadleaf: BROADLEAF, conifer: [0x2f6b3c, 0x3a7a42, 0x285e36], coniferAbove: 1 },
    shrubs: { kind: 'bush', greens: [0x4f8f3a, 0x5f9c45, 0x3f7d36], density: .5, atTrees: .5 },
    landmarks: [
      { kind: 'school', at: .34, side: 1, dist: 13, size: [36, 19.5, -3.6] },
      { kind: 'studioFlats', at: 'finish', dist: 8, size: [14, 11.5] },
    ],
    sets: [
      { kind: 'busStop', every: 95, near: 2, far: 2.4 },
      { kind: 'court', every: 190, near: 4, far: 14, at: [.1, 1] },
      { kind: 'playground', every: 130, near: 3, far: 10 },
      { kind: 'parking', every: 62, near: 2.2, far: 6 },
      { kind: 'kiosk', every: 88, near: 2.2, far: 5 },
      { kind: 'restArea', every: 48, near: 2, far: 4 },
      { kind: 'hedge', run: true, side: -1, dist: 2.4, at: [.16, .3] },
      { kind: 'hedge', run: true, side: 1, dist: 2.4, at: [.52, .64] },
      { kind: 'hedge', run: true, side: -1, dist: 2.4, at: [.74, .88] },
    ],
    mountains: { cols: { foot: 0x3f7a4a, rock: 0x6f7a7a, snow: 0xf4f7fb }, far: { height: 210, snowLine: .55 }, near: { height: 70, snowLine: 2 } },
  },
};
