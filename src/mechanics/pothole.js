// 🕳 Pothole: a pit dug into the asphalt under ONE wheel path, so the truck
// drops on one side and rolls. The driver does not slow down for it.
//   contract: potholes: [[frac, side], ...]   side 1 = left wheels, -1 = right wheels
import * as THREE from 'three';
import { LANE, POT_LEN, POT_D, POT_W } from '../world/roadFrame.js';
import { icon } from '../ui/icons.js';

const WARN_AHEAD = 25;

export default {
  id: 'pothole', key: 'potholes', name: '포트홀', icon: 'pothole',

  parse: (raw, L) => raw.map(([f, side]) => ({ s: f * L, side })),

  roadInput(list, s, side) {
    let u = 0;
    for (const p of list) { if (p.side !== side) continue; const x = s - p.s; if (x > 0 && x < POT_LEN) u -= POT_D * (1 - Math.cos(2 * Math.PI * x / POT_LEN)) / 2; }
    return u;
  },

  onDrive(list, { s, warn }) { list.forEach((p, i) => warn('p' + i, s > p.s - WARN_AHEAD && s < p.s, `${icon('pothole')} 포트홀 주의!`)); },

  /**
   * The asphalt ribbon is split around each pothole and that short piece is
   * rebuilt as a dense patch dipped into a pit (see potholeShape below).
   */
  asphaltHoles(list) {
    return list.map((p, i) => {
      const h = potholeShape(p, i);
      return {
        s0: h.s0, s1: h.s1,
        build({ add, asphaltM, asCol, buildStrip, R }) {
          const m = asphaltM.userData.potholeM ??= Object.assign(asphaltM.clone(), { vertexColors: true });
          const cols = potholeColumns(h, R).map(o => ({ ...asCol(o), dy: h.dy, c: h.col }));
          add(buildStrip(cols, h.s0, h.s1, { ds: POT_STEP, vScale: 2 * R }), m, { solid: true });
        },
      };
    });
  },

  tag: raw => `${icon('pothole')} 포트홀 ×${raw.length}`,
};

// ---------------------------------------------------------------- pothole mesh
// A pothole is a real dip in the asphalt mesh: steep, ragged walls down to
// an uneven floor, with a ring of lighter broken asphalt around the opening
// and a dark floor (vertex colours on the asphalt texture). It sits in one
// wheel path and is as deep as the dip the wheel feels (POT_D).
const POT_STEP = .03;                      // patch grid spacing (m)
const POT_MARGIN = .45;                    // patch extends this far past the hole (m)
const RIM = 1.55;                          // broken-asphalt ring, as a multiple of the hole radius
const WALL = .22;                          // wall width, as a fraction of the hole radius
const COL_RIM = 2.1, COL_LIP = .85, COL_FLOOR = .3;   // brightness relative to the asphalt

const smooth = t => t * t * (3 - 2 * t);

function potholeShape(p, i) {
  const A = POT_LEN / 2, B = POT_W / 2, cs = p.s + A, co = -LANE + p.side * .9;
  // ragged outline: a few low harmonics, different for every hole
  const ph = [1.3 + i * 2.1, 4.1 + i * 1.7, .7 + i * 3.3];
  const edge = th => 1 + .11 * Math.sin(3 * th + ph[0]) + .07 * Math.sin(5 * th + ph[1]) + .04 * Math.sin(8 * th + ph[2]);
  // r < 1 inside the hole, 1..RIM on the broken rim
  const rAt = (s, o) => { const x = (s - cs) / A, y = (o - co) / B; return Math.hypot(x, y) / edge(Math.atan2(y, x)); };
  const dy = (s, f, o) => {
    const r = rAt(s, o); if (r >= 1) return 0;
    const wall = smooth(Math.min(1, (1 - r) / WALL));
    const bumpy = 1 - .08 * (Math.sin(s * 23 + o * 7 + i) * Math.sin(o * 19 - s * 5) + 1) / 2;
    return -POT_D * wall * bumpy;
  };
  const c = new THREE.Color();
  const col = (s, f, o) => {
    const r = rAt(s, o);
    if (r >= RIM) return c.setScalar(1);
    if (r >= 1) return c.setScalar(1 + (COL_RIM - 1) * smooth((RIM - r) / (RIM - 1)));
    const t = smooth(Math.min(1, (1 - r) / WALL));
    return c.setScalar(COL_LIP + (COL_FLOOR - COL_LIP) * t);
  };
  const reach = (1 + .22) * RIM;           // max radius incl. outline wobble
  return { s0: cs - A * reach - POT_MARGIN / 2, s1: cs + A * reach + POT_MARGIN / 2, co, half: B * reach + POT_MARGIN / 2, dy, col };
}

/** Lateral columns for a pothole patch: dense around the hole, sparse elsewhere. */
function potholeColumns(h, R) {
  const lo = Math.max(-R + .05, h.co - h.half), hi = Math.min(R - .05, h.co + h.half);
  const n = Math.ceil((hi - lo) / POT_STEP), out = [-R];
  for (let k = 0; k <= n; k++) out.push(lo + (hi - lo) * k / n);
  out.push(R);
  return [...new Set(out)].sort((a, b) => a - b);
}
