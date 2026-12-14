// Colour illustrations: cargo items, loading equipment and item traits.
//
// These are the small full-colour pictures the player sees next to cargo names
// (loading list, info box, cargo panel while driving, result table, toasts),
// equipment names and the item trait lines. The thin outline icons used for
// buttons and HUD are a different set: see icons.js.
//
// HOW TO EDIT
//   * Every picture is plain SVG markup in a 32×32 box, listed under its name
//     in CARGO, EQUIPMENT or TRAITS below. Change a colour (fill="#…"), move a
//     shape or replace the whole string; nothing else needs to change.
//   * Outline colour and width are shared by every picture: INK and LINE.
//     A shape can still override them with its own stroke / stroke-width.
//   * Colours used by several pictures live in P (palette) so they stay alike.
//   * Data files point at a picture by name: items use `art: 'fridge'`,
//     equipment `art: 'strap'`, traits (data/items.js traitsOf) `'trait-…'`.
//   * To add one: add an entry here, then give the item/equipment its name.
//   * Open tools/art-preview.html (with the dev server running) to see every
//     picture at large and in-game sizes on the game's dark panel colour.
//
// Style rules: flat colours, no gradients, rounded joins, one outline colour;
// keep shapes chunky so they still read at 16–24 px.

/** Outline colour and width shared by every picture. */
export const INK = '#3b2f2f';
export const LINE = 1.6;

/** Material colours that several pictures share. */
const P = {
  card: '#efc48c', cardSide: '#e0a565', cardDark: '#c98a4b', tape: '#fff3d0',
  wood: '#d08b52', woodLight: '#dd935a', woodDark: '#b06e3c', woodDeep: '#8e5530',
  metal: '#a7b1bc', metalLight: '#c9d3dd', metalDark: '#8d99a6', steel: '#68718a',
  glass: '#bfe9f7', water: '#4fa3e3', waterLight: '#7fcdef',
  white: '#f5f2ea', red: '#e5533d', yellow: '#ffcf4d', green: '#6cc26a', blue: '#3d8fe0',
  led: '#5ee08a', shine: '#ffffff', motion: '#7b8794',
};

/** Draws `body` shrunk around the middle of the box drawing, keeping the outline width the same. */
const scaled = (k, body) => k === 1 ? body : `<g transform="translate(16 17.25) scale(${k}) translate(-16 -17.25)" stroke-width="${(LINE / k).toFixed(2)}">${body}</g>`;

// The cardboard box fills the 32×32 frame edge to edge (2.6–29.4 across,
// 4.1–30.4 down) like the other cargo pictures; the sizes below only shrink it.
const BOX = `
  <path d="M2.58 9.63 16 4.13 29.42 9.63 16 15.12Z" fill="${P.card}"/>
  <path d="M2.58 9.63 16 15.12V30.37L2.58 24.88Z" fill="${P.cardSide}"/>
  <path d="M29.42 9.63 16 15.12V30.37l13.42-5.49Z" fill="${P.cardDark}"/>
  <path d="M8.19 7.31 10.39 6.45 23.81 11.94 21.61 12.8Z" fill="${P.tape}" stroke="none"/>
  <path d="M2.58 9.63 16 4.13 29.42 9.63 16 15.12Z"/>
  <path d="M5.63 17.56l4.88 1.95v3.17l-4.88-1.95z" fill="#fff" stroke-width="1.2"/>`;

/** Box sizes as a share of the full-frame drawing. Every cargo picture sits in
 *  the same square slot, so keep these close to 1: below about .85 the box
 *  reads as "undersized" next to the other items rather than as "small". */
const BOX_SIZES = { small: .88, medium: .94, large: 1 };

// ---------------------------------------------------------------- cargo items
export const CARGO = {
  'box-small': scaled(BOX_SIZES.small, BOX),
  'box-medium': scaled(BOX_SIZES.medium, BOX),
  'box-large': scaled(BOX_SIZES.large, BOX),

  dishes: `
    <ellipse cx="16" cy="24" rx="12" ry="3.5" fill="${P.white}"/>
    <path d="M5 12h22a11 9 0 0 1-22 0z" fill="#fbfaf6"/>
    <path d="M5.6 15H26.4L25 17.2H7Z" fill="#4d8fd1" stroke="none"/>
    <path d="M5 12h22a11 9 0 0 1-22 0z"/>
    <ellipse cx="16" cy="12" rx="11" ry="2.5" fill="#e8eef5"/>`,

  chair: `
    <path d="M10.5 21v5M21.5 21v5" stroke-width="2"/>
    <path d="M8 21v8M24 21v8" stroke-width="2.4"/>
    <path d="M8.5 17V5.5a3.5 3.5 0 0 1 3.5-3.5h8a3.5 3.5 0 0 1 3.5 3.5V17z" fill="#c47a45"/>
    <rect x="11.5" y="5" width="9" height="8" rx="1.5" fill="${P.woodLight}" stroke-width="1.2"/>
    <path d="M8.5 15.5h15l2.5 3.5H6z" fill="#e8a565"/>
    <path d="M9.6 16.2h12.8l1.4 2H8.2z" fill="#f28b7a" stroke-width="1"/>
    <rect x="6" y="19" width="20" height="2.6" rx=".8" fill="${P.woodDark}"/>`,

  'floor-lamp': `
    <circle cx="16" cy="9" r="8.5" fill="#fff3b0" stroke="none"/>
    <path d="M16 13v14" stroke-width="2"/>
    <ellipse cx="16" cy="28" rx="6" ry="1.8" fill="${P.motion}"/>
    <path d="M10 13 12.5 4h7L22 13z" fill="${P.yellow}"/>`,

  tv: `
    <path d="M12 23l-2 5h12l-2-5" fill="#6b7482"/>
    <rect x="3" y="6" width="26" height="17" rx="2.5" fill="#3d4452"/>
    <rect x="5.5" y="8.5" width="21" height="12" rx="1" fill="${P.water}"/>
    <path d="M8.5 12.5l3-2.5M8.5 16.5l6.5-5.5" stroke="#c9e8ff" stroke-width="1.4"/>`,

  'potted-plant': `
    <path d="M16 18C10 18 6 14 6 8c5 0 10 3 10 10z" fill="${P.green}"/>
    <path d="M16 18c0-7 4-12 10-12 0 7-4 12-10 12z" fill="#4fae55"/>
    <path d="M16 18c-2-5-1-10 2-14 3 4 2 10-2 14z" fill="#8fda7f"/>
    <path d="M8.5 19h15l-2 9h-11z" fill="#e07b4f"/>
    <rect x="7" y="16.5" width="18" height="3.5" rx="1" fill="#ef9468"/>`,

  mattress: `
    <rect x="3" y="11" width="26" height="12" rx="3" fill="#d6e8fb"/>
    <path d="M3 15.5h26" stroke="#8fb6e3" stroke-linecap="butt"/>
    <rect x="3" y="11" width="26" height="12" rx="3"/>
    <g fill="#7ea8d8" stroke="none"><circle cx="9" cy="19.3" r="1"/><circle cx="16" cy="19.3" r="1"/><circle cx="23" cy="19.3" r="1"/></g>
    <path d="M6 23v2.5M26 23v2.5" stroke-width="2"/>`,

  sofa: `
    <rect x="5" y="8" width="22" height="9" rx="3" fill="#e76f5f"/>
    <path d="M12.3 9.5v6M19.7 9.5v6" stroke-width="1.2"/>
    <path d="M6 24v3M26 24v3" stroke-width="2"/>
    <rect x="4" y="16" width="24" height="6" rx="2" fill="#f28b7a"/>
    <path d="M12 17v4M20 17v4" stroke-width="1.2"/>
    <rect x="2" y="12" width="5" height="12" rx="2.5" fill="#d95c4c"/>
    <rect x="25" y="12" width="5" height="12" rx="2.5" fill="#d95c4c"/>`,

  fridge: `
    <rect x="8" y="2.5" width="16" height="27" rx="2.5" fill="#eef3f8"/>
    <path d="M8 12h16"/>
    <path d="M11.5 6v3M11.5 15v5" stroke-width="2"/>
    <rect x="18" y="16" width="3.5" height="3.5" rx=".6" fill="#ff8a65" stroke-width="1"/>
    <circle cx="19.5" cy="6.5" r="1.6" fill="${P.green}" stroke-width="1"/>`,

  'dining-table': `
    <circle cx="14.5" cy="7.5" r="2.2" fill="${P.red}"/>
    <circle cx="18" cy="8" r="1.9" fill="#8bcf5a"/>
    <path d="M11.5 10a4.5 3 0 0 0 9 0z" fill="#f4c542"/>
    <rect x="4.5" y="13" width="3" height="15" rx="1" fill="${P.woodDark}"/>
    <rect x="24.5" y="13" width="3" height="15" rx="1" fill="${P.woodDark}"/>
    <rect x="2" y="10" width="28" height="4" rx="1.5" fill="${P.wood}"/>`,

  wardrobe: `
    <rect x="6" y="3" width="20" height="24.5" rx="1.5" fill="#a8683a"/>
    <rect x="8" y="5.5" width="6.5" height="20" rx=".8" fill="#c27f4a" stroke-width="1.2"/>
    <rect x="17.5" y="5.5" width="6.5" height="20" rx=".8" fill="#c27f4a" stroke-width="1.2"/>
    <circle cx="13" cy="15.5" r="1" fill="#ffd166" stroke-width="1"/>
    <circle cx="19" cy="15.5" r="1" fill="#ffd166" stroke-width="1"/>
    <rect x="5" y="2" width="22" height="2.8" rx="1" fill="${P.woodDeep}"/>
    <path d="M8.5 27.5v2M23.5 27.5v2" stroke-width="2"/>`,

  washer: `
    <rect x="5" y="3" width="22" height="26" rx="3" fill="#f3f6f9"/>
    <path d="M5 9h22"/>
    <circle cx="9" cy="6" r="1.2" fill="#ff8a65" stroke-width="1"/>
    <rect x="17" y="5" width="7" height="2" rx="1" fill="${P.green}" stroke-width="1"/>
    <circle cx="16" cy="19" r="7" fill="#b9c4cf"/>
    <circle cx="16" cy="19" r="5" fill="#7cc4f0"/>
    <path d="M12.3 19.8c1.2 1 2.5 1 3.7 0s2.5-1 3.7 0" stroke="${P.shine}" stroke-width="1.3"/>`,

  bookshelf: `
    <rect x="5" y="3" width="22" height="26" rx="1.5" fill="#9c5f33"/>
    <rect x="7" y="5" width="18" height="10" fill="#6e3f20"/>
    <rect x="7" y="17" width="18" height="10" fill="#6e3f20"/>
    <g stroke-width="1">
      <rect x="8" y="7" width="3" height="8" fill="#e85d5d"/>
      <rect x="11" y="6" width="2.5" height="9" fill="#4f9be0"/>
      <rect x="13.5" y="8" width="3" height="7" fill="#f2c14e"/>
      <rect x="17.5" y="6" width="2.5" height="9" fill="${P.green}"/>
      <rect x="8" y="18" width="3" height="9" fill="#a675d6"/>
      <rect x="11" y="20" width="3" height="7" fill="#f2994a"/>
      <rect x="14" y="18" width="2.5" height="9" fill="#4fc1c1"/>
      <rect x="19" y="19" width="3" height="8" fill="#e85d8f"/>
    </g>`,

  mirror: `
    <path d="M10 29l3-7M22 29l-3-7" stroke-width="2"/>
    <ellipse cx="16" cy="12.5" rx="8" ry="10.5" fill="#e8b84a"/>
    <ellipse cx="16" cy="12.5" rx="5.8" ry="8.3" fill="${P.glass}" stroke-width="1.2"/>
    <path d="M13 9.5l3-3M13 13.5l5.5-5.5" stroke="${P.shine}" stroke-width="1.6"/>`,

  piano: `
    <rect x="4" y="5" width="24" height="23" rx="1.5" fill="#4a3428"/>
    <rect x="3" y="3.5" width="26" height="3" rx="1" fill="#5e4334"/>
    <rect x="12" y="8.5" width="8" height="5" rx=".5" fill="#fffbe8" stroke-width="1"/>
    <rect x="3" y="15" width="26" height="5" fill="#f7f4ee"/>
    <g fill="#2a2a2a" stroke="none">
      <rect x="6.5" y="15.5" width="1.7" height="2.8"/><rect x="9.6" y="15.5" width="1.7" height="2.8"/>
      <rect x="14.6" y="15.5" width="1.7" height="2.8"/><rect x="17.7" y="15.5" width="1.7" height="2.8"/>
      <rect x="20.8" y="15.5" width="1.7" height="2.8"/><rect x="25.6" y="15.5" width="1.7" height="2.8"/>
    </g>
    <path d="M14 25.5h1.5M17 25.5h1.5" stroke="#f2c14e" stroke-width="1.8"/>`,

  'server-rack': `
    <rect x="7" y="2.5" width="18" height="27" rx="2" fill="${P.steel}"/>
    <g stroke-width="1" fill="#808aa2">
      <rect x="9" y="5" width="14" height="5" rx=".6"/><rect x="9" y="11.5" width="14" height="5" rx=".6"/><rect x="9" y="18" width="14" height="5" rx=".6"/>
    </g>
    <g stroke="none">
      <circle cx="11.2" cy="7.5" r="1" fill="${P.led}"/><circle cx="11.2" cy="14" r="1" fill="${P.led}"/><circle cx="11.2" cy="20.5" r="1" fill="${P.yellow}"/>
      <circle cx="13.8" cy="7.5" r="1" fill="#49b6ff"/><circle cx="13.8" cy="14" r="1" fill="#49b6ff"/><circle cx="13.8" cy="20.5" r="1" fill="#49b6ff"/>
    </g>
    <path d="M16.5 7.5h4.5M16.5 14h4.5M16.5 20.5h4.5M10 25.5h12" stroke="#a7b0c3" stroke-width="1"/>`,

  copier: `
    <path d="M10.5 9V3h9l2 2v4" fill="#fff"/>
    <path d="M13 5.5h5M13 7.5h5" stroke-width="1"/>
    <path d="M5 12l2-3.5h18l2 3.5z" fill="#d3dae3"/>
    <rect x="4" y="12" width="24" height="16" rx="2" fill="#e9edf2"/>
    <rect x="7" y="14.5" width="7" height="3" rx=".6" fill="${P.green}" stroke-width="1"/>
    <circle cx="23" cy="16" r="1.1" fill="#ff8a65" stroke-width="1"/>
    <path d="M7 21h18M7 25h18" stroke-width="1.2"/>`,

  'glass-pane': `
    <path d="M7 3 25 6v23L7 26z" fill="${P.glass}"/>
    <path d="M22.5 5.6 25 6v23l-2.5-.4z" fill="#4a9fc4" stroke="none"/>
    <path d="M10.5 10.5l3.5-3.2M10.5 15.5l8-7M15 22l5.5-4.7" stroke="${P.shine}" stroke-width="1.6"/>
    <path d="M7 3 25 6v23L7 26z"/>`,

  'pipe-bundle': `
    <g fill="${P.metal}"><circle cx="16" cy="11" r="5.4"/><circle cx="10.4" cy="20.6" r="5.4"/><circle cx="21.6" cy="20.6" r="5.4"/></g>
    <g fill="#59626e"><circle cx="16" cy="11" r="2.6"/><circle cx="10.4" cy="20.6" r="2.6"/><circle cx="21.6" cy="20.6" r="2.6"/></g>
    <circle cx="16" cy="17" r="12.6" stroke="${P.red}" stroke-width="2.2"/>`,

  'gas-cylinder': `
    <path d="M9 27V12a7 7 0 0 1 14 0v15z" fill="${P.metalLight}"/>
    <path d="M9 18h14v3.2H9z" fill="${P.yellow}"/>
    <rect x="8" y="25" width="16" height="4" rx="1" fill="${P.metalDark}"/>
    <rect x="14.5" y="4.5" width="3" height="2.5" fill="${P.metalDark}"/>
    <rect x="12.5" y="2" width="7" height="3" rx="1" fill="${P.red}"/>
    <path d="M12 10c.5-1.5 1.5-2.5 3-3" stroke="${P.shine}" stroke-width="1.4"/>`,

  'tire-stack': `
    <g fill="#3d3f47"><rect x="5" y="20" width="22" height="7.5" rx="3.5"/><rect x="5" y="13" width="22" height="7.5" rx="3.5"/><rect x="5" y="6" width="22" height="7.5" rx="3.5"/></g>
    <path d="M10 15v3.5M16 15v3.5M22 15v3.5M10 22v3.5M16 22v3.5M22 22v3.5" stroke="${P.motion}" stroke-width="1.2"/>
    <ellipse cx="16" cy="7" rx="11" ry="3.2" fill="#5a5d66"/>
    <ellipse cx="16" cy="7" rx="5" ry="1.5" fill="#22242a"/>`,

  'oil-drum': `
    <path d="M7 6v20a9 3 0 0 0 18 0V6" fill="#2f74c9"/>
    <path d="M7 12.5a9 3 0 0 0 18 0M7 19.5a9 3 0 0 0 18 0"/>
    <path d="M16 15.8c-1.4 1.9-2.2 3-2.2 3.9a2.2 2.2 0 0 0 4.4 0c0-.9-.8-2-2.2-3.9z" fill="#ffd34d" stroke-width="1"/>
    <ellipse cx="16" cy="6" rx="9" ry="3" fill="#5a98e0"/>
    <circle cx="20" cy="5.8" r="1.1" fill="#2a2a2a" stroke="none"/>`,

  'water-tank': `
    <path d="M8 20v9M24 20v9M8 25.5h16" stroke-width="2"/>
    <rect x="13" y="2" width="6" height="3" rx="1" fill="#2f86c9"/>
    <rect x="5" y="4" width="22" height="16" rx="5" fill="#46a6e8"/>
    <path d="M5 9.5h22M5 14.5h22" stroke="#2f86c9" stroke-width="1.2" stroke-linecap="butt"/>
    <rect x="5" y="4" width="22" height="16" rx="5"/>
    <path d="M9 6.5c1-.8 2-1 3-1" stroke="#bfe6ff" stroke-width="1.4"/>`,

  'fish-tank': `
    <rect x="3" y="7" width="26" height="19" rx="1.5" fill="#d7f1fb"/>
    <path d="M3.8 11.5h24.4V25.3H3.8z" fill="${P.waterLight}" stroke="none"/>
    <path d="M7 25c-1.5-3 1.5-5 0-9.5" stroke="#3daa5c" stroke-width="1.8"/>
    <path d="M11 18c2.5-3 7-3 9 0-2 3-6.5 3-9 0z" fill="#ff8c42"/>
    <path d="M20 18l3.5-2.5v5z" fill="#ff8c42"/>
    <circle cx="13.2" cy="17.4" r=".6" fill="#2a2a2a" stroke="none"/>
    <g fill="#fff" stroke-width=".8"><circle cx="24" cy="13.8" r="1"/><circle cx="25.5" cy="11" r=".7"/></g>
    <rect x="2.5" y="5.5" width="27" height="2.5" rx="1" fill="#4a5568"/>
    <rect x="2.5" y="25.5" width="27" height="2.5" rx="1" fill="#4a5568"/>`,

  'egg-carton': `
    <ellipse cx="9" cy="14" rx="3.6" ry="4.6" fill="#fff6e4"/>
    <ellipse cx="23" cy="14" rx="3.6" ry="4.6" fill="#fff6e4"/>
    <ellipse cx="16" cy="13" rx="3.6" ry="4.6" fill="#f2d1a8"/>
    <path d="M3 17h26l-2 9H5z" fill="#d9b382"/>
    <path d="M12.5 17v9M19.5 17v9" stroke-width="1.2"/>`,

  watermelon: `
    <ellipse cx="16" cy="17" rx="13" ry="11" fill="#5cb85c"/>
    <path d="M10.2 9.2c-2.6 4.5-2.6 11.3 0 15.6M16 7.8c-1.8 5.5-1.8 13 0 18.4M21.8 9.2c2.6 4.5 2.6 11.3 0 15.6" stroke="#2f7a3a" stroke-width="1.8"/>
    <ellipse cx="16" cy="17" rx="13" ry="11"/>
    <path d="M16 6c0-1.5 1-2.8 2.5-3.3" stroke="#6b4a2a"/>
    <path d="M7 13c.5-2 1.5-3.5 3-4.5" stroke="#c8f0c0" stroke-width="1.5"/>`,

  'rice-sack': `
    <path d="M9 9c-3 4-4 10-3 16a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3c1-6 0-12-3-16z" fill="#f1e4c3"/>
    <path d="M11 9 9.5 4l3 2L16 3l3.5 3 3-2L21 9z" fill="#e6d4a8"/>
    <path d="M10 9.2h12" stroke="#c0392b" stroke-width="2.4"/>
    <path d="M16 25v-9" stroke="#7a9a3a"/>
    <g fill="#e3b13c" stroke-width="1">
      <ellipse cx="14" cy="17" rx="1.2" ry="1.8" transform="rotate(-30 14 17)"/><ellipse cx="18" cy="17" rx="1.2" ry="1.8" transform="rotate(30 18 17)"/>
      <ellipse cx="14" cy="20.5" rx="1.2" ry="1.8" transform="rotate(-30 14 20.5)"/><ellipse cx="18" cy="20.5" rx="1.2" ry="1.8" transform="rotate(30 18 20.5)"/>
    </g>`,

  onggi: `
    <path d="M10 8C4 11 4 23 9 28h14c5-5 5-17-1-20z" fill="#8a4b2a"/>
    <path d="M10.5 14c-.8 3-.6 6 .6 9" stroke="#c98a5e" stroke-width="1.8"/>
    <rect x="9.5" y="6.5" width="13" height="2.5" rx="1" fill="#7a4022"/>
    <path d="M10 6.5a6 3 0 0 1 12 0z" fill="#6e3a20"/>
    <circle cx="16" cy="3.2" r="1.1" fill="#6e3a20"/>`,

  'stone-lantern': `
    <rect x="9" y="26" width="14" height="3" rx="1" fill="#9aa1a8"/>
    <rect x="13" y="18" width="6" height="8" fill="#b4bac0"/>
    <rect x="9" y="16" width="14" height="3" rx="1" fill="#a3aab1"/>
    <rect x="10.5" y="10" width="11" height="6.5" fill="#b4bac0"/>
    <rect x="13.5" y="11.5" width="5" height="3.5" fill="#ffd34d" stroke-width="1"/>
    <path d="M6 10.5 16 4l10 6.5z" fill="${P.metalDark}"/>
    <circle cx="16" cy="3.2" r="1.4" fill="${P.metalDark}"/>`,

  'roof-tiles': `
    <path d="M3 23a4.33 4.33 0 0 1 8.67 0 4.33 4.33 0 0 1 8.67 0 4.33 4.33 0 0 1 8.67 0v5H3z" fill="#5b6a86"/>
    <path d="M3 16a4.33 4.33 0 0 1 8.67 0 4.33 4.33 0 0 1 8.67 0 4.33 4.33 0 0 1 8.67 0v5H3z" fill="#6c7c9a"/>
    <path d="M3 9a4.33 4.33 0 0 1 8.67 0 4.33 4.33 0 0 1 8.67 0 4.33 4.33 0 0 1 8.67 0v5H3z" fill="#7d8eae"/>
    <path d="M16 6.2v21.3" stroke="#d9a441" stroke-width="2" stroke-linecap="butt"/>`,

  'vending-machine': `
    <rect x="6" y="2.5" width="20" height="27" rx="2" fill="${P.red}"/>
    <rect x="8.5" y="5" width="11" height="15" rx="1" fill="#dff3fb" stroke-width="1.2"/>
    <g stroke-width="1">
      <rect x="9.5" y="6.5" width="2.6" height="4.5" fill="#4f9be0"/><rect x="12.7" y="6.5" width="2.6" height="4.5" fill="${P.green}"/><rect x="15.9" y="6.5" width="2.6" height="4.5" fill="#f2c14e"/>
      <rect x="9.5" y="13" width="2.6" height="4.5" fill="#f28b7a"/><rect x="12.7" y="13" width="2.6" height="4.5" fill="#a675d6"/><rect x="15.9" y="13" width="2.6" height="4.5" fill="#4fc1c1"/>
      <rect x="21" y="6" width="3" height="5" rx=".6" fill="#ffd34d"/>
    </g>
    <rect x="9" y="22.5" width="10" height="3.5" rx="1" fill="${INK}"/>
    <g fill="#fff" stroke="none"><circle cx="22.5" cy="14" r=".9"/><circle cx="22.5" cy="17" r=".9"/></g>`,

  skis: `
    <g transform="rotate(18 16 16)">
      <rect x="9.5" y="2.5" width="4.5" height="27" rx="2.25" fill="${P.red}"/>
      <rect x="17" y="2.5" width="4.5" height="27" rx="2.25" fill="${P.blue}"/>
      <rect x="9" y="15" width="5.5" height="3.5" rx=".8" fill="#3b3f4a"/>
      <rect x="16.5" y="15" width="5.5" height="3.5" rx=".8" fill="#3b3f4a"/>
      <path d="M11.75 5v6M19.25 5v6" stroke="#fff" stroke-width="1.2"/>
    </g>`,

  kayak: `
    <g transform="rotate(-25 16 16)">
      <path d="M1 16c5-4.5 25-4.5 30 0-5 4.5-25 4.5-30 0z" fill="${P.yellow}"/>
      <path d="M5 16h5M22 16h5" stroke="${P.red}" stroke-width="1.6"/>
      <ellipse cx="16" cy="16" rx="4" ry="1.7" fill="${INK}"/>
    </g>
    <g transform="rotate(40 16 16)">
      <path d="M5 16h22" stroke-width="1.8"/>
      <ellipse cx="4.5" cy="16" rx="3" ry="1.6" fill="${P.blue}"/>
      <ellipse cx="27.5" cy="16" rx="3" ry="1.6" fill="${P.blue}"/>
    </g>`,

  'wedding-cake': `
    <path d="M2.5 28.5h27" stroke-width="2"/>
    <rect x="4" y="20" width="24" height="8" rx="1.5" fill="#fffaf2"/>
    <path d="M5.6 22.6c1.9 1.4 3.4 1.4 5.2 0s3.4-1.4 5.2 0 3.4 1.4 5.2 0 3.4-1.4 5.2 0" stroke="#f48fb1" stroke-width="1.6"/>
    <rect x="4" y="20" width="24" height="8" rx="1.5"/>
    <rect x="7.5" y="13.5" width="17" height="6.5" rx="1.5" fill="#fffaf2"/>
    <path d="M9 15.8c1.7 1.3 3.1 1.3 4.7 0s3.1-1.3 4.6 0 3.1 1.3 4.7 0" stroke="#f48fb1" stroke-width="1.6"/>
    <rect x="7.5" y="13.5" width="17" height="6.5" rx="1.5"/>
    <rect x="11" y="8.5" width="10" height="5" rx="1.5" fill="#fffaf2"/>
    <path d="M16 7.6c-1.5-1.2-3-2.2-3-3.6a1.5 1.5 0 0 1 3-.4 1.5 1.5 0 0 1 3 .4c0 1.4-1.5 2.4-3 3.6z" fill="${P.red}"/>`,

  // ---- everyday items
  suitcase: `
    <path d="M11.5 8V2.8h9V8" stroke-width="2.4"/>
    <circle cx="10" cy="28" r="1.8" fill="#4a5060"/><circle cx="22" cy="28" r="1.8" fill="#4a5060"/>
    <rect x="6" y="7" width="20" height="20" rx="3.5" fill="#35b3a2"/>
    <path d="M11 10v14M16 10v14M21 10v14" stroke="#22877a" stroke-width="1.6"/>
    <circle cx="20.8" cy="21" r="2.6" fill="${P.yellow}" stroke-width="1.2"/>`,

  microwave: `
    <path d="M6 25.5v2M26 25.5v2" stroke-width="2.4"/>
    <rect x="2.5" y="7" width="27" height="18.5" rx="2.5" fill="#e9edf2"/>
    <rect x="5.5" y="10" width="15" height="12.5" rx="1.5" fill="#3d4452"/>
    <ellipse cx="13" cy="19.6" rx="4.8" ry="1.3" fill="${P.glass}" stroke="none"/>
    <path d="M8.5 14.2l2.5-2.2" stroke="${P.waterLight}" stroke-width="1.4"/>
    <rect x="22.8" y="10.2" width="4.4" height="3" rx=".6" fill="${P.led}" stroke-width="1"/>
    <circle cx="25" cy="18.5" r="2.1" fill="#ff8a65" stroke-width="1.2"/>`,

  'office-desk': `
    <rect x="3.5" y="10" width="3" height="18" rx=".8" fill="${P.metalLight}"/>
    <rect x="16" y="10" width="12.5" height="18" rx="1" fill="#e9edf2"/>
    <path d="M16 16h12.5M16 22h12.5" stroke-width="1.2"/>
    <path d="M20.5 13.4h3.5M20.5 19h3.5M20.5 25h3.5" stroke="${P.steel}" stroke-width="1.6"/>
    <rect x="1.8" y="7.5" width="28.4" height="3.6" rx="1.2" fill="${P.card}"/>`,

  bicycle: `
    <g fill="#dfe7ee"><circle cx="7.6" cy="21" r="5.9" stroke-width="2.2"/><circle cx="24.4" cy="21" r="5.9" stroke-width="2.2"/></g>
    <path d="M7.6 21 12 12h9.2L15 21zM15 21l-4-11.5M24.4 21 20.6 8" stroke="${P.red}" stroke-width="2.4"/>
    <path d="M8.2 8.8h6" stroke-width="3"/>
    <path d="M20.6 8h3.2a2 2 0 0 1 0 4" stroke-width="2"/>
    <circle cx="15" cy="21" r="1.8" fill="${P.yellow}" stroke-width="1.2"/>`,

  'rug-roll': `
    <g transform="rotate(-28 16 16)">
      <path d="M6 10.5h21a3 5.5 0 0 1 0 11H6z" fill="#cf5a4c"/>
      <path d="M22 10.5h3a3 5.5 0 0 1 0 11h-3a3 5.5 0 0 0 0-11z" fill="${P.tape}" stroke-width="1"/>
      <path d="M13 10.5a3 5.5 0 0 1 0 11" stroke-width="2.2" stroke-linecap="butt"/>
      <ellipse cx="6" cy="16" rx="3.8" ry="5.5" fill="${P.tape}"/>
      <path d="M6 18.6c-1.5 0-2-1.4-2-2.8s1-2.8 2.2-2.6 1.6 1.4 1.5 2.6-.8 1.2-1.2.4" stroke="#cf5a4c" stroke-width="1.3"/>
    </g>`,

  'storage-bin': `
    <path d="M4.5 11h23l-2 16.5h-19z" fill="#cdeefa"/>
    <path d="M6.2 18.5 13 16l5 3 7.8-2-1.1 9.7H7.3z" fill="#f2994a" stroke="none"/>
    <path d="M13 16.8l4 9.9h7.7l1.1-9.7-7.8 2z" fill="${P.green}" stroke="none"/>
    <path d="M4.5 11h23l-2 16.5h-19z"/>
    <rect x="2.5" y="6.5" width="27" height="4.8" rx="1.8" fill="${P.blue}"/>
    <path d="M6 11.3v3.5M26 11.3v3.5" stroke="#2a69ad" stroke-width="3"/>`,

  // ---- items that match a map
  'bbq-grill': `
    <path d="M10 18 6.5 29M22 18l3.5 11M16 19v7M8.4 25h15.2" stroke-width="2.2"/>
    <path d="M4 13.5h24c0 4.5-5.5 7.5-12 7.5S4 18 4 13.5z" fill="#4a5060"/>
    <path d="M4 13C4.5 7.5 9.5 4.5 16 4.5S27.5 7.5 28 13z" fill="${P.red}"/>
    <rect x="12.5" y="2" width="7" height="2.8" rx="1.2" fill="${P.wood}"/>
    <path d="M9 10c1-1.6 2.5-2.4 4.5-2.8" stroke="#ffb3a3" stroke-width="1.6"/>`,

  parasol: `
    <path d="M16 12v14" stroke-width="2.4"/>
    <rect x="9" y="25" width="14" height="4.4" rx="1.6" fill="${P.metal}"/>
    <path d="M2.5 15C3 8 9 3.5 16 3.5S29 8 29.5 15c-3-1.8-6-1.8-9 0-3-1.8-6-1.8-9 0-3-1.8-6-1.8-9 0z" fill="${P.red}"/>
    <path d="M11.5 15c0-5 1.6-9 4.5-11.5 2.9 2.5 4.5 6.5 4.5 11.5-3-1.8-6-1.8-9 0z" fill="${P.white}" stroke-width="1.2"/>
    <path d="M16 3.5V2" stroke-width="2.2"/>`,

  firewood: `
    <g fill="#f0c98f"><circle cx="16" cy="7.5" r="4.7"/><circle cx="11.2" cy="15.6" r="4.7"/><circle cx="20.8" cy="15.6" r="4.7"/><circle cx="6.8" cy="23.8" r="4.7"/><circle cx="16" cy="23.8" r="4.7"/><circle cx="25.2" cy="23.8" r="4.7"/></g>
    <g stroke="${P.woodDark}" stroke-width="1.2"><circle cx="16" cy="7.5" r="2"/><circle cx="11.2" cy="15.6" r="2"/><circle cx="20.8" cy="15.6" r="2"/><circle cx="6.8" cy="23.8" r="2"/><circle cx="16" cy="23.8" r="2"/><circle cx="25.2" cy="23.8" r="2"/></g>`,

  'piano-stool': `
    <rect x="14" y="12" width="4" height="14" fill="${P.metalLight}"/>
    <path d="M14 17h4M14 20.5h4" stroke-width="1.2"/>
    <path d="M7 28.5c1-3 4.5-4 9-4s8 1 9 4z" fill="#4a3428"/>
    <rect x="4" y="5" width="24" height="7.5" rx="3.5" fill="#b5404a"/>
    <path d="M8.5 8c2-.8 4-1 6.5-1" stroke="#f0959b" stroke-width="1.6"/>
    <rect x="5.5" y="11" width="21" height="2.8" rx="1" fill="#4a3428"/>`,

  'espresso-machine': `
    <path d="M5.2 27h3.6v2.6H5.2zM23.2 27h3.6v2.6h-3.6z" fill="#4a5060"/>
    <path d="M6.5 2.6h4.4v3.8H6.5zM13.8 2.6h4.4v3.8h-4.4zM21.1 2.6h4.4v3.8h-4.4z" fill="#fff" stroke-width="1.2"/>
    <rect x="3.4" y="6" width="25.2" height="19" rx="2.2" fill="${P.red}"/>
    <rect x="6.6" y="13.6" width="18.8" height="10.4" fill="#4a5060" stroke-width="1.2"/>
    <circle cx="16" cy="9.9" r="2.3" fill="${P.white}" stroke-width="1.2"/>
    <path d="M16 10l.9-1" stroke-width="1"/>
    <path d="M8.5 9.9h1.5M22 9.9h1.5" stroke="#ffd2ad" stroke-width="1.8"/>
    <path d="M8.6 13.6h5v2.8h-5zM18.4 13.6h5v2.8h-5z" fill="${P.metalLight}" stroke-width="1.2"/>
    <path d="M9 19.3h4.2v4H9zM18.8 19.3H23v4h-4.2z" fill="#fff" stroke-width="1.2"/>
    <rect x="2.6" y="23.3" width="26.8" height="4.4" rx="1.2" fill="${P.metalLight}"/>`,

  'coffee-sack': `
    <path d="M9.5 9C6 13 5 20 6.5 27a2.5 2.5 0 0 0 2.5 2h14a2.5 2.5 0 0 0 2.5-2c1.5-7 .5-14-3-18z" fill="#c99a5e"/>
    <path d="M11 8.5 8.5 3.5l4 1.5L16 2.5 19.5 5l4-1.5L21 8.5z" fill="#b5844a"/>
    <path d="M10 8.8h12" stroke="#8a4b2a" stroke-width="2.4"/>
    <ellipse cx="16" cy="19.5" rx="4.8" ry="6.2" fill="#6b3d22" transform="rotate(28 16 19.5)"/>
    <path d="M18.6 14.8c-1 2.5-.2 3.2-2.6 4.7s-1.6 2.2-2.6 4.7" stroke="#c99a5e" stroke-width="1.5"/>`,

  'ups-battery': `
    <rect x="6" y="5" width="5.5" height="4.5" rx="1" fill="${P.red}"/>
    <rect x="20.5" y="5" width="5.5" height="4.5" rx="1" fill="${P.metal}"/>
    <rect x="2.5" y="9" width="27" height="18.5" rx="2" fill="#4a5468"/>
    <rect x="2.5" y="22.5" width="27" height="5" rx="1.5" fill="${P.yellow}"/>
    <path d="M17.5 10.8 12 17h3.6L14 21.6 20 15.2h-3.6z" fill="${P.led}" stroke-width="1.2"/>
    <path d="M6 13.5h3M7.5 12v3M23 13.5h3" stroke="${P.white}" stroke-width="1.5"/>`,

  'monitor-box': `
    <path d="M2.5 9.5 6 4.5h23.5L26 9.5z" fill="#fff8ea"/>
    <path d="M26 9.5l3.5-5v18L26 28z" fill="#cfc3ac"/>
    <rect x="2.5" y="9.5" width="23.5" height="18.5" fill="#efe5d0"/>
    <path d="M12.5 22h3v3h-3z" fill="${P.steel}" stroke-width="1"/>
    <rect x="5.5" y="12.5" width="14" height="9.5" rx="1" fill="${P.water}" stroke-width="1.3"/>
    <path d="M8 17l3-2.5" stroke="${P.glass}" stroke-width="1.4"/>
    <path d="M22.8 21v-8M21.3 14.8l1.5-2 1.5 2" stroke="${P.red}" stroke-width="1.5"/>`,

  'apple-crate': `
    <g fill="${P.red}"><circle cx="8.5" cy="12.5" r="4.3"/><circle cx="23.5" cy="12.5" r="4.3"/><circle cx="16" cy="11" r="4.6"/></g>
    <path d="M16 7c0-1.8.6-3 1.8-4" stroke="${P.woodDeep}"/>
    <path d="M17 5.5c1.5-2 3.5-2.2 5-1.5-1 1.8-3 2.5-5 1.5z" fill="${P.green}" stroke-width="1.2"/>
    <path d="M13.6 9.8c.5-.9 1.2-1.3 2-1.4" stroke="#ffc2b5" stroke-width="1.4"/>
    <rect x="2.5" y="14.5" width="27" height="6" rx="1" fill="${P.card}"/>
    <rect x="2.5" y="22" width="27" height="6" rx="1" fill="${P.card}"/>
    <rect x="4" y="13.5" width="3.6" height="15.5" rx=".8" fill="${P.wood}"/>
    <rect x="24.4" y="13.5" width="3.6" height="15.5" rx=".8" fill="${P.wood}"/>`,

  'bronze-bell': `
    <path d="M12.5 7V5a3.5 3.2 0 0 1 7 0v2" stroke-width="2.4"/>
    <path d="M6.5 27C8 22 8 18 8.5 14S11.5 6.5 16 6.5 23 10 23.5 14s.5 8 2 13z" fill="#8fa36a"/>
    <path d="M8.6 13.5h14.8l.3 3H8.3z" fill="#d9b04f" stroke="none"/>
    <circle cx="16" cy="20.8" r="2.6" fill="#d9b04f" stroke-width="1.2"/>
    <path d="M11.5 11c.5-1 1.2-1.7 2.2-2" stroke="#d3e0ae" stroke-width="1.5"/>
    <path d="M6.5 27C8 22 8 18 8.5 14S11.5 6.5 16 6.5 23 10 23.5 14s.5 8 2 13z"/>
    <rect x="5" y="25.5" width="22" height="3.8" rx="1.4" fill="#73864f"/>`,

  'live-fish-tub': `
    <ellipse cx="16" cy="14" rx="13.4" ry="4.8" fill="#f07a62"/>
    <ellipse cx="16" cy="14.2" rx="10.6" ry="3.2" fill="${P.water}" stroke-width="1.2"/>
    <path d="M9 14.6C9.4 8.4 13.4 4.6 18.2 5.4L22.4 2.6 22 7.2l2.8 3.4-4.4-.4c-2.2.6-3.6 2-4 4.6z" fill="#b9c6d2"/>
    <circle cx="12.2" cy="10.8" r=".95" fill="#2a2a2a" stroke="none"/>
    <path d="M5.6 14.4c2-1.3 3.8-1.3 5.4 0s3.4 1.3 5 0 3.4-1.3 5 0 3.4 1.3 5.4 0c-.6 1.8-4.8 3.1-10.4 3.1s-9.8-1.3-10.4-3.1z" fill="${P.waterLight}" stroke-width="1.1"/>
    <path d="M2.6 14.2c.6 2.7 6.2 4.7 13.4 4.7s12.8-2 13.4-4.7l-3 12.6c-.6 1.8-4.8 3-10.4 3S6.2 28.6 5.6 26.8z" fill="${P.red}"/>
    <path d="M10 21.4c3.8.7 8.2.7 12 0v5c-3.8.7-8.2.7-12 0z" fill="#fff" stroke-width="1.2"/>
    <path d="M12.6 24.2c1.4-1.5 3.6-1.5 4.8 0-1.2 1.5-3.4 1.5-4.8 0zM17.4 24.2l1.9-1.2v2.4z" fill="${P.blue}" stroke="none"/>`,

  coral: `
    <path d="M16 26V15M16 21 8.5 15V8.5M8.5 14 4.5 11M16 19l7.5-5V7M23.5 13.5l4-3M16 15l-3.5-5V5M16 14l3-5V3.5" stroke-width="5.8"/>
    <path d="M16 26V15M16 21 8.5 15V8.5M8.5 14 4.5 11M16 19l7.5-5V7M23.5 13.5l4-3M16 15l-3.5-5V5M16 14l3-5V3.5" stroke="#ff8f86" stroke-width="2.8"/>
    <path d="M5 29c.5-3.5 4-5 11-5s10.5 1.5 11 5z" fill="${P.metal}"/>`,

  'cement-bag': `
    <path d="M5.5 8.5C12 5.5 20 5.5 26.5 8.5c1.8 5 1.8 11 0 16-6.5 3-14.5 3-21 0-1.8-5-1.8-11 0-16z" fill="#d9d3c5"/>
    <path d="M9 12h14v9H9z" fill="#5b7fb0" stroke-width="1.3"/>
    <path d="M11 17.2h3.2v2H11zM15 17.2h2.2v2H15zM18 17.2h3.2v2H18zM11 14.2h2.2v2H11zM14 14.2h3.2v2H14zM18 14.2h3.2v2H18z" fill="#fff" stroke="none"/>
    <path d="M2 7.5h4.2v18H2zM25.8 7.5H30v18h-4.2z" fill="#b3ab99"/>
    <path d="M4.1 10.5v12M27.9 10.5v12" stroke="#fff" stroke-width="1.2" stroke-dasharray="1.2 2.2"/>`,

  'traffic-cones': `
    <path d="M14 3h4l6 22H8z" fill="#ff7f32"/>
    <path d="M12.1 10h7.8l1.2 4.4H10.9z" fill="#fff" stroke="none"/>
    <path d="M9.7 18.7h12.6l.8 3H8.9z" fill="#fff" stroke="none"/>
    <path d="M14 3h4l6 22H8z"/>
    <rect x="5.5" y="21.5" width="21" height="3.6" rx="1.2" fill="#ff7f32"/>
    <rect x="3.5" y="25.3" width="25" height="4" rx="1.4" fill="#4a5060"/>`,

  'sun-lounger': `
    <path d="M7 21v6.5M25 21v6.5M14 21v6.5" stroke-width="2.4"/>
    <path d="M12.5 18.5 5 7" stroke-width="5.8"/><path d="M12.5 18.5 5 7" stroke="#35b3a2" stroke-width="2.8"/>
    <rect x="10.5" y="15.5" width="19" height="4" rx="1.8" fill="#35b3a2"/>
    <path d="M16 16.3v2.4M20.5 16.3v2.4M25 16.3v2.4" stroke="#e9f5f3" stroke-width="1.6"/>
    <rect x="3" y="19.5" width="27" height="3" rx="1.2" fill="${P.card}"/>
    <rect x="3" y="6.5" width="7" height="4.2" rx="2" fill="#ff9a3c" transform="rotate(57 6.5 8.6)"/>`,

  'lift-chair': `
    <path d="M13.6 4.5h4.8V13h-4.8z" fill="${P.metalLight}" stroke-width="1.3"/>
    <rect x="9.5" y="1.6" width="13" height="3.8" rx="1.6" fill="#6b7488" stroke-width="1.3"/>
    <path d="M6 24.5h3.8v5H6zM22.2 24.5H26v5h-3.8z" fill="${P.metalLight}" stroke-width="1.3"/>
    <rect x="4.2" y="11" width="23.6" height="11.4" rx="2.6" fill="${P.blue}"/>
    <path d="M16 11.8v9.8" stroke-width="1.2" stroke-linecap="butt"/>
    <path d="M7 13.6h6M19 13.6h6" stroke="#8cc0f5" stroke-width="1.3"/>
    <rect x="3" y="16" width="26" height="2.8" rx="1.4" fill="${P.yellow}" stroke-width="1"/>
    <rect x="2.4" y="20.6" width="27.2" height="5.2" rx="2.2" fill="#63aaf0"/>`,

  'tea-basket': `
    <path d="M5 14C6 8 10 4.5 16 4.5S26 8 27 14z" fill="${P.green}"/>
    <path d="M9 13c-1.5-4 1-7 4.5-8.5 1.5 3.5.5 7-4.5 8.5zM16 13c-1-5 1-8 4.5-9.5 2 4 .5 8-4.5 9.5z" fill="#8fda7f" stroke-width="1.2"/>
    <path d="M4 14h24l-3.5 14.5h-17z" fill="#e0b870"/>
    <path d="M5.5 19h21M6.7 23.8h18.6" stroke="#a8783c" stroke-width="1.3" stroke-linecap="butt"/>
    <path d="M10.5 15l1.2 13M16 15v13M21.5 15l-1.2 13" stroke="#a8783c" stroke-width="1.3" stroke-linecap="butt"/>
    <path d="M4 14h24l-3.5 14.5h-17z"/>
    <rect x="2.5" y="12" width="27" height="3.8" rx="1.6" fill="${P.wood}"/>`,

  'cable-drum': `
    <ellipse cx="22" cy="16" rx="6.8" ry="13" fill="${P.wood}"/>
    <path d="M10 7.6h12a4.4 8.4 0 0 1 0 16.8H10z" fill="#4a5060" stroke="none"/>
    <path d="M14.2 7.6a4.4 8.4 0 0 1 0 16.8M18.2 7.6a4.4 8.4 0 0 1 0 16.8" stroke="#8d99a6" stroke-width="1.3" stroke-linecap="butt"/>
    <path d="M10 7.6h12a4.4 8.4 0 0 1 0 16.8H10z"/>
    <ellipse cx="10" cy="16" rx="6.8" ry="13" fill="${P.card}"/>
    <ellipse cx="10" cy="16" rx="4.2" ry="8.8" fill="${P.cardSide}" stroke="${P.cardDark}" stroke-width="1.2"/>
    <ellipse cx="10" cy="16" rx="1.9" ry="3.6" fill="${P.metalLight}"/>`,

  'paddle-bundle': `
    <g transform="rotate(24 16 16)">
      <path d="M11.5 6v20M20.5 6v20" stroke-width="4.6"/>
      <path d="M11.5 6v20M20.5 6v20" stroke="${P.metalLight}" stroke-width="1.8"/>
      <path d="M8 1.5h7V8c0 2.2-7 2.2-7 0zM8 30.5h7V24c0-2.2-7-2.2-7 0z" fill="${P.yellow}"/>
      <path d="M17 1.5h7V8c0 2.2-7 2.2-7 0zM17 30.5h7V24c0-2.2-7-2.2-7 0z" fill="${P.blue}"/>
      <rect x="8.5" y="14.2" width="15" height="3.6" rx="1.2" fill="${P.red}"/>
    </g>`,

  'life-vest-sack': `
    <path d="M13.6 7 11 2.6h10L18.4 7z" fill="${P.blue}"/>
    <circle cx="16" cy="18" r="11.5" fill="#ff9142"/>
    <path d="M9.8 11.5h4l2.2 3.6 2.2-3.6h4l1 13.2H8.8z" fill="${P.yellow}" stroke-width="1.3"/>
    <path d="M9 18.2h14v3.2H9z" fill="${P.white}" stroke-width="1.1"/>
    <path d="M4.7 15.8 18.2 29.3M4.7 20.2 18.2 6.7M7.9 9.9 24.1 26.1M7.9 26.1 24.1 9.9M13.8 6.7 27.3 20.2M13.8 29.3 27.3 15.8" stroke="#2f62a8" stroke-width="1.1" stroke-linecap="butt"/>
    <circle cx="16" cy="18" r="11.5"/>
    <rect x="11.6" y="5.7" width="8.8" height="2.8" rx="1.4" fill="${P.white}" stroke-width="1.3"/>`,

  // ---- everyday cargo added in 2.23 and 2.24 (sources in tools/items/)
  dresser: `
    <path d="M8 27v2.5M24 27v2.5" stroke-width="2.2"/>
    <rect x="5" y="6" width="22" height="21.5" rx="1.5" fill="${P.wood}"/>
    <rect x="4" y="3.5" width="24" height="3" rx="1" fill="${P.woodDark}"/>
    <rect x="7.5" y="8.5" width="17" height="5" rx=".8" fill="${P.woodLight}" stroke-width="1.2"/>
    <rect x="7.5" y="14.8" width="17" height="5" rx=".8" fill="${P.woodLight}" stroke-width="1.2"/>
    <rect x="7.5" y="21.1" width="17" height="5" rx=".8" fill="${P.woodLight}" stroke-width="1.2"/>
    <g fill="${P.woodDeep}" stroke-width="1"><circle cx="16" cy="11" r="1"/><circle cx="16" cy="17.3" r="1"/><circle cx="16" cy="23.6" r="1"/></g>`,

  nightstand: `
    <path d="M10 27v2.5M22 27v2.5" stroke-width="2.2"/>
    <rect x="7.5" y="10" width="17" height="17.5" rx="1.5" fill="${P.wood}"/>
    <rect x="6.5" y="7.5" width="19" height="3" rx="1" fill="${P.woodDark}"/>
    <rect x="10" y="13" width="12" height="5" rx=".8" fill="${P.woodLight}" stroke-width="1.2"/>
    <circle cx="16" cy="15.5" r="1" fill="${P.woodDeep}" stroke-width="1"/>
    <rect x="10" y="20" width="12" height="5" rx=".8" fill="${P.woodDeep}" stroke-width="1.2"/>`,

  armchair: `
    <path d="M9 24v3.5M23 24v3.5" stroke-width="2.2"/>
    <rect x="8" y="5" width="16" height="13" rx="3" fill="#5f8fc9"/>
    <rect x="7" y="15.5" width="18" height="7.5" rx="2" fill="#79a6dc"/>
    <rect x="3.5" y="11" width="6" height="13.5" rx="3" fill="#4f7cb5"/>
    <rect x="22.5" y="11" width="6" height="13.5" rx="3" fill="#4f7cb5"/>`,

  'kimchi-fridge': `
    <rect x="3" y="11" width="26" height="17.5" rx="2" fill="#eef3f8"/>
    <rect x="3" y="7" width="12.5" height="4.5" rx="1.2" fill="#dfe6ee"/>
    <rect x="16.5" y="7" width="12.5" height="4.5" rx="1.2" fill="#dfe6ee"/>
    <path d="M6.5 14.5h6M19.5 14.5h6" stroke-width="2"/>
    <rect x="11" y="19.5" width="10" height="3.5" rx=".7" fill="#5c6b7a" stroke-width="1"/>
    <circle cx="18.6" cy="21.25" r=".9" fill="${P.led}" stroke="none"/>`,

  'pc-tower': `
    <rect x="9" y="3" width="14" height="26" rx="2" fill="#3d4452"/>
    <rect x="11.5" y="6" width="9" height="2.2" rx=".5" fill="#6b7482" stroke-width="1"/>
    <rect x="11.5" y="10" width="9" height="2.2" rx=".5" fill="#6b7482" stroke-width="1"/>
    <path d="M12 16h8M12 18.5h8" stroke="#8d99a6" stroke-width="1"/>
    <circle cx="16" cy="24" r="2" fill="${P.led}" stroke-width="1.2"/>`,

  fan: `
    <path d="M16 18v9" stroke-width="2.2"/>
    <ellipse cx="16" cy="28" rx="6.5" ry="1.8" fill="#dfe6ee"/>
    <circle cx="16" cy="11" r="9" fill="#e8f4fd"/>
    <path d="M16 11c-1.5-3.5-.5-6.5 2.5-7 1.8 3 .3 6-2.5 7zM16 11c3.7-.6 6.5.8 6.6 3.8-3.3 1.2-6-.6-6.6-3.8zM16 11c-2.3 3-5.3 4-7.8 2.2.6-3.4 4-4.2 7.8-2.2z" fill="${P.blue}" stroke-width="1.1"/>
    <circle cx="16" cy="11" r="9"/>
    <circle cx="16" cy="11" r="1.6" fill="#fff" stroke-width="1"/>`,

  ladder: `
    <path d="M11.4 8h9.2M10.8 13h10.4M10.3 18h11.4M9.7 23h12.6" stroke-width="2"/>
    <path d="M9 3h3L9 29H6z" fill="${P.metalLight}"/>
    <path d="M20 3h3l3 26h-3z" fill="${P.metalLight}"/>`,

  'book-box': `
    <rect x="7" y="6" width="4.5" height="9" rx=".6" fill="${P.red}"/>
    <rect x="12" y="4" width="4.5" height="11" rx=".6" fill="${P.blue}"/>
    <rect x="17" y="7" width="4.5" height="8" rx=".6" fill="${P.green}"/>
    <rect x="22" y="5.5" width="3.5" height="9.5" rx=".6" fill="${P.yellow}"/>
    <path d="M4 13 2 9.5h7.5L11 13M28 13l2-3.5h-7.5L21 13" fill="${P.cardSide}"/>
    <path d="M4 13h24v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="${P.card}"/>
    <rect x="13.2" y="13.8" width="5.6" height="14.4" fill="${P.tape}" stroke="none"/>
    <path d="M4 13h24v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>`,

  bedding: `
    <path d="M4 14c0-4 5-6 12-6s12 2 12 6v9c0 3-5 5-12 5S4 26 4 23z" fill="#9fc5e8"/>
    <g fill="#fff" stroke="none"><circle cx="9" cy="18" r="1.2"/><circle cx="23" cy="17.5" r="1.2"/><circle cx="11" cy="24.5" r="1"/><circle cx="21" cy="24.5" r="1"/></g>
    <path d="M16 8v20" stroke="#5a7fb0" stroke-width="3"/>
    <path d="M13.5 8.5c-3-4-7-3-6.2.2 1 2 4 1.8 6.2-.2zM18.5 8.5c3-4 7-3 6.2.2-1 2-4 1.8-6.2-.2z" fill="#5a7fb0"/>
    <circle cx="16" cy="8.5" r="2.3" fill="#5a7fb0"/>`,

  'clothes-rack': `
    <path d="M8.5 6.5 10 5h3l1.5 1.5L15 18H8z" fill="${P.red}"/>
    <path d="M14 6.5 15.5 5h3L20 6.5 21 20h-8z" fill="${P.blue}"/>
    <path d="M19.5 6.5 21 5h2.5L24 6.5 24.5 17H19z" fill="${P.yellow}"/>
    <path d="M5 4h22M6 4v23M26 4v23" stroke-width="2"/>
    <path d="M3 27h6M23 27h6" stroke-width="2.4"/>`,

  'rice-cooker': `
    <path d="M6 13h20v12a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="${P.white}"/>
    <path d="M5 13c0-5 5-7 11-7s11 2 11 7z" fill="#b83a3a"/>
    <rect x="13" y="4" width="6" height="3" rx="1" fill="#3d4452" stroke-width="1.2"/>
    <rect x="11" y="17" width="10" height="5" rx="1" fill="#3d4452" stroke-width="1.2"/>
    <rect x="13" y="18.8" width="4" height="1.4" fill="${P.led}" stroke="none"/>
    <path d="M3 18h3M26 18h3" stroke-width="2.4"/>`,

  'air-purifier': `
    <rect x="9" y="5" width="14" height="24" rx="2" fill="${P.white}"/>
    <ellipse cx="16" cy="5.5" rx="5.5" ry="1.6" fill="${P.metalLight}" stroke-width="1.2"/>
    <path d="M12 16h8M12 19h8M12 22h8M12 25h8" stroke="${P.metalDark}" stroke-width="1.2"/>
    <rect x="13" y="9" width="6" height="3" rx=".8" fill="#3d4452" stroke-width="1"/>
    <circle cx="16" cy="10.5" r=".9" fill="${P.water}" stroke="none"/>`,

  vanity: `
    <path d="M7 27v2.5M25 27v2.5" stroke-width="2.2"/>
    <rect x="9" y="2.5" width="14" height="13" rx="6" fill="${P.white}"/>
    <rect x="11.5" y="5" width="9" height="8.5" rx="4" fill="${P.glass}" stroke-width="1.2"/>
    <path d="M14 7.5l3-1.5" stroke="#fff" stroke-width="1.2"/>
    <rect x="3" y="15.5" width="26" height="3" rx="1" fill="#e0cfb6"/>
    <rect x="4.5" y="18.5" width="8" height="9" rx=".8" fill="${P.white}" stroke-width="1.2"/>
    <rect x="19.5" y="18.5" width="8" height="9" rx=".8" fill="${P.white}" stroke-width="1.2"/>
    <g fill="${P.cardDark}" stroke="none"><circle cx="8.5" cy="21.5" r="1"/><circle cx="23.5" cy="21.5" r="1"/><circle cx="8.5" cy="25" r="1"/><circle cx="23.5" cy="25" r="1"/></g>`,

  'low-table': `
    <path d="M7 18v9M25 18v9" stroke-width="2.6"/>
    <path d="M10.5 18v6M21.5 18v6" stroke-width="2"/>
    <path d="M3 14.5 9 10h14l6 4.5z" fill="${P.wood}"/>
    <rect x="3" y="14.5" width="26" height="3.5" rx="1" fill="${P.woodDark}"/>`,

  'drawer-cart': `
    <rect x="8" y="3" width="16" height="26" rx="1.5" fill="${P.white}"/>
    <rect x="10" y="5" width="12" height="5" rx=".8" fill="#dfe9ee" stroke-width="1.1"/>
    <rect x="10" y="11.5" width="12" height="5" rx=".8" fill="#dfe9ee" stroke-width="1.1"/>
    <rect x="10" y="18" width="12" height="5" rx=".8" fill="#dfe9ee" stroke-width="1.1"/>
    <rect x="10" y="24.5" width="12" height="3" rx=".8" fill="#dfe9ee" stroke-width="1.1"/>
    <path d="M14 8h4M14 14.5h4M14 21h4" stroke="${P.metalDark}" stroke-width="1.4"/>`,

  'guitar-case': `
    <path d="M17.5 13.5 27 4l2 2-9.5 9.5z" fill="#3d4452"/>
    <circle cx="11.5" cy="21" r="8" fill="#3d4452"/>
    <circle cx="16" cy="16" r="5.6" fill="#3d4452"/>
    <path d="M7 25.5a6.3 6.3 0 0 1 0-9M12 12.5a4.3 4.3 0 0 1 7 0" stroke="${P.metalLight}" stroke-width="1.1"/>
    <rect x="9" y="17.5" width="4" height="2.4" rx=".6" fill="#d9b86b" stroke-width="1" transform="rotate(-45 11 18.7)"/>`,

  'drying-rack': `
    <path d="M7 4v24M25 4v24" stroke-width="2.4"/>
    <path d="M7 8h18M7 12h18M7 16h18M7 20h18M7 24h18" stroke="${P.metal}" stroke-width="1.3"/>
    <rect x="5.5" y="2" width="3" height="3.5" rx="1" fill="${P.blue}" stroke-width="1.1"/>
    <rect x="23.5" y="2" width="3" height="3.5" rx="1" fill="${P.blue}" stroke-width="1.1"/>
    <rect x="5.5" y="26.5" width="3" height="3.5" rx="1" fill="${P.blue}" stroke-width="1.1"/>
    <rect x="23.5" y="26.5" width="3" height="3.5" rx="1" fill="${P.blue}" stroke-width="1.1"/>`,

  'shoe-cabinet': `
    <rect x="6" y="3" width="20" height="26" rx="1.5" fill="#e8dfd0"/>
    <rect x="8" y="5" width="7.5" height="22" rx=".8" fill="#f6f0e4" stroke-width="1.2"/>
    <rect x="16.5" y="5" width="7.5" height="22" rx=".8" fill="#f6f0e4" stroke-width="1.2"/>
    <path d="M14 13v4M18 13v4" stroke="${P.metalDark}" stroke-width="1.6"/>
    <path d="M5 3h22" stroke-width="2.2"/>`,

  'golf-bag': `
    <path d="M12.5 8 10.5 5.2M16 8V5M19.5 8 21.5 5.2" stroke-width="1.8"/>
    <g fill="${P.metalLight}" stroke-width="1.1"><ellipse cx="10.5" cy="5" rx="2" ry="1.3"/><ellipse cx="21.5" cy="5" rx="2" ry="1.3"/></g>
    <circle cx="16" cy="4" r="1.8" fill="#3d4452" stroke-width="1.1"/>
    <path d="M12 12c-6 4-6 10 0 14" stroke-width="4"/>
    <path d="M12 12c-6 4-6 10 0 14" stroke="#7d8da3" stroke-width="1.6"/>
    <path d="M10 8h12v18a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3z" fill="#1f3a5f"/>
    <rect x="9.5" y="7" width="13" height="3" rx="1" fill="${P.white}"/>
    <rect x="13" y="14" width="6" height="9" rx="1.2" fill="#2d5a8f" stroke-width="1.2"/>`,

  'standing-ac': `
    <rect x="10" y="2" width="12" height="27.5" rx="2" fill="${P.white}"/>
    <path d="M12 5h8M12 7h8M12 9h8" stroke="${P.metalDark}" stroke-width="1.2"/>
    <rect x="12" y="11.5" width="8" height="12" rx="1" fill="#e6e9ec" stroke-width="1.1"/>
    <rect x="13.5" y="14" width="5" height="2.5" rx=".5" fill="#3d4452" stroke="none"/>
    <path d="M14.5 15.2h3" stroke="${P.water}" stroke-width="1"/>
    <path d="M12 26h8" stroke="${P.metalDark}" stroke-width="1.2"/>`,

  // ---- funpark cargo (contract c16)
  'carousel-horse': `
    <path d="M16 3v26" stroke-width="2.6"/>
    <path d="M16 3v26" stroke="#e3b341" stroke-width="1.2"/>
    <ellipse cx="16" cy="29" rx="5" ry="1.4" fill="#e3b341"/>
    <path d="M12 18.5 9.5 23M15 19l-1.5 4.5M20 19l2.5 3.5M22.5 18l3 2" stroke-width="2"/>
    <path d="M8 13c0-2.5 2-4 4.5-4h7c1 0 1.7-.6 2.2-1.4L24 4.5c1.6-.4 3.2.4 3.5 2l.5 2.6-2.2.8-1.4-1.2-1.4 3.6c-.4 1-.6 2-.6 3V17c0 1.6-1.4 3-3 3h-7C9.4 20 8 18.6 8 17z" fill="${P.white}"/>
    <path d="M21.5 7.5c1.6-1.4 2.6-2.3 3.5-3l-.4 4-2 3.5z" fill="#e3b341" stroke-width="1.1"/>
    <path d="M8.5 12.5 4.5 15l1 2 3-1.5" fill="#e3b341" stroke-width="1.1"/>
    <rect x="12" y="11" width="7" height="4" rx="1.2" fill="${P.red}" stroke-width="1.1"/>
    <circle cx="25.4" cy="6.6" r=".7" fill="${INK}" stroke="none"/>`,

  'claw-machine': `
    <rect x="7" y="3" width="18" height="5" rx="1.5" fill="#c94f82"/>
    <g fill="#ffcf4d" stroke="none"><circle cx="11" cy="5.5" r="1"/><circle cx="16" cy="5.5" r="1"/><circle cx="21" cy="5.5" r="1"/></g>
    <rect x="7.5" y="8" width="17" height="10" fill="${P.glass}"/>
    <g stroke-width="1"><circle cx="11.5" cy="15.5" r="2" fill="#7fd1ae"/><circle cx="16" cy="16" r="2" fill="#ffcf4d"/><circle cx="20.5" cy="15.5" r="2" fill="#9fb8ff"/></g>
    <path d="M18 8v3.5M16.5 13l1.5-1.5 1.5 1.5" stroke="${P.steel}" stroke-width="1.1"/>
    <rect x="7.5" y="8" width="17" height="10"/>
    <rect x="7" y="18" width="18" height="11" rx="1.5" fill="#f27aa8"/>
    <rect x="7" y="18" width="18" height="3" rx="1" fill="#fff3e0"/>
    <circle cx="12" cy="19.5" r="1" fill="${P.red}" stroke-width="1"/>
    <rect x="10" y="23" width="6" height="4" rx=".6" fill="#3d4452" stroke-width="1.1"/>`,

  'bumper-car': `
    <path d="M22 18V3" stroke-width="2.4"/>
    <path d="M22 18V3" stroke="${P.metalLight}" stroke-width="1"/>
    <circle cx="22" cy="3" r="1.4" fill="${P.yellow}" stroke-width="1"/>
    <path d="M17 14V9.5c0-1 .8-1.8 1.8-1.8h4.4c1 0 1.8.8 1.8 1.8V14z" fill="#3d4452"/>
    <path d="M4.5 16.5c0-1.4 1.1-2.5 2.5-2.5h18c1.4 0 2.5 1.1 2.5 2.5V21H4.5z" fill="${P.red}"/>
    <path d="M10 14l1.5-3" stroke-width="1.6"/>
    <ellipse cx="11.8" cy="10.6" rx="2" ry=".8" fill="#3d4452" stroke-width="1.1"/>
    <rect x="2.5" y="20" width="27" height="6" rx="3" fill="#3d4452"/>
    <circle cx="16" cy="17.5" r="1.8" fill="#fff" stroke-width="1"/>`,

  'teddy-bear': `
    <circle cx="9.5" cy="5.5" r="2.8" fill="#c98a4b"/><circle cx="22.5" cy="5.5" r="2.8" fill="#c98a4b"/>
    <ellipse cx="16" cy="22" rx="9" ry="7.5" fill="#c98a4b"/>
    <ellipse cx="16" cy="23" rx="5" ry="4.5" fill="#f0c896" stroke-width="1.2"/>
    <circle cx="16" cy="11" r="7.5" fill="#c98a4b"/>
    <ellipse cx="16" cy="13.5" rx="3.2" ry="2.4" fill="#f0c896" stroke-width="1.1"/>
    <ellipse cx="16" cy="12.6" rx="1.1" ry=".8" fill="${INK}" stroke="none"/>
    <g fill="${INK}" stroke="none"><circle cx="12.8" cy="9.6" r=".9"/><circle cx="19.2" cy="9.6" r=".9"/></g>
    <path d="M13 18.5l3 1.2 3-1.2v3l-3-1.2-3 1.2z" fill="#f27aa8" stroke-width="1.1"/>`,

  'mascot-head': `
    <ellipse cx="9" cy="7" rx="3" ry="5" fill="#ffd2e1" transform="rotate(-18 9 7)"/>
    <ellipse cx="23" cy="7" rx="3" ry="5" fill="#ffd2e1" transform="rotate(18 23 7)"/>
    <circle cx="16" cy="18" r="11.5" fill="#ffd2e1"/>
    <g fill="#fff" stroke-width="1.1"><ellipse cx="12" cy="16" rx="2.6" ry="3.2"/><ellipse cx="20" cy="16" rx="2.6" ry="3.2"/></g>
    <g fill="${INK}" stroke="none"><circle cx="12.4" cy="16.6" r="1.4"/><circle cx="20.4" cy="16.6" r="1.4"/></g>
    <g fill="#f27aa8" stroke="none"><ellipse cx="8.5" cy="21" rx="2" ry="1.2"/><ellipse cx="23.5" cy="21" rx="2" ry="1.2"/></g>
    <path d="M13 22.5c1.6 2 4.4 2 6 0" fill="${P.red}" stroke-width="1.2"/>`,

  'cotton-candy': `
    <ellipse cx="16" cy="9" rx="10" ry="6.5" fill="#dff3fb"/>
    <ellipse cx="16" cy="11" rx="6.5" ry="3" fill="#ffb3d1" stroke="none"/>
    <path d="M5 13.5h22l-1.5 3h-19z" fill="${P.metalLight}"/>
    <rect x="6" y="16.5" width="20" height="9.5" rx="1" fill="#fff7fb"/>
    <path d="M10 17v9M14 17v9M18 17v9M22 17v9" stroke="#f27aa8" stroke-width="2"/>
    <rect x="6" y="16.5" width="20" height="9.5" rx="1"/>
    <g fill="#3d4452"><circle cx="10" cy="27.5" r="2"/><circle cx="22" cy="27.5" r="2"/></g>`,

  'helium-tank': `
    <path d="M14.5 5.5V3.5h3v2" fill="${P.metal}"/>
    <path d="M17.5 4.5h3" stroke-width="1.6"/>
    <circle cx="16" cy="3" r="1.3" fill="${P.red}" stroke-width="1"/>
    <path d="M10.5 11c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5v16a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z" fill="#9fd8e8"/>
    <rect x="10.5" y="15" width="11" height="7" fill="#fff" stroke-width="1.2"/>
    <g stroke="none"><circle cx="13.5" cy="18" r="1.3" fill="#f27aa8"/><circle cx="16" cy="17.3" r="1.3" fill="#ffcf4d"/><circle cx="18.5" cy="18" r="1.3" fill="#7fd1ae"/></g>`,
};

// ---------------------------------------------------------- loading equipment
export const EQUIPMENT = {
  // A ratchet strap: orange webbing with a steel buckle and end hooks.
  strap: `
    <path d="M3.5 22c5-7 9 1 12.5-5s8-7 12.5-9" stroke-width="5.6"/>
    <path d="M3.5 22c5-7 9 1 12.5-5s8-7 12.5-9" stroke="#ffb020" stroke-width="3"/>
    <rect x="12.5" y="14" width="7" height="6" rx="1.2" fill="${P.metal}" transform="rotate(-35 16 17)"/>
    <circle cx="3.5" cy="22" r="1.8" fill="${P.metal}"/>
    <circle cx="28.5" cy="8" r="1.8" fill="${P.metal}"/>`,

  // A plywood panel between two steel posts.
  divider: `
    <rect x="4" y="5" width="3" height="21" rx="1" fill="${P.metal}"/>
    <rect x="25" y="5" width="3" height="21" rx="1" fill="${P.metal}"/>
    <rect x="6.5" y="7" width="19" height="16" rx="1" fill="#e0b07a"/>
    <path d="M9 11c3 1 7-1 11 0M10 15c3 1 8-1 12 0M9 19c3 1 6-1 10 0" stroke="#b9834d" stroke-width="1.1"/>
    <path d="M2.5 27h7M22.5 27h7" stroke-width="2.2"/>`,

  // A wooden deck on springs.
  pallet: `
    <path d="M7 11l-2 2 4 2-4 2 4 2-2 2M16 11l-2 2 4 2-4 2 4 2-2 2M25 11l-2 2 4 2-4 2 4 2-2 2" stroke="${P.motion}" stroke-width="1.8"/>
    <rect x="3" y="7" width="26" height="4" rx="1" fill="#d9a066"/>
    <path d="M11.7 7v4M20.3 7v4" stroke-width="1.2"/>
    <rect x="3" y="21" width="26" height="4" rx="1" fill="#b9834d"/>
    <path d="M5 25v2.5M16 25v2.5M27 25v2.5" stroke-width="2.4"/>`,

  // A blue steel rack: grey deck with a yellow lip, a box on top and one below.
  shelf: `
    <rect x="9" y="18" width="10" height="9" rx="1" fill="${P.card}"/>
    <rect x="11" y="6" width="12" height="8" rx="1" fill="${P.cardSide}"/>
    <rect x="3" y="14" width="26" height="3.2" rx="1" fill="${P.metal}"/>
    <path d="M3.5 13.2v-1.6M28.5 13.2v-1.6" stroke="#f2b632" stroke-width="2.2"/>
    <path d="M5 17.5V28M27 17.5V28" stroke="#3d6fb3" stroke-width="3"/>
    <path d="M2.5 28.5h5M24.5 28.5h5" stroke-width="2"/>`,

  // A green cargo net in a steel frame, standing on a fence rail.
  netFence: `
    <path d="M7 6v15M25 6v15M10.6 7.5v13M14.2 7.5v13M17.8 7.5v13M21.4 7.5v13M7 10.5h18M7 14h18M7 17.5h18" stroke="#2fa36b" stroke-width="1.2"/>
    <path d="M6 5.5h20" stroke-width="2.4"/>
    <path d="M6 5.5V22M26 5.5V22" stroke="${P.steel}" stroke-width="2.6"/>
    <rect x="3" y="21" width="26" height="6" rx="1" fill="${P.metalLight}"/>
    <path d="M3 24h26" stroke="#ff8a1f" stroke-width="1.4"/>`,
};

// ------------------------------------------- item traits (data/items.js traitsOf)
export const TRAITS = {
  // 액체가 출렁임: a glass with a wave of water.
  'trait-slosh': `
    <path d="M8 5h16l-2 23H10z" fill="#e8f6fd"/>
    <path d="M8.95 15.5c2.3-1.8 4.7 1.8 7.05 0s4.7 1.8 7.05 0L22 28H10z" fill="${P.water}"/>
    <path d="M12 20.5c1 .8 2 .8 3 0" stroke="#bfe6ff" stroke-width="1.3"/>`,

  // 무게중심 높음: a tall box with its centre-of-mass mark near the top.
  'trait-top-heavy': `
    <path d="M5 28.5h22" stroke-width="2"/>
    <rect x="10" y="3" width="12" height="25" rx="1.5" fill="#f2c14e"/>
    <circle cx="16" cy="9" r="3.4" fill="#fff"/>
    <path d="M16 5.6V9h3.4A3.4 3.4 0 0 0 16 5.6zM16 12.4V9h-3.4a3.4 3.4 0 0 0 3.4 3.4z" fill="${INK}"/>`,

  // 쉽게 넘어짐: a thin box tipping over, with motion marks.
  'trait-tippy': `
    <path d="M4 28.5h22" stroke-width="2"/>
    <rect x="10" y="4" width="7" height="24" rx="1.5" fill="#f28b7a" transform="rotate(16 14 28)"/>
    <path d="M12 6c-1.5 1.5-2.5 3-3 5M9 4c-1.8 1.4-3 3-3.8 5" stroke="${P.red}" stroke-width="1.6"/>`,

  // 잘 미끄러짐: an ice cube sliding.
  'trait-slippery': `
    <path d="M8 12 17 8l9 4v11l-9 4-9-4z" fill="${P.glass}"/>
    <path d="M8 12l9 4 9-4M17 16v11" stroke-width="1.2"/>
    <path d="M11 14.5l2.2 1" stroke="${P.shine}" stroke-width="1.6"/>
    <path d="M2 18h3.5M1 22h4.5" stroke="#4a9fc4" stroke-width="1.6"/>`,

  // 잘 안 미끄러짐: a magnet.
  'trait-grippy': `
    <path d="M8 4v12a8 8 0 0 0 16 0V4h-5v12a3 3 0 0 1-6 0V4z" fill="${P.red}"/>
    <path d="M8 4h5v4H8zM19 4h5v4h-5z" fill="${P.metalLight}"/>`,

  // 굴러다님: a rolling ball.
  'trait-rolls': `
    <path d="M2 13h4M1 17h5M2 21h4" stroke="${P.motion}" stroke-width="1.6"/>
    <circle cx="19" cy="17" r="9" fill="#ff6b5b"/>
    <path d="M12.5 10.5c4.5 2.5 8.5 7.5 9.5 14.5" stroke="#fff" stroke-width="3"/>
    <circle cx="19" cy="17" r="9"/>`,

  // 넘어지면 구름: a drum lying on its side.
  'trait-rolls-tipped': `
    <path d="M8 10h14a4.5 7 0 0 1 0 14H8z" fill="#2f74c9"/>
    <path d="M15 10v14" stroke-width="1.2"/>
    <ellipse cx="8" cy="17" rx="4.5" ry="7" fill="#5a98e0"/>
    <path d="M9 28.5h14M20 26.5l3 2-3 2" stroke="${P.motion}" stroke-width="1.6"/>`,

  // 잘 튐: a bouncing ball.
  'trait-bouncy': `
    <path d="M6 28.5h20" stroke-width="2"/>
    <path d="M10 25c2-2 4-2 6 0 2-2 4-2 6 0" stroke="${P.motion}" stroke-width="1.6"/>
    <circle cx="16" cy="10" r="7" fill="#ff9a3c"/>
    <path d="M9 10h14M16 3v14" stroke-width="1.2"/>
    <path d="M16 19v2.5" stroke="${P.motion}" stroke-width="1.6"/>`,
};

/** Every picture by name. */
export const ART = { ...CARGO, ...EQUIPMENT, ...TRAITS };

const warned = new Set();

/**
 * Inline SVG markup for a colour illustration, sized 1em so it follows the
 * surrounding font size. Unknown names draw a grey "?" tile (and warn once).
 * @param {string} name  key in CARGO / EQUIPMENT / TRAITS
 * @param {{cls?: string, label?: string}} [opt]  extra class · accessible name
 */
export function art(name, { cls = '', label = '' } = {}) {
  let body = ART[name];
  if (body === undefined) {
    if (!warned.has(name)) { warned.add(name); console.warn(`art.js: no picture named "${name}"`); }
    body = `<rect x="5" y="5" width="22" height="22" rx="4" fill="#c9d3dd"/><path d="M13 13a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.6V18M16 22v.5" stroke-width="2"/>`;
  }
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="art art-${name}${cls ? ' ' + cls : ''}" viewBox="0 0 32 32" width="1em" height="1em" fill="none" stroke="${INK}" stroke-width="${LINE}" stroke-linecap="round" stroke-linejoin="round" ${a11y}>${body}</svg>`;
}
