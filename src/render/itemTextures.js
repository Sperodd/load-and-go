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
  /** Woven rice sack seen from above, printed for both ends of the truck's rear view. */
  sack: () => canvasTex(320, 512, (g, w, h) => {
    g.fillStyle = '#f3eddc'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 5) for (let x = 0; x < w; x += 5) { g.fillStyle = (x + y) / 5 % 2 ? 'rgba(160,140,100,.20)' : 'rgba(255,255,255,.35)'; g.fillRect(x, y, 4, 4); }
    g.fillStyle = '#2f7a3a'; g.fillRect(0, 84, w, 12); g.fillRect(0, h - 96, w, 12); g.fillStyle = '#c8402f'; g.fillRect(0, 100, w, 4); g.fillRect(0, h - 104, w, 4);
    g.fillStyle = '#2f7a3a'; g.beginPath(); g.arc(w / 2, 188, 58, 0, 7); g.fill();
    g.fillStyle = '#f2c94c'; for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { g.save(); g.translate(w / 2 + e * (10 + i * 3), 222 - i * 17); g.rotate(e * .6); g.beginPath(); g.ellipse(0, 0, 6, 12, 0, 0, 7); g.fill(); g.restore(); }
    g.strokeStyle = '#f2c94c'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 240); g.lineTo(w / 2, 150); g.stroke();
    g.fillStyle = '#1f5a2a'; g.textAlign = 'center'; g.font = '900 84px sans-serif'; g.fillText('햅쌀', w / 2, 336); g.fillStyle = '#c8402f'; g.font = '900 50px sans-serif'; g.fillText('20 kg', w / 2, 392);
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
  /** Kraft paper cement bag seen from above: creases and dust. */
  cement: () => canvasTex(340, 480, (g, w, h) => {
    g.fillStyle = '#cbb892'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2f5688'; g.fillRect(0, 96, w, 150); g.fillStyle = '#d2452f'; g.fillRect(0, 252, w, 12);
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '900 88px sans-serif'; g.fillText('시멘트', w / 2, 202);
    g.fillStyle = '#2b2f36'; g.font = '900 58px sans-serif'; g.fillText('40 kg', w / 2, 330); g.font = 'bold 22px sans-serif'; g.fillText('습기 주의 · 던지지 마세요', w / 2, 372);
    for (let i = 0; i < 46; i++) {                                   // creases: a dark line with a light one beside it
      const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.28, l = 20 + Math.random() * 60, dx = Math.cos(a) * l, dy = Math.sin(a) * l;
      for (const [c, o] of [['rgba(60,45,25,.28)', 0], ['rgba(255,250,235,.35)', 2]]) { g.strokeStyle = c; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + o, y + o); g.quadraticCurveTo(x + dx * .5 + 5, y + dy * .5 - 5, x + dx + o, y + dy + o); g.stroke(); }
    }
    speckle(g, w, h, 3500, .10); g.fillStyle = 'rgba(205,203,198,.25)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 12 + Math.random() * 30, 0, 7); g.fill(); }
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
  /** Brown jar glaze: darker runs from the shoulder and finger-drawn waves round the belly. */
  onggi: () => canvasTex(512, 256, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#4a2614'); s.addColorStop(.35, '#7a4223'); s.addColorStop(.75, '#8a4c29'); s.addColorStop(1, '#5a3019'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = Math.random() * w, l = 40 + Math.random() * 130; g.fillStyle = `rgba(${Math.random() < .6 ? '45,20,8' : '190,120,70'},${.06 + Math.random() * .12})`; g.beginPath(); g.ellipse(x, l / 2, 3 + Math.random() * 9, l, 0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(205,140,85,.75)'; g.lineWidth = 5; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = 0; x <= w; x += 4) { const y = 112 + k * 11 + Math.sin(x / w * Math.PI * 16) * 13; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  }),
  /** Weathered granite with a little lichen. */
  granite: () => canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#8c877c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 15000; i++) { g.fillStyle = ['#78736a', '#a8a397', '#66625a', '#99948a', '#545149'][i % 5]; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    for (let i = 0; i < 90; i++) { g.fillStyle = ['rgba(98,112,66,.30)', 'rgba(70,66,58,.20)', 'rgba(205,200,180,.22)'][i % 3]; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 22, 4 + Math.random() * 12, Math.random() * 3, 0, 7); g.fill(); }
  }),
  /** Tyre tread: grooves round the tyre and slanted sipes. */
  tread: () => {
    const t = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#3a3b40'; g.fillRect(0, 0, w, h); g.strokeStyle = '#0c0c0e'; g.lineWidth = 9;
      for (const y of [34, 64, 94]) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + (y === 64 ? Math.abs(x % 64 - 32) / 4 - 4 : 0)); g.stroke(); }
      g.lineWidth = 7; for (let x = 0; x <= w; x += 32) for (const [a, b, d] of [[0, 34, 12], [94, 128, -12], [38, 60, 8], [68, 92, -8]]) { g.beginPath(); g.moveTo(x, a); g.lineTo(x + d, b); g.stroke(); }
    }, true);
    t.repeat.set(15, 1); return t;
  },
  /** Gold maker's name on the piano. */
  pianoName: () => canvasTex(480, 72, (g, w, h) => {
    g.fillStyle = '#0d0d11'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0bb5c'; g.textAlign = 'center'; g.font = 'italic 700 54px serif'; g.fillText('Melodia', w / 2, 54);
  }),
  /** A page of sheet music. */
  score: () => canvasTex(192, 240, (g, w, h) => {
    g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#2b2b30';
    for (let s = 0; s < 5; s++) {
      const y = 28 + s * 42; g.lineWidth = 1; for (let l = 0; l < 5; l++) { g.beginPath(); g.moveTo(12, y + l * 5); g.lineTo(w - 12, y + l * 5); g.stroke(); }
      for (let n = 0; n < 11; n++) { const x = 28 + n * 14, o = y + 2 + ((n * 7 + s * 5) % 9) * 2.2; g.beginPath(); g.ellipse(x, o, 3.6, 2.6, -.4, 0, 7); g.fill(); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + 3, o); g.lineTo(x + 3, o - 15); g.stroke(); }
    }
  }),
});
