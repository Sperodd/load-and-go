// Procedural canvas textures + material helpers. No image assets anywhere.
import * as THREE from 'three';

export function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export function speckle(g, w, h, n, a) {
  for (let i = 0; i < n; i++) {
    const v = Math.random() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}

const TEXGEN = {
  card: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9975e'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, .12);
    g.fillStyle = 'rgba(232,206,150,.9)'; g.fillRect(w * .42, 0, w * .16, h);
    g.strokeStyle = 'rgba(80,50,20,.45)'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
    g.fillStyle = 'rgba(60,35,15,.6)'; g.font = 'bold 34px sans-serif'; g.fillText('↑↑', 16, 46);
    g.font = 'bold 15px sans-serif'; g.fillText('THIS SIDE UP', 14, h - 18);
  }),
  fragile: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9975e'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, .12);
    g.strokeStyle = 'rgba(80,50,20,.45)'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
    g.fillStyle = '#d7261e'; g.fillRect(18, 70, w - 36, 116); g.fillStyle = '#fff';
    g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('FRAGILE', w / 2, 120); g.font = 'bold 30px sans-serif'; g.fillText('취급주의', w / 2, 165);
    g.fillStyle = '#d7261e'; g.font = 'bold 40px sans-serif'; g.fillText('🍷', w / 2, 52);
  }),
  mattress: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#eef2f8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,120,170,.35)'; g.lineWidth = 2;
    for (let i = -h; i < w + h; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); }
    g.strokeStyle = '#5b7fb5'; g.lineWidth = 10; g.strokeRect(0, 0, w, h);
  }),
  wood: () => canvasTex(256, 256, (g, w, h) => {
    const cols = ['#9b6a3c', '#a87443', '#8f5f34', '#b07c49'];
    for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % 4]; g.fillRect(i * 32, 0, 32, h); g.fillStyle = 'rgba(40,20,5,.5)'; g.fillRect(i * 32, 0, 2, h); }
    g.strokeStyle = 'rgba(60,30,10,.18)';
    for (let i = 0; i < 60; i++) { g.beginPath(); const x = Math.random() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * .3, x - 6, h * .6, x + 3, h); g.stroke(); }
  }, true),
  asphalt: () => canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#4a4d52'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, .18);
    g.fillStyle = '#eee'; g.fillRect(8, 0, 6, h); g.fillRect(w - 14, 0, 6, h);
    g.fillStyle = '#f2c53d'; g.fillRect(w / 2 - 7, 0, 4, h); g.fillRect(w / 2 + 3, 0, 4, h);
  }, true),
  stripes: () => canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#ffcc1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b';
    for (let i = -64; i < w; i += 48) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + 24, h); g.lineTo(i + 48, 0); g.lineTo(i + 24, 0); g.fill(); }
  }),
  windows: () => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = Math.random() < .25 ? '#ffe9a8' : '#5d7ea6'; g.fillRect(x * 32 + 6, y * 32 + 8, 20, 18); }
  }, true),
};

/** Door logo: company name (shrunk to fit) over a line in the accent colour. A new texture each call: the caller owns it. */
export function logoTex(name = 'LOAD&GO', accent = '#ff8a1f') {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 40); g.fill();
    g.fillStyle = '#1b2238'; g.textAlign = 'center'; g.font = '900 108px sans-serif';
    const fit = Math.min(108, 108 * (w - 64) / Math.max(1, g.measureText(name).width));
    g.font = `900 ${fit}px sans-serif`; g.textBaseline = 'alphabetic'; g.fillText(name, w / 2, 100 + fit * .37);
    g.fillStyle = accent; g.font = 'bold 46px sans-serif'; g.fillText('이삿짐 운송 · 1588-0000', w / 2, 210);
  });
}

const texCache = {};
/** Shared, cached texture by key. Clone it if you need a different repeat. */
export const getTex = k => {
  if (!texCache[k]) { if (!TEXGEN[k]) throw new Error('unknown texture: ' + k); texCache[k] = TEXGEN[k](); }
  return texCache[k];
};
/** Register more generators (see envTextures.js) without growing this file. */
export function registerTex(gens) { Object.assign(TEXGEN, gens); }
export const isShared = t => Object.values(texCache).includes(t);

export function mat(c, rough = .75, metal = 0, em = null) {
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
  if (em != null) { m.emissive = new THREE.Color(em); m.emissiveIntensity = 1.4; }
  return m;
}

export function textTex(lines, bg, fg, w = 512, h = 256, font = 'bold 80px sans-serif') {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font;
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * h * .38));
  });
}

/** Dispose geometries, materials and non-shared textures under an object. */
export function disposeObj(o) {
  o.traverse(c => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => {
      for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k] && !isShared(m[k])) m[k].dispose();
      m.dispose();
    });
  });
}
