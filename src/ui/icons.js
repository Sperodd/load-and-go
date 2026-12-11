// SVG icons for the UI (buttons, HUD, toasts). One place for every icon: icon(name) returns an inline <svg>
// that sizes with the text (1em) and takes the text colour (currentColor), so CSS styles icons like words.
//
// Icons from Lucide v1.90.0 (https://lucide.dev), ISC License, see docs/ASSETS.md. Paths are copied as they
// are; only the <svg> wrapper is shared. 24×24 canvas, stroke 2, round caps and joins. Icons marked
// `// custom` are drawn for this game in the same style (Lucide has no speed bump, pothole, ...).
//
// In index.html, <i data-icon="name"></i> placeholders are swapped for the icon by fillIcons() at start.
// Text that names an icon (toasts, labels) uses the same function: `${icon('truck')} 출발!`.

const PATHS = {
  'coins': '<path d="M13.744 17.736a6 6 0 1 1-7.48-7.48"/><path d="M15 6h1v4"/><path d="m6.134 14.768.866-.5 2 3.464"/><circle cx="16" cy="8" r="6"/>',
  'volume-2': '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
  'volume-x': '<path d="M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z"/><path d="m16.5 14.5 5-5"/><path d="m16.5 9.5 5 5"/>',
  'settings': '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
  'clipboard-list': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  'wrench': '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>',
  'package': '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
  'gamepad-2': '<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5"/>',
  'truck': '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  'check': '<path d="M20 6 9 17l-5-5"/>',
  'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  'book-open': '<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>',
  'fast-forward': '<path d="M12 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 12 18z"/><path d="M2 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 2 18z"/>',
  'video': '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  'pause': '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
  'play': '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
  'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  'music': '<path d="M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19"/><circle cx="18" cy="16" r="3"/><circle cx="6" cy="19" r="3"/>',
  'monitor': '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
  'search': '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  'star': '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>',
  'lock': '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  'gauge': '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  'triangle-alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  'toolbox': '<path d="M16 12v4"/><path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M17 6a2 2 0 0 1 1.414.586l3 3A2 2 0 0 1 22 11v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 .586-1.414l3-3A2 2 0 0 1 7 6z"/><path d="M2 14h20"/><path d="M8 12v4"/>',
  'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
  'square': '<rect width="18" height="18" x="3" y="3" rx="2"/>',
  'ban': '<circle cx="12" cy="12" r="10"/><path d="M4.929 4.929 19.07 19.071"/>',
  'door-open': '<path d="M10 21H2"/><path d="M10 3H7a2 2 0 0 0-2 2v16"/><path d="M14 12h.01"/><path d="M19 21V5a2 2 0 0 0-1.675-1.974l-6.163-1.013A1 1 0 0 0 10 3v18a1 1 0 0 0 1.124.992z"/><path d="M22 21h-3"/>',
  'package-x': '<path d="M12 22V12"/><path d="m16.5 14.5 5 5"/><path d="m16.5 19.5 5-5"/><path d="M21 10.5V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l.13-.074"/><path d="M3.29 7 12 12l8.71-5"/><path d="m7.5 4.27 8.997 5.148"/>',
  'flag': '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',
  'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  // ---- phase 2: mechanics, map themes, upgrades
  'construction': '<rect x="2" y="6" width="20" height="8" rx="1"/><path d="M17 14v7"/><path d="M7 14v7"/><path d="M17 3v3"/><path d="M7 3v3"/><path d="M10 14 2.3 6.3"/><path d="m14 6 7.7 7.7"/><path d="m8 6 8 8"/>',
  'wind': '<path d="M12.8 19.6A2 2 0 1 0 14 16H2"/><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2"/><path d="M9.8 4.4A2 2 0 1 1 11 8H2"/>',
  'snowflake': '<path d="m10 20-1.25-2.5L6 18"/><path d="M10 4 8.75 6.5 6 6"/><path d="m14 20 1.25-2.5L18 18"/><path d="m14 4 1.25 2.5L18 6"/><path d="m17 21-3-6h-4"/><path d="m17 3-3 6 1.5 3"/><path d="M2 12h6.5L10 9"/><path d="m20 10-1.5 2 1.5 2"/><path d="M22 12h-6.5L14 15"/><path d="m4 10 1.5 2L4 14"/><path d="m7 21 3-6-1.5-3"/><path d="m7 3 3 6h4"/>',
  'train-front': '<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>',
  'mountain': '<path d="M9.895 2.553a1 1 0 0 0-1.777-.021l-.061.135-6 17A1 1 0 0 0 3 21h18a1 1 0 0 0 .942-1.336l-5-14a1 1 0 0 0-1.717-.296l-1.208 1.993a1 1 0 0 1-1.752-.067z"/>',
  'droplet': '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7"/>',
  'building-2': '<path d="M10 12h4"/><path d="M10 8h4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/>',
  'waves': '<path d="M2 12q2.5 2 5 0t5 0 5 0 5 0"/><path d="M2 19q2.5 2 5 0t5 0 5 0 5 0"/><path d="M2 5q2.5 2 5 0t5 0 5 0 5 0"/>',
  'sunset': '<path d="M12 9V3"/><path d="m15 6-3 3-3-3"/><path d="M16 17a4 4 0 0 0-8 0"/><path d="m19.07 9.93-1.41 1.41"/><path d="M2 17h2"/><path d="M20 17h2"/><path d="M22 21H2"/><path d="m4.93 9.93 1.41 1.41"/>',
  'apple': '<path d="M12 6.528V3a1 1 0 0 1 1-1"/><path d="M18.237 21A15 15 0 0 0 22 11a6 6 0 0 0-10-4.472A6 6 0 0 0 2 11a15.1 15.1 0 0 0 3.763 10 3 3 0 0 0 3.648.648 5.5 5.5 0 0 1 5.178 0A3 3 0 0 0 18.237 21"/>',
  'cloud-rain': '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>',
  'cloud-snow': '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 15h.01"/><path d="M8 19h.01"/><path d="M12 17h.01"/><path d="M12 21h.01"/><path d="M16 15h.01"/><path d="M16 19h.01"/>',
  'leaf': '<path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/><path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>',
  'cylinder': '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/>',
  'brick-wall': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 9v6"/><path d="M16 15v6"/><path d="M16 3v6"/><path d="M3 15h18"/><path d="M3 9h18"/><path d="M8 15v6"/><path d="M8 3v6"/>',
  'grid-2x2': '<path d="M12 3v18"/><path d="M3 12h18"/><rect x="3" y="3" width="18" height="18" rx="2"/>',
  'bubbles': '<path d="M7.001 15.085A1.5 1.5 0 0 1 9 16.5"/><circle cx="18.5" cy="8.5" r="3.5"/><circle cx="7.5" cy="16.5" r="5.5"/><circle cx="7.5" cy="4.5" r="2.5"/>',
  'graduation-cap': '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  'corner-up-right': '<path d="m15 14 5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/>',
  // custom icons, drawn to match Lucide: 24×24, stroke 2, round caps and joins, outline only
  'speed-bump': '<path d="M2 18h3c2 0 3.5-6 7-6s5 6 7 6h3"/><path d="m10 12.4-.8 3.4"/><path d="m14 12.4.8 3.4"/>',   // custom
  'pothole': '<ellipse cx="12" cy="14" rx="8.5" ry="4.5"/><path d="M7 13c2-1.6 8-1.6 10 0"/><path d="m20 12 2-2.5"/><path d="m4 16-2 2.5"/>',   // custom
  'traffic-light': '<rect x="8" y="2" width="8" height="16" rx="2"/><circle cx="12" cy="6" r="1"/><circle cx="12" cy="10" r="1"/><circle cx="12" cy="14" r="1"/><path d="M12 18v4"/>',   // custom
  'height-limit': '<path d="M3 21V11a9 9 0 0 1 18 0v10"/><path d="M12 9v10"/><path d="m9.5 11.5 2.5-2.5 2.5 2.5"/><path d="m9.5 16.5 2.5 2.5 2.5-2.5"/>',   // custom
  'dump-truck': '<path d="M9 17H3a1 1 0 0 1-1-1v-3.5L4.5 8H9z"/><path d="M2 12.5h7"/><path d="M11 15h11V5l-11 4z"/><path d="M9 17h6"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',   // custom
  'steel-plate': '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 12h18"/><circle cx="6.5" cy="8.5" r=".5"/><circle cx="17.5" cy="8.5" r=".5"/><circle cx="6.5" cy="15.5" r=".5"/><circle cx="17.5" cy="15.5" r=".5"/>',   // custom
  'rocks': '<path d="M2 20h20"/><path d="M3.5 20 5 14l4-2.5 3 3.5.5 5"/><path d="m13 20 1.5-4.5L18 13l3 3 .5 4"/>',   // custom
  'rough-road': '<path d="M2 19h20"/><path d="m2 14 3-2.5 2.5 2 3-3.5 3 3.5 2.5-2 3 2.5 3-1.5"/>',   // custom
  'dunes': '<path d="M2 15c3-4 6-6 9-6s5 3 8 3h3"/><path d="M2 20c3-2.5 6-3.5 10-3.5s6 1 10 0"/>',   // custom
  'crosswalk': '<path d="M5 4v16"/><path d="M9.67 4v16"/><path d="M14.33 4v16"/><path d="M19 4v16"/>',   // custom
  'suspension': '<path d="M12 2v3"/><path d="m8 5 8 2-8 2 8 2-8 2 8 2"/><path d="M12 15v3"/><circle cx="12" cy="20" r="2"/>',   // custom
  'crane': '<path d="M6 22V2"/><path d="M2 6h20"/><path d="M2 6l4-4 8 4"/><path d="M18 6v7"/><path d="M16 13h4v3h-4z"/><path d="M3 22h6"/>',   // custom
  'maple-leaf': '<path d="M12 2l1.5 4 3-1.5-.5 4 4-1-1.5 3.5 2.5 1.5-5 2 .5 2.5-4.5-1-4.5 1 .5-2.5-5-2 2.5-1.5L4 7.5l4 1-.5-4 3 1.5z"/><path d="M12 16v6"/>',   // custom
  // ---- phase 3: cargo items, equipment, item traits
  'utensils-crossed': '<path d="m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8"/><path d="M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0zm0 0 7 7"/><path d="m2.1 21.8 6.4-6.3"/><path d="m19 5-7 7"/>',
  'lamp-floor': '<path d="M12 10v12"/><path d="M17.929 7.629A1 1 0 0 1 17 9H7a1 1 0 0 1-.928-1.371l2-5A1 1 0 0 1 9 2h6a1 1 0 0 1 .928.629z"/><path d="M9 22h6"/>',
  'tv': '<path d="m17 2-5 5-5-5"/><rect width="20" height="15" x="2" y="7" rx="2"/>',
  'bed-double': '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/>',
  'sofa': '<path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z"/><path d="M4 18v2"/><path d="M20 18v2"/><path d="M12 4v9"/>',
  'refrigerator': '<path d="M5 6a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M5 10h14"/><path d="M15 7v6"/>',
  'washing-machine': '<path d="M3 6h3"/><path d="M17 6h.01"/><rect width="18" height="20" x="3" y="2" rx="2"/><circle cx="12" cy="13" r="5"/><path d="M12 18a2.5 2.5 0 0 0 0-5 2.5 2.5 0 0 1 0-5"/>',
  'library': '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
  'piano': '<path d="M10 13v4"/><path d="M14 13v4"/><path d="M18 13v4"/><path d="M2 13h20"/><path d="M22 11.5A3.5 3.5 0 0 0 18.5 8a3.52 3.52 0 0 1-3.173-2A7 7 0 0 0 2 9v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2z"/><path d="M6 13v4"/>',
  'server': '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
  'printer': '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  'egg': '<path d="M12 2C8 2 4 8 4 14a8 8 0 0 0 16 0c0-6-4-12-8-12"/>',
  'magnet': '<path d="m12 15 4 4"/><path d="M2.352 10.648a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l6.029-6.029a1 1 0 1 1 3 3l-6.029 6.029a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l6.365-6.367A1 1 0 0 0 8.716 4.282z"/><path d="m5 8 4 4"/>',
  'volleyball': '<path d="M11 7a16 16 20 0 1 10.98 4.362"/><path d="M12 12a13 13 0 0 1-8.66 5"/><path d="M16.83 13.634a16 16 0 0 1-9.267 7.328"/><path d="M20.66 17A13 13 0 0 0 12 12a13 13 0 0 1 0-10"/><path d="M8.17 15.366a16 16 0 0 1-1.713-11.69"/><circle cx="12" cy="12" r="10"/>',
  'move-vertical': '<path d="M12 2v20"/><path d="m8 18 4 4 4-4"/><path d="m8 6 4-4 4 4"/>',
  'chair': '<path d="M7 3v18"/><path d="M7 3h3a1 1 0 0 1 1 1v9"/><path d="M7 13h10a1 1 0 0 1 1 1v7"/>',   // custom
  'potted-plant': '<path d="M7 14h10l-1.5 7h-7z"/><path d="M12 14V8"/><path d="M12 11C9 11 6.5 9 6.5 6 9.5 6 12 8 12 11z"/><path d="M12 8c0-3 2.5-5 5.5-5 0 3-2.5 5-5.5 5z"/>',   // custom
  'dining-table': '<path d="M2 9h20"/><path d="M4 9v11"/><path d="M20 9v11"/><path d="M4 13h16"/>',   // custom
  'wardrobe': '<rect x="5" y="2" width="14" height="18" rx="1"/><path d="M12 2v18"/><path d="M10 10v2"/><path d="M14 10v2"/><path d="M7 20v2"/><path d="M17 20v2"/>',   // custom
  'standing-mirror': '<ellipse cx="12" cy="9" rx="5" ry="7"/><path d="M12 16v5"/><path d="M8 21h8"/><path d="m10 8 2-2"/><path d="m10 11.5 4-4"/>',   // custom
  'glass-pane': '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="m8 10 3-3"/><path d="m8 15 8-8"/>',   // custom
  'pipe-bundle': '<circle cx="7.5" cy="16" r="4.5"/><circle cx="16.5" cy="16" r="4.5"/><circle cx="12" cy="8" r="4.5"/><circle cx="7.5" cy="16" r="1"/><circle cx="16.5" cy="16" r="1"/><circle cx="12" cy="8" r="1"/>',   // custom
  'gas-cylinder': '<path d="M7 21V11a5 5 0 0 1 10 0v10z"/><path d="M10 6V3h4v3"/><path d="M7 15h10"/>',   // custom
  'tire-stack': '<rect x="4" y="3" width="16" height="5" rx="2.5"/><rect x="4" y="9.5" width="16" height="5" rx="2.5"/><rect x="4" y="16" width="16" height="5" rx="2.5"/>',   // custom
  'oil-drum': '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M6 8.5h12"/><path d="M6 15.5h12"/><path d="M14.5 5h0"/>',   // custom
  'water-tank': '<rect x="5" y="2" width="14" height="13" rx="3"/><path d="M8.5 8.5c1.2 1 2.3 1 3.5 0s2.3-1 3.5 0"/><path d="M8 15v7"/><path d="M16 15v7"/><path d="M8 19h8"/>',   // custom
  'fish-tank': '<rect x="2" y="4" width="20" height="16" rx="1"/><path d="M2 8h20"/><path d="M7 14c2-2.5 5-2.5 7 0-2 2.5-5 2.5-7 0z"/><path d="m14 14 3-2v4z"/>',   // custom
  'watermelon': '<path d="M3 8a9 9 0 0 0 18 0z"/><path d="M6 8.5a6 6 0 0 0 12 0"/><circle cx="10" cy="10.5" r=".5"/><circle cx="14" cy="10.5" r=".5"/><circle cx="12" cy="12.5" r=".5"/>',   // custom
  'rice-sack': '<path d="M7 7c-2 3-3 7-2 12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2c1-5 0-9-2-12"/><path d="M7 7h10"/><path d="M9 7 8 3"/><path d="M15 7l1-4"/><path d="M12 7V3"/><path d="M10 14h4"/>',   // custom
  'onggi': '<path d="M11 2.5h2"/><path d="M8 5h8"/><path d="M8 5c-4 3-4.5 12-.5 16h9c4-4 3.5-13-.5-16"/>',   // custom
  'stone-lantern': '<path d="M12 2v2"/><path d="M5 9l7-5 7 5z"/><rect x="8" y="9" width="8" height="5"/><path d="M11 11.5h2"/><path d="M10 14v6"/><path d="M14 14v6"/><path d="M7 21h10"/>',   // custom
  'roof-tiles': '<path d="M3 7a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M3 13a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M3 19a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>',   // custom
  'vending-machine': '<rect x="4" y="2" width="16" height="20" rx="1"/><rect x="7" y="5" width="7" height="9" rx=".5"/><path d="M17 5v4"/><path d="M8 18h5"/>',   // custom
  'skis': '<path d="M3 19 16.5 5.5a1.8 1.8 0 0 1 3 1.5"/><path d="M7 21.5 20.5 8"/><path d="m8 12 2.5 2.5"/>',   // custom
  'kayak': '<path d="M2 14c4 3 16 3 20 0-4-2.5-16-2.5-20 0z"/><path d="M10 13.6h4"/><path d="m6 5 12 14"/><path d="m3.5 6 4-2"/><path d="m16.5 20 4-2"/>',   // custom
  'wedding-cake': '<rect x="4" y="15" width="16" height="6" rx="1"/><rect x="6.5" y="10" width="11" height="5" rx="1"/><rect x="9" y="5.5" width="6" height="4.5" rx="1"/><path d="M12 5.5V3"/>',   // custom
  'strap': '<path d="M2 10h7"/><path d="M15 10h7"/><path d="M2 14h7"/><path d="M15 14h7"/><rect x="9" y="7" width="6" height="10" rx="1"/><path d="M12 7v10"/>',   // custom
  'divider': '<rect x="5" y="3" width="14" height="14" rx="1"/><path d="M8 8c2 1 6-1 8 0"/><path d="M8 12c2 1 6-1 8 0"/><path d="M8 17v4"/><path d="M16 17v4"/><path d="M5 21h6"/><path d="M13 21h6"/>',   // custom
  'pallet': '<path d="M4 9V5h16v4"/><path d="M2 9h20"/><path d="M2 13h20"/><path d="M3 13v6"/><path d="M12 13v6"/><path d="M21 13v6"/><path d="M2 19h20"/>',   // custom
};

/**
 * Inline SVG markup for an icon.
 * @param {string} name   a key of PATHS
 * @param {{ fill?: boolean, cls?: string, label?: string }} [o]  fill: solid shape (a filled star);
 *        label: spoken name when the icon stands alone (otherwise it is hidden from screen readers)
 */
export function icon(name, { fill = false, cls = '', label = '' } = {}) {
  const p = PATHS[name];
  if (!p) { console.warn('icon: unknown', name); return ''; }
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="ico ico-${name}${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" width="1em" height="1em" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${a11y}>${p}</svg>`;
}

/** n filled stars then (max - n) empty ones. */
export const stars = (n, max = 3) => icon('star', { fill: true, cls: 'on' }).repeat(n) + icon('star', { cls: 'off' }).repeat(max - n);

/** Replace every <i data-icon="name"> under root with its SVG (data-fill for a solid one). */
export function fillIcons(root = document) {
  for (const el of root.querySelectorAll('i[data-icon]')) el.outerHTML = icon(el.dataset.icon, { fill: 'fill' in el.dataset });
}
