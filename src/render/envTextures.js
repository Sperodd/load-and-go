// Procedural environment textures: road surfaces, markings, terrain detail.
// Import this module once (side effect) before calling getTex() with these keys.
import { canvasTex, registerTex } from './textures.js';

const rnd = (a, b) => a + Math.random() * (b - a);

/** Soft blotches, drawn three times vertically so the tile wraps along V. */
export function blotches(g, w, h, n, rMin, rMax, cols) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = rnd(rMin, rMax), c = cols[i % cols.length];
    for (const oy of [-h, 0, h]) for (const ox of [-w, 0, w]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
}
export function grain(g, w, h, n, a, size = 1.6) {
  for (let i = 0; i < n; i++) {
    const v = Math.random() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`;
    g.fillRect(Math.random() * w, Math.random() * h, size, size);
  }
}
function cracks(g, w, h, n, col) {
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let x = Math.random() * w, y = Math.random() * h; g.lineWidth = rnd(.8, 1.8); g.beginPath(); g.moveTo(x, y);
    let a = Math.random() * 6.28;
    for (let k = 0; k < 14; k++) { a += rnd(-.7, .7); x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); }
    g.stroke();
  }
}

/** Asphalt across the full road width (u: right edge → left edge), 1 tile = 7.2 m. */
function asphalt(snow) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = snow ? '#55595f' : '#393c41'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 70, 20, 90, ['rgba(255,255,255,.035)', 'rgba(0,0,0,.06)', 'rgba(70,60,50,.05)']);
    // wheel-path polish and oil-stained lane centres (two lanes, wheels ±0.9 m)
    const band = (u, wd, col) => { const gr = g.createLinearGradient((u - wd) * w, 0, (u + wd) * w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect((u - wd) * w, 0, wd * 2 * w, h); };
    for (const u of [.125, .375, .625, .875]) band(u, .06, snow ? 'rgba(30,32,36,.55)' : 'rgba(255,255,255,.045)');
    for (const u of [.25, .75]) band(u, .05, 'rgba(0,0,0,.10)');
    grain(g, w, h, 38000, .2, 1.3);
    grain(g, w, h, 5000, .25, 2.4);
    cracks(g, w, h, 7, 'rgba(15,15,17,.55)');
    if (snow) {
      // packed snow at the edges and on the crown, clean wheel tracks
      const edge = (x0, x1) => { const gr = g.createLinearGradient(x0 * w, 0, x1 * w, 0); gr.addColorStop(0, 'rgba(240,244,250,.95)'); gr.addColorStop(1, 'rgba(240,244,250,0)'); g.fillStyle = gr; g.fillRect(Math.min(x0, x1) * w, 0, Math.abs(x1 - x0) * w, h); };
      edge(0, .1); edge(1, .9);
      band(.5, .07, 'rgba(235,240,246,.55)');
      blotches(g, w, h, 40, 6, 22, ['rgba(240,244,250,.35)']);
    }
  }, true);
}

registerTex({
  asphalt: () => asphalt(false),
  asphaltSnow: () => asphalt(true),

  /** Road paint (multiplied with the material colour) with wear. */
  paint: () => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    grain(g, w, h, 1400, .35, 1.5);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(90,90,90,${rnd(.1, .35)})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(1, 4), rnd(1, 7), 0, 0, 7); g.fill(); }
  }, true),

  /** Speed-bump paint: yellow / white diagonal stripes with tyre grime. */
  bumpPaint: () => canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#f0f0ea'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffbf12';   // bold yellow / white diagonal bands (~35 cm each across the road)
    for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 128, h); g.lineTo(i * 128 + 64, h); g.lineTo(i * 128 + 128, 0); g.lineTo(i * 128 + 64, 0); g.fill(); }
    grain(g, w, h, 2500, .25, 1.5);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,40,40,.25)'); gr.addColorStop(.5, 'rgba(40,40,40,0)'); gr.addColorStop(1, 'rgba(40,40,40,.25)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, true),

  /** Gravel shoulder. */
  gravel: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8b7d66'; g.fillRect(0, 0, w, h);
    const cols = ['#6f6352', '#a39579', '#7d7466', '#958a77', '#5e564b', '#b3a891'];
    for (let i = 0; i < 2600; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(.8, 3), rnd(.8, 2.4), Math.random() * 3, 0, 7); g.fill(); }
    grain(g, w, h, 4000, .2);
  }, true),

  /** Sidewalk pavers (1 tile = 2 m). */
  pavers: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8e8a84'; g.fillRect(0, 0, w, h);
    const bw = 64, bh = 32, cols = ['#c9c2b6', '#bdb5a8', '#d2ccc1', '#b5ada1', '#c4b9a6'];
    for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) {
      const x = c * bw + (r % 2) * bw / 2; g.fillStyle = cols[(r * 7 + c * 3 + 9) % cols.length];
      g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3);
    }
    blotches(g, w, h, 25, 10, 40, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.05)']);
    grain(g, w, h, 6000, .15);
  }, true),

  /** Plain concrete (curbs, barriers, posts). */
  concrete: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9c7c1'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 30, 10, 50, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.06)']);
    grain(g, w, h, 9000, .18);
  }, true),

  /** Broken asphalt / dirt (or packed-snow) patches, transparent background, for rough sections. */
  dirtRoad: () => patches(['rgba(122,104,80,.92)', 'rgba(104,90,70,.9)', 'rgba(140,124,98,.85)'], ['#5c5244', '#9a8c74', '#73685a', '#b0a48c']),
  snowRough: () => patches(['rgba(236,241,247,.92)', 'rgba(214,222,232,.9)', 'rgba(190,198,210,.85)'], ['#ffffff', '#d5dde8', '#aab4c2', '#eef2f7']),
  /** Neutral detail map for terrain (multiplied with vertex colours). */
  grain: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 40, 8, 40, ['rgba(255,255,255,.18)', 'rgba(0,0,0,.08)']);
    g.strokeStyle = 'rgba(0,0,0,.10)'; g.lineWidth = 1;
    for (let i = 0; i < 1800; i++) { const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-1.5, 1.5), y - rnd(2, 5)); g.stroke(); }
    grain(g, w, h, 9000, .12);
  }, true),

  /** Blue pedestrian-crossing sign. */
  crossSign: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f4f4f4'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.fill();
    g.fillStyle = '#1d5fbf'; g.beginPath(); g.roundRect(16, 16, w - 32, h - 32, 18); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w / 2, 42); g.lineTo(w - 40, h - 46); g.lineTo(40, h - 46); g.closePath(); g.fill();
    g.strokeStyle = '#111'; g.fillStyle = '#111'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.arc(w / 2 + 4, 100, 11, 0, 7); g.fill();
    g.beginPath(); g.moveTo(w / 2 + 2, 116); g.lineTo(w / 2 - 6, 160); g.lineTo(w / 2 - 22, 190);
    g.moveTo(w / 2 - 6, 160); g.lineTo(w / 2 + 14, 190); g.moveTo(w / 2 - 22, 136); g.lineTo(w / 2 + 2, 124); g.lineTo(w / 2 + 22, 146); g.stroke();
    g.fillStyle = '#111'; for (let i = 0; i < 5; i++) g.fillRect(70 + i * 24, 196, 14, 8);
  }),

  /** Triangular warning sign (bump / generic). Text drawn inside. */
  warnBump: () => warnSign('⚠', '과속방지턱'),
  warnRough: () => warnSign('〰', '노면 불량'),
  warnWind: () => warnSign('💨', '강풍 주의'),
  warnCurve: () => warnSign('↪', '급커브'),
});

function patches(cols, st) {
  return canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = rnd(14, 60);
      g.fillStyle = cols[i % cols.length];
      for (const oy of [-h, 0, h]) {
        g.beginPath();
        for (let k = 0; k <= 12; k++) { const a = k / 12 * 6.283, rr = r * rnd(.6, 1.15); g.lineTo(x + Math.cos(a) * rr, y + oy + Math.sin(a) * rr * .7); }
        g.fill();
      }
    }
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 9000; i++) { g.fillStyle = st[i % st.length]; g.fillRect(Math.random() * w, Math.random() * h, rnd(1, 3.5), rnd(1, 3)); }
    g.globalCompositeOperation = 'source-over';
  }, true);
}

export function warnSign(icon, label) {
  return canvasTex(256, 300, (g, w) => {
    g.fillStyle = '#c4161c'; g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w - 6, 222); g.lineTo(6, 222); g.closePath(); g.fill();
    g.fillStyle = '#ffd21f'; g.beginPath(); g.moveTo(w / 2, 36); g.lineTo(w - 32, 206); g.lineTo(32, 206); g.closePath(); g.fill();
    g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 74px sans-serif'; g.fillText(icon, w / 2, 148);
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(14, 234, w - 28, 60, 10); g.fill();
    g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.fillText(label, w / 2, 266);
  });
}
