// Textures for the mechanics added with maps 6-15: warning signs and road
// surfaces (steel plates, sand, ballast, puddles). Registered by key.
import { canvasTex, registerTex } from './textures.js';
import { warnSign, grain, blotches } from './envTextures.js';

const cache = {};
/** Round "height limit" sign with the limit in metres (cached per value). */
export const heightSignTex = lim => cache['h' + lim] ??= canvasTex(256, 256, (g, w) => {
  const c = w / 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(c, c, c - 4, 0, 7); g.fill();
  g.lineWidth = 26; g.strokeStyle = '#d7261e'; g.beginPath(); g.arc(c, c, c - 18, 0, 7); g.stroke();
  g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; const txt = +lim.toFixed(2) + 'm'; g.font = `bold ${txt.length > 4 ? 60 : 74}px sans-serif`; g.fillText(txt, c, c + 4);
  g.beginPath(); g.moveTo(c - 26, 48); g.lineTo(c + 26, 48); g.lineTo(c, 72); g.fill();
  g.beginPath(); g.moveTo(c - 26, w - 48); g.lineTo(c + 26, w - 48); g.lineTo(c, w - 72); g.fill();
});
/** Plain text plate (portal names, site boards). */
export const plateTex = (text, bg = '#1f5f3a', fg = '#fff') => cache['p' + text + bg] ??= canvasTex(512, 128, (g, w, h) => {
  g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 14); g.fill();
  g.strokeStyle = fg; g.lineWidth = 5; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 10); g.stroke();
  g.fillStyle = fg; g.font = 'bold 58px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2);
});

registerTex({
  warnTunnel: () => warnSign('🚇', '높이 제한'),
  warnSteep: () => warnSign('⛰', '급경사'),
  warnRail: () => warnSign('🚆', '철길 건널목'),
  warnRubble: () => warnSign('🪨', '낙석·돌길'),
  warnDunes: () => warnSign('〰', '모래 둔덕'),
  warnPuddle: () => warnSign('💧', '물웅덩이'),
  warnWorks: () => warnSign('🚧', '공사 중'),
  warnPlates: () => warnSign('🔩', '복공판'),

  /** Diamond-tread steel deck plate, 1 tile = one 2 m plate with a dark seam at the end. */
  steelPlate: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6f757c'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 24, 10, 50, ['rgba(120,70,40,.18)', 'rgba(0,0,0,.12)', 'rgba(255,255,255,.06)']);   // rust and wear
    g.fillStyle = 'rgba(210,215,220,.35)';
    for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 8; x < w; x += 16) { g.save(); g.translate(x, y); g.rotate(.6); g.fillRect(-5, -1.5, 10, 3); g.restore(); }
    grain(g, w, h, 5000, .15);
    g.fillStyle = '#25282c'; g.fillRect(0, 0, w, 6); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 6, w, 2);
  }, true),

  /** Wind-blown sand over the road, transparent at the edges of drifts. */
  sandRoad: () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d9b77a'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 50, 20, 80, ['rgba(255,240,200,.25)', 'rgba(150,110,60,.15)']);
    g.strokeStyle = 'rgba(140,100,55,.22)'; g.lineWidth = 3;
    for (let y = 0; y < h; y += 22) { g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * .03 + y) * 5); g.stroke(); }
    grain(g, w, h, 20000, .18);
  }, true),

  /** Rail ballast (crushed stone). */
  ballast: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7d7a74'; g.fillRect(0, 0, w, h);
    const cols = ['#5e5b56', '#9a968e', '#6e6a63', '#a8a49b', '#4f4c48'];
    for (let i = 0; i < 2200; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 1.5 + Math.random() * 3, 1.2 + Math.random() * 2.5, Math.random() * 3, 0, 7); g.fill(); }
  }, true),

  /** Rubber crossing panels between the rails. */
  crossingPanel: () => canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#2b2d30'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#383b3f'; for (let x = 0; x < w; x += 12) g.fillRect(x, 0, 6, h);
    grain(g, w, h, 3000, .2);
  }, true),
});
