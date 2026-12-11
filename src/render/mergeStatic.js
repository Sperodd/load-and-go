// Static mesh batching: after a map is built, plain meshes that share one material (and the same
// shadow / draw settings) are baked into a single mesh per area, so the GPU gets one draw call
// instead of one per object. Nothing is simplified: every triangle, vertex colour and UV is kept,
// in the same place, with the same material object — only the number of draw calls changes.
//
// Left exactly as they are:
//   · anything under an object with userData.dynamic (moved / shown / hidden by code: loose plates,
//     crossing arms, trains, oncoming trucks, the sea) or userData.update (turning landmarks)
//   · InstancedMesh (already one draw call), Sprites, Lines, Points, skinned / morphing meshes
//   · transparent materials (their back-to-front sorting is per object), multi-material meshes,
//     meshes with custom depth materials, render callbacks, partial draw ranges, hidden meshes
//   · a material used by only one mesh in an area (nothing to gain)
// Textures cloned only to tile differently (building windows, curtain walls: the same picture with
// another repeat / offset) are joined too: each mesh's tiling is baked into its own UVs, which is
// the very sum the shader would do per vertex, and the batch draws with one untiled copy.
//
// Separate material objects with identical settings (the same colour, textures, roughness, ...)
// count as one material: `mat(0x2c3656)` called for every post makes a new but identical material.
// Materials that code changes while driving are marked and never stand in for each other:
//   material.userData.live    switched later (stop lights, crossing lamps, arrow boards): only
//                             meshes using that very object are joined, and they keep it
//   material.userData.noMerge never batched (tunnel walls that fade see-through)
//
// Meshes are grouped per CELL × CELL m area so the camera and the sun's shadow camera still skip
// the parts of the route they cannot see. The cinematic camera tests sight lines against the
// bounding box of each original prop, so those boxes are kept on the merged mesh (userData.occluders).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { isShared } from './textures.js';

const CELL = 96;
const NOOP = THREE.Object3D.prototype.onBeforeRender;

function eligible(o) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || o.userData.noMerge) return false;
  const m = o.material, g = o.geometry;
  if (!m || Array.isArray(m) || m.transparent || m.alphaHash || m.userData.noMerge) return false;
  if (o.customDepthMaterial || o.customDistanceMaterial || o.onBeforeRender !== NOOP || o.morphTargetInfluences) return false;
  if (!g?.isBufferGeometry || Object.keys(g.morphAttributes).length || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
  return Object.values(g.attributes).every(a => !a.isInterleavedBufferAttribute) && !!g.attributes.position;
}

const SKIP = new Set(['uuid', 'id', 'name', 'version', 'userData', '_listeners']);
const TILING = new Set(['offset', 'repeat', 'center', 'rotation', 'matrix', 'matrixAutoUpdate']);
const texSlots = m => Object.keys(m).filter(k => m[k]?.isTexture);

/** A texture minus its tiling: the picture and how it is sampled. */
function texShape(t) {
  const parts = ['src:' + t.source.uuid, 'mips:' + t.mipmaps.length];
  for (const k of Object.keys(t).sort()) {
    const v = t[k];
    if (!SKIP.has(k) && !TILING.has(k) && !k.startsWith('_') && v !== null && typeof v !== 'object' && typeof v !== 'function') parts.push(k + '=' + v);
  }
  return parts.join(',');
}

/** The UV tiling every texture of `m` shares (Matrix3), null without textures, false if they differ. */
function uvTiling(m) {
  const slots = texSlots(m); if (!slots.length) return null;
  let xf = null;
  for (const k of slots) {
    const t = m[k]; if (t.channel !== 0) return false;
    if (t.matrixAutoUpdate) t.updateMatrix();
    if (!xf) xf = t.matrix.clone(); else if (!xf.equals(t.matrix)) return false;
  }
  return xf;
}

/** Everything about a material that affects how it draws, as a string. Textures count by identity,
 *  or with `bake` by picture only (their tiling then goes into the UVs). */
function materialKey(m, bake) {
  if (m.userData.live || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) return m.uuid;
  const parts = [m.type];
  for (const k of Object.keys(m).sort()) {
    if (SKIP.has(k) || k.startsWith('_')) continue;
    const v = m[k];
    parts.push(k + '=' + (v == null ? v : v.isColor ? v.getHexString() : v.isTexture ? (bake ? texShape(v) : v.uuid) : v.isVector2 || v.isVector3 ? v.toArray().join(':')
      : typeof v === 'object' ? JSON.stringify(v) : typeof v === 'function' ? m.uuid : v));
  }
  return parts.join(';');
}

/** Attribute layout: only geometries with exactly the same attributes can be joined. */
const layout = g => Object.keys(g.attributes).sort().map(k => `${k}${g.attributes[k].itemSize}${g.attributes[k].normalized ? 'n' : ''}`).join(',') + (g.index ? '|i' : '');

/** A mirroring transform turns triangles inside out once baked in: restore their winding. */
function flipWinding(g) {
  if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } return; }
  for (const attr of Object.values(g.attributes)) {
    const a = attr.array, n = attr.itemSize;
    for (let v = 0; v < attr.count; v += 3) for (let k = 0; k < n; k++) { const t = a[(v + 1) * n + k]; a[(v + 1) * n + k] = a[(v + 2) * n + k]; a[(v + 2) * n + k] = t; }
  }
}

/**
 * Batch the static meshes under `root`. `hosts` are the containers merged meshes are put back into
 * (each mesh goes to its nearest host ancestor, so the camera's prop group keeps its props).
 * @returns {{ before: number, after: number, batches: number }} mesh counts, for the console / tests
 */
export function mergeStatic(root, hosts = [root]) {
  root.updateMatrixWorld(true);
  const hostSet = new Set(hosts), buckets = new Map(), _box = new THREE.Box3(), _c = new THREE.Vector3();
  const canon = new Map();   // material key → the first material seen with it (the one the batch draws with)
  const tiling = new Map(); // mesh → its material's UV tiling, for buckets that bake it
  let before = 0;
  const visit = (o, host) => {
    if (o.userData.dynamic || o.userData.update || !o.visible) return;   // hidden subtrees may be shown later
    if (hostSet.has(o)) host = o;
    for (const c of o.children) visit(c, host);
    if (o.isMesh) before++;
    if (!eligible(o)) return;
    _box.setFromObject(o); _box.getCenter(_c);
    const cell = Math.floor(_c.x / CELL) + ',' + Math.floor(_c.z / CELL);
    const xf = uvTiling(o.material), bake = !!xf && !!o.geometry.attributes.uv && !o.material.userData.live;
    if (bake) tiling.set(o, xf);
    const mk = materialKey(o.material, bake) + (bake ? '|bake' : ''); if (!canon.has(mk)) canon.set(mk, o.material);
    const key = [host.id, mk, o.castShadow, o.receiveShadow, o.renderOrder, o.frustumCulled, !!o.userData.noOcclude, layout(o.geometry), cell].join('/');
    if (!buckets.has(key)) buckets.set(key, { host, list: [], material: canon.get(mk), mk, bake });
    buckets.get(key).list.push(o);
  };
  visit(root, root);

  // one untiled copy per picture, and per material look, shared by every batch that needs it
  const plainTex = new Map(), plainMat = new Map();
  const untiled = t => {
    const k = texShape(t);
    if (!plainTex.has(k)) {
      const u = t.clone(); u.offset.set(0, 0); u.repeat.set(1, 1); u.center.set(0, 0); u.rotation = 0;
      u.matrixAutoUpdate = true; u.updateMatrix(); u.needsUpdate = true; plainTex.set(k, u);
    }
    return plainTex.get(k);
  };
  const untiledMat = (mk, src) => {
    if (!plainMat.has(mk)) { const m = src.clone(); for (const k of texSlots(src)) m[k] = untiled(src[k]); plainMat.set(mk, m); }
    return plainMat.get(mk);
  };
  const sameTex = (a, b) => texSlots(a).every(k => a[k] === b[k]);
  const _uv = new THREE.Vector3();

  const rel = new THREE.Matrix4(), inv = new THREE.Matrix4(), gone = [];
  let batches = 0;
  const dropped = new Set();
  for (const b of buckets.values()) {
    const { host, list } = b;
    if (list.length < 2) continue;
    // tiling differs within the batch: bake it into the UVs and draw with an untiled copy
    const bakeUV = b.bake && list.some(o => !sameTex(o.material, list[0].material));
    const material = bakeUV ? untiledMat(b.mk, list[0].material) : b.bake ? list[0].material : b.material;
    inv.copy(host.matrixWorld).invert();
    const geos = list.map(o => {
      const g = o.geometry.clone(); g.clearGroups();
      rel.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(rel);
      if (rel.determinant() < 0) flipWinding(g);
      if (bakeUV) {
        const uv = g.attributes.uv, xf = tiling.get(o);
        for (let i = 0; i < uv.count; i++) { _uv.set(uv.getX(i), uv.getY(i), 1).applyMatrix3(xf); uv.setXY(i, _uv.x, _uv.y); }
      }
      return g;
    });
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;                      // incompatible after all: leave these meshes alone
    merged.computeBoundingBox(); merged.computeBoundingSphere();
    const a = list[0], m = new THREE.Mesh(merged, material);
    Object.assign(m, { castShadow: a.castShadow, receiveShadow: a.receiveShadow, renderOrder: a.renderOrder, frustumCulled: a.frustumCulled, name: 'merged' });
    if (a.userData.noOcclude) m.userData.noOcclude = true;
    else m.userData.occluders = list.map(o => _box.setFromObject(o).clone());   // see game/camera.js
    host.add(m); batches++;
    for (const o of list) { o.parent.remove(o); gone.push(o.geometry); if (o.material !== material) dropped.add(o.material); }
  }
  // free the GPU copies of geometry no longer drawn (a geometry still used elsewhere is kept)
  const used = new Set(); root.traverse(o => { if (o.geometry) used.add(o.geometry); });
  for (const g of new Set(gone)) if (!used.has(g)) g.dispose();
  const usedM = new Set(); root.traverse(o => { if (o.material) [].concat(o.material).forEach(m => usedM.add(m)); });
  const usedT = new Set(); for (const m of usedM) for (const k of texSlots(m)) usedT.add(m[k]);
  for (const m of dropped) {
    if (usedM.has(m)) continue;
    for (const k of texSlots(m)) if (!usedT.has(m[k]) && !isShared(m[k])) m[k].dispose();
    m.dispose();   // never drawn: only its look-alike is
  }
  let after = 0; root.traverse(o => { if (o.isMesh) after++; });
  return { before, after, batches };
}
