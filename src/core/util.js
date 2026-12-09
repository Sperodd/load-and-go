// Small math / DOM helpers shared by every module.
import * as THREE from 'three';

export const $ = s => document.querySelector(s);
export const V3 = THREE.Vector3;
export const Q = THREE.Quaternion;

export const G = 9.81;          // gravity (m/s²)
export const STEP = 1 / 60;     // fixed physics step (s)

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const fmt = n => (n < 0 ? '-' : '') + Math.abs(Math.round(n)).toLocaleString('ko-KR') + '원';

/** Deterministic PRNG (mulberry32). */
export function rngOf(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash(n) { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (t - Math.floor(t)) * 2 - 1; }
/** Smooth 1D value noise in [-1, 1]. */
export function noise1(x, seed) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 101.3), hash(i + 1 + seed * 101.3), u);
}
function hash2(x, y) { const t = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return t - Math.floor(t); }
/** Smooth 2D value noise in [0, 1]. */
export function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}
/** Fractal 2D noise in [0, 1]. */
export function fbm2(x, y, oct = 4) {
  let s = 0, a = .5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise2(x * f, y * f); n += a; a *= .5; f *= 2.03; }
  return s / n;
}
