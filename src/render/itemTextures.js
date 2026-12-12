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
  /** Jute sack of coffee beans (wraps round the sack: the print shows on two sides). */
  jute: () => canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#8a6a3d'; g.fillRect(0, 0, w, h);
    const tone = () => `hsl(${33 + Math.random() * 5} ${38 + Math.random() * 10}% ${50 + Math.random() * 14}%)`, S = 8;
    for (let y = 0; y < h; y += S) for (let x = 0; x < w; x += S) {      // plain weave: thread over, thread under
      g.fillStyle = tone(); (x + y) / S % 2 ? g.fillRect(x - 1, y + 1, S + 2, S - 2) : g.fillRect(x + 1, y - 1, S - 2, S + 2);
    }
    g.save(); g.globalAlpha = .84; g.fillStyle = '#3f2413'; g.strokeStyle = '#3f2413'; g.textAlign = 'center';
    for (const x of [0, w * .5, w]) {   // centred on the seam: front and back of the sack
      g.font = '900 66px sans-serif'; g.fillText('COFFEE', x, 350); g.font = 'bold 26px sans-serif'; g.fillText('PREMIUM ARABICA', x, 386); g.font = 'bold 34px sans-serif'; g.fillText('NET 60 KG', x, 432);
      g.lineWidth = 5; g.beginPath(); g.arc(x, 246, 54, 0, Math.PI * 2); g.stroke();
      g.save(); g.translate(x, 246); g.rotate(.5); g.beginPath(); g.ellipse(0, 0, 25, 37, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#b8935c'; g.lineWidth = 6; g.beginPath(); g.moveTo(3, -35); g.bezierCurveTo(-16, -12, 16, 12, -3, 35); g.stroke(); g.restore();
    }
    g.restore(); g.fillStyle = 'rgba(184,147,92,.5)';                     // worn ink
    for (let i = 0; i < 1500; i++) g.fillRect(Math.random() * w, 190 + Math.random() * 250, 4, 2);
  }),
  /** Monitor carton: white print with a screen and "this way up" arrows. */
  monitorBox: () => canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = '#e9e4da'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1200, .07);
    g.fillStyle = '#1d2d4f'; g.fillRect(40, 28, 136, 84); g.fillStyle = '#4fa3e3'; g.fillRect(47, 35, 122, 70); g.fillStyle = '#1d2d4f'; g.fillRect(98, 112, 20, 14); g.fillRect(76, 126, 64, 7);
    g.fillStyle = '#d7261e'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.fillText('↑↑', 214, 80);
    g.fillStyle = '#2b2f36'; g.font = 'bold 24px sans-serif'; g.fillText('모니터 · 세워서', w / 2, 168);
    g.strokeStyle = 'rgba(90,70,40,.45)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  }),
  /** Paper cement bag. */
  cement: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9c4b8'; g.fillRect(0, 0, w, h); speckle(g, w, h, 3000, .12);
    g.fillStyle = '#3f5f8a'; g.fillRect(0, h * .26, w, h * .48); g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = 'bold 54px sans-serif'; g.fillText('시멘트', w / 2, h * .5); g.font = 'bold 34px sans-serif'; g.fillText('40kg', w / 2, h * .67);
    g.strokeStyle = 'rgba(70,65,55,.5)'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8);
  }),
  /** Woven bamboo basket: split canes going over and under the uprights. */
  wicker: () => canvasTex(1152, 320, (g, w, h) => {
    g.fillStyle = '#5c3a17'; g.fillRect(0, 0, w, h);
    const X = w / 48, Y = 16;
    for (let r = 0; r < h / Y; r++) for (let c = -1; c < 48; c++) {
      if ((r + c) % 2) continue;
      const x = c * X, y = r * Y, l = 56 + Math.random() * 12, s = g.createLinearGradient(x, 0, x + X * 2, 0);
      s.addColorStop(0, `hsl(34 48% ${l - 26}%)`); s.addColorStop(.5, `hsl(38 58% ${l + 8}%)`); s.addColorStop(1, `hsl(34 48% ${l - 26}%)`);
      g.fillStyle = s; g.beginPath(); g.roundRect(x + 1, y + 1.5, X * 2 - 2, Y - 3, 5); g.fill();
      g.fillStyle = 'rgba(90,55,20,.35)'; g.fillRect(x + 4, y + Y / 2, X * 2 - 8, 1);
    }
  }),
  /** Knotted cord net: only the cords are there, the rest is see-through. */
  net: () => {
    const t = canvasTex(128, 128, (g, w, h) => {
      g.strokeStyle = '#1f3a66'; g.lineWidth = 6; g.beginPath(); for (const o of [-w, 0, w]) { g.moveTo(o, 0); g.lineTo(o + w, h); g.moveTo(o + w, 0); g.lineTo(o, h); } g.stroke();
      g.fillStyle = '#2d5290'; for (const [x, y] of [[w / 2, h / 2], [0, 0], [w, 0], [0, h], [w, h]]) { g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fill(); }
    }, true);
    t.repeat.set(12, 5); return t;
  },
  /** Number plate of a chairlift chair. */
  chairNo: () => canvasTex(160, 128, (g, w, h) => {
    g.fillStyle = '#f6f4ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f5fbf'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#1b2238'; g.textAlign = 'center'; g.font = '900 78px sans-serif'; g.fillText('27', w / 2, 92);
  }),
  /** Name badge of the espresso machine. */
  cafeBadge: () => canvasTex(320, 72, (g, w, h) => {
    g.fillStyle = '#d9dee3'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b1a12'; g.textAlign = 'center'; g.font = 'italic 900 48px serif'; g.fillText('Espresso', w / 2, 52);
  }),
  /** Label on the live fish tub. */
  liveFish: () => canvasTex(512, 192, (g, w, h) => {
    g.fillStyle = '#f5f2ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#17508f'; g.fillRect(0, 0, w, 18); g.fillRect(0, h - 18, w, 18);
    g.textAlign = 'center'; g.font = '900 84px sans-serif'; g.fillText('활어 운반', w / 2, 108); g.fillStyle = '#d7261e'; g.font = 'bold 34px sans-serif'; g.fillText('산소 공급 중 · 급정거 금지', w / 2, 156);
  }),
  /** Reef rock: grey-brown with holes and patches of pink and green crust. */
  reefRock: () => canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#8d8475'; g.fillRect(0, 0, w, h);
    const dots = (n, cols, r0, r1) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r0 + Math.random() * (r1 - r0), 0, 7); g.fill(); } };
    dots(60, ['#a89f8d', '#776e60', '#b5687f', '#9a5a78', '#6f7f58'], 4, 13); dots(260, ['#c4bba8', '#5c5448', '#a39a88'], 1, 3.5); dots(90, ['#3a342c'], 1, 2.6);
  }),
  /** Brain coral: winding ridges and grooves. */
  brainCoral: () => canvasTex(256, 128, (g, w, h) => {
    const im = g.createImageData(w, h), T = Math.PI * 2 / w;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {      // x wraps round, so there is no seam
      const u = Math.sin(x * T * 5 + Math.sin(y * .11) * 2) * 1.5 + Math.sin(y * .13 + Math.cos(x * T * 4) * 2.2) * 1.5 + Math.cos(x * T * 9 - y * .07) * .8;
      const v = .5 + .5 * Math.sin(u * 5.5), k = (y * w + x) * 4;
      im.data[k] = 128 + v * 72; im.data[k + 1] = 138 + v * 70; im.data[k + 2] = 62 + v * 46; im.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }),
});
