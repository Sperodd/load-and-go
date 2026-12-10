// Heightfield terrain around the route. Each vertex looks up its distance to
// the road centre line, so the ground meets the road edge cleanly, blends
// smoothly between nearby road sections (hairpins) and never folds over.
import * as THREE from 'three';
import { lerp, smoothstep, fbm2, clamp } from '../core/util.js';
import { getTex } from '../render/textures.js';
import '../render/envTextures.js';
import { ROAD_R, ROAD_S, frameAt } from './roadFrame.js';

const CELL = 2;        // grid spacing (m)
const MARGIN = 150;    // terrain extent beyond the route's bounding box (m)
const HCELL = 8;       // spatial-hash cell for centre-line samples (m)
const NEAR = 40;       // search radius for road influence (m)
const EDGE_FADE = 40;  // flatten towards the far plane over the last metres
export const VERGE = 2.6;   // road.js builds a verge strip this wide beyond the shoulder
export const DITCH = .4;    // terrain under the verge sits this far below the road

export function buildTerrain(C) {
  const TH = C.TH, T = TH.terrain, RS = ROAD_R + ROAD_S;

  // ---- centre-line samples every metre, bucketed in a grid hash
  const sx = [], sy = [], sz = [], lx = [], lz = [];
  for (let s = -70; s <= C.L + 70; s += 1) { const f = frameAt(s); sx.push(f.p.x); sy.push(f.p.y); sz.push(f.p.z); lx.push(f.left.x); lz.push(f.left.z); }
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, sumY = 0;
  for (let i = 0; i < sx.length; i++) { minX = Math.min(minX, sx[i]); maxX = Math.max(maxX, sx[i]); minZ = Math.min(minZ, sz[i]); maxZ = Math.max(maxZ, sz[i]); sumY += sy[i]; }
  const H0 = T.base ?? sumY / sx.length;
  const x0 = minX - MARGIN, z0 = minZ - MARGIN;
  const hx = Math.ceil((maxX - minX + 2 * MARGIN) / HCELL) + 1, hz = Math.ceil((maxZ - minZ + 2 * MARGIN) / HCELL) + 1;
  const buckets = Array.from({ length: hx * hz }, () => []);
  for (let i = 0; i < sx.length; i++) buckets[Math.floor((sz[i] - z0) / HCELL) * hx + Math.floor((sx[i] - x0) / HCELL)].push(i);
  const coarse = []; for (let i = 0; i < sx.length; i += 10) coarse.push(i);

  // ---- heights
  const nx = Math.ceil((maxX - minX + 2 * MARGIN) / CELL) + 1, nz = Math.ceil((maxZ - minZ + 2 * MARGIN) / CELL) + 1;
  const H = new Float32Array(nx * nz), D = new Float32Array(nx * nz);
  const R = Math.ceil(NEAR / HCELL);
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const x = x0 + ix * CELL, z = z0 + iz * CELL;
    const bx = Math.floor((x - x0) / HCELL), bz = Math.floor((z - z0) / HCELL);
    let best = Infinity, bestY = 0, bestK = 0, sw = 0, swy = 0;
    for (let j = Math.max(0, bz - R); j <= Math.min(hz - 1, bz + R); j++) for (let i = Math.max(0, bx - R); i <= Math.min(hx - 1, bx + R); i++) {
      for (const k of buckets[j * hx + i]) {
        const dx = x - sx[k], dz = z - sz[k], d2 = dx * dx + dz * dz;
        if (d2 < best) { best = d2; bestY = sy[k]; bestK = k; }
        if (d2 < NEAR * NEAR) { const w = 1 / (d2 + 9); sw += w; swy += w * sy[k]; }
      }
    }
    const d = Math.sqrt(best);
    let baseline = H0;
    if (T.follow) {
      let cw = 0, cwy = 0;
      for (const k of coarse) { const dx = x - sx[k], dz = z - sz[k], w = 1 / (dx * dx + dz * dz + 400); cw += w; cwy += w * sy[k]; }
      baseline = cwy / cw;
    }
    const regional = sw ? lerp(swy / sw, baseline, smoothstep(12, NEAR, d)) : baseline;
    const hills = (fbm2(x * T.freq + 31.7, z * T.freq - 12.3) - .5) * 2 * T.amp * smoothstep(RS + 6, RS + 40, d);
    const t = smoothstep(RS + VERGE, RS + VERGE + T.slopeW, d);
    let h = lerp(bestY - DITCH, regional + hills, t);
    if (T.drop) {                     // cliff: one side of the road falls away to T.drop.to
      let k = bestK;
      if (best === Infinity) { let b2 = Infinity; for (const c of coarse) { const d2 = (x - sx[c]) ** 2 + (z - sz[c]) ** 2; if (d2 < b2) { b2 = d2; k = c; } } }
      if (Math.sign((x - sx[k]) * lx[k] + (z - sz[k]) * lz[k]) === T.drop.side) h = lerp(h, T.drop.to, smoothstep(RS + VERGE + 1, RS + VERGE + 1 + T.drop.w, d));
    }
    const e = Math.min(ix, iz, nx - 1 - ix, nz - 1 - iz) * CELL;
    h = lerp(H0, h, smoothstep(0, EDGE_FADE, e));
    H[iz * nx + ix] = h; D[iz * nx + ix] = d;
  }

  // ---- geometry: positions, world-space UVs, vertex colours
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), col = new Float32Array(nx * nz * 3);
  const cA = new THREE.Color(T.cols.a), cB = new THREE.Color(T.cols.b), cDirt = new THREE.Color(T.cols.dirt), cRock = new THREE.Color(T.cols.rock);
  const cWet = T.cols.wet ? new THREE.Color(T.cols.wet) : null, cUnder = T.cols.under ? new THREE.Color(T.cols.under) : null;
  const c = new THREE.Color();
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const i = iz * nx + ix, x = x0 + ix * CELL, z = z0 + iz * CELL, h = H[i], d = D[i];
    pos[i * 3] = x; pos[i * 3 + 1] = h; pos[i * 3 + 2] = z;
    uv[i * 2] = x / 6; uv[i * 2 + 1] = z / 6;
    const hl = H[iz * nx + Math.max(0, ix - 1)], hr = H[iz * nx + Math.min(nx - 1, ix + 1)];
    const hd = H[Math.max(0, iz - 1) * nx + ix], hu = H[Math.min(nz - 1, iz + 1) * nx + ix];
    const slope = Math.hypot(hr - hl, hu - hd) / (2 * CELL);
    c.copy(cA).lerp(cB, clamp(fbm2(x / 28, z / 28) * 1.6 - .3, 0, 1));
    c.multiplyScalar(.92 + .16 * fbm2(x / 5 + 7, z / 5 - 3));
    c.lerp(cDirt, (1 - smoothstep(RS, RS + 3.5, d)) * .55);
    c.lerp(cRock, smoothstep(.45, .95, slope));
    if (cWet) { c.lerp(cWet, smoothstep(-.35, -.7, h)); c.lerp(cUnder, smoothstep(-.8, -1.6, h)); }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let n = 0;
  for (let iz = 0; iz < nz - 1; iz++) for (let ix = 0; ix < nx - 1; ix++) {
    const a = iz * nx + ix, b = a + 1, cc = a + nx, d = cc + 1;   // a=(0,0) b=(1,0) cc=(0,1) d=(1,1)
    idx[n++] = a; idx[n++] = cc; idx[n++] = b;
    idx[n++] = b; idx[n++] = cc; idx[n++] = d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: getTex('grain'), roughness: .96 }));
  mesh.receiveShadow = true;

  /** Height at world (x, z), consistent with the rendered triangles. */
  function heightAt(x, z) {
    const gx = (x - x0) / CELL, gz = (z - z0) / CELL;
    if (gx < 0 || gz < 0 || gx >= nx - 1 || gz >= nz - 1) return H0;
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz, i = iz * nx + ix;
    const h00 = H[i], h10 = H[i + 1], h01 = H[i + nx], h11 = H[i + nx + 1];
    return fx + fz <= 1 ? h00 + (h10 - h00) * fx + (h01 - h00) * fz : h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
  }
  /** Distance to the road centre line at world (x, z) (grid-sampled). */
  function roadDistAt(x, z) {
    const ix = clamp(Math.round((x - x0) / CELL), 0, nx - 1), iz = clamp(Math.round((z - z0) / CELL), 0, nz - 1);
    return D[iz * nx + ix];
  }
  const size = { x0, z0, x1: x0 + (nx - 1) * CELL, z1: z0 + (nz - 1) * CELL };
  /** Colour the terrain has right next to the road (used for the verge strip). */
  const vergeColor = cA.clone().lerp(cB, .5).lerp(cDirt, .25);
  return { mesh, heightAt, roadDistAt, H0, size, vergeColor, trimesh: { v: pos, i: idx } };
}
