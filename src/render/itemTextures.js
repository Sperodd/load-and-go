// Procedural textures for cargo items (registered into textures.js by key).
import { canvasTex, speckle, registerTex } from './textures.js';

registerTex({
  /** Server rack front: perforated door with blinking LED rows. */
  rackFront: () => canvasTex(128, 384, (g, w, h) => {
    g.fillStyle = '#20242b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2f353e'; for (let y = 6; y < h; y += 6) for (let x = 6; x < w; x += 6) g.fillRect(x, y, 3, 3);
    for (let u = 0; u < 9; u++) {
      const y = 30 + u * 38; g.fillStyle = '#14171c'; g.fillRect(12, y, w - 24, 24);
      for (let i = 0; i < 5; i++) { g.fillStyle = ['#3cff7a', '#3cff7a', '#ffb02a', '#3ca8ff'][(u + i) % 4]; g.fillRect(18 + i * 9, y + 9, 4, 4); }
    }
    g.fillStyle = '#9aa3ad'; g.fillRect(w - 14, h / 2 - 30, 5, 60);
  }),
  /** Egg crate: a card box with a printed egg and a red fragile band. */
  eggs: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e9d6b0'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2000, .1);
    g.fillStyle = '#d7261e'; g.fillRect(0, h * .62, w, h * .2);
    g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('신선란 · 취급주의', w / 2, h * .76);
    g.fillStyle = '#fbf3e4'; g.beginPath(); g.ellipse(w / 2, h * .32, 44, 56, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(120,90,50,.4)'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = 'rgba(90,60,25,.5)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  }),
  /** Watermelon rind: dark wavy stripes running pole to pole. */
  melon: () => canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#3f9a3a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f5a22';
    for (let i = 0; i < 12; i++) {
      const x0 = i * w / 12; g.beginPath(); g.moveTo(x0, 0);
      for (let y = 0; y <= h; y += 8) g.lineTo(x0 + Math.sin(y * .25 + i) * 4 + 3, y);
      for (let y = h; y >= 0; y -= 8) g.lineTo(x0 + Math.sin(y * .25 + i) * 4 + 12, y);
      g.fill();
    }
  }),
  /** Woven rice sack with a printed label. */
  sack: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#efe7d2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(150,130,90,.25)'; g.lineWidth = 1;
    for (let i = 0; i < w; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    g.fillStyle = '#2f7a3a'; g.fillRect(w * .15, h * .3, w * .7, h * .4);
    g.fillStyle = '#fff'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.fillText('햅쌀 20kg', w / 2, h * .55);
  }),
  /** Stack of dark grey roof tiles seen from the side. */
  giwa: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3b3f46'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) {
      const y = r * 32; g.fillStyle = r % 2 ? '#4a4f57' : '#42464e';
      for (let x = 0; x < w; x += 32) { g.beginPath(); g.arc(x + 16, y + 26, 16, Math.PI, 0); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y + 26, w, 3);
    }
    g.strokeStyle = '#c9a640'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  }),
  /** Drinks vending machine front. */
  vending: () => canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h);
    const cols = ['#e8453c', '#2d6fd1', '#f2c230', '#2fa86b', '#8e44ad', '#ff8a1f'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const x = 14 + c * 38, y = 18 + r * 62; g.fillStyle = cols[(r * 2 + c) % 6]; g.beginPath(); g.roundRect(x, y, 26, 44, 6); g.fill();
      g.fillStyle = '#d0362e'; g.fillRect(x, y + 48, 26, 6);
    }
    g.fillStyle = '#1d1f24'; g.fillRect(16, h - 110, w - 32, 54);
    g.fillStyle = '#9aa3ad'; g.fillRect(w - 52, h - 44, 30, 26);
  }),
});
