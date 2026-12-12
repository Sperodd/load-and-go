// Builds the THREE mesh for a cargo item from its part list.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, getTex } from './textures.js';
import { partGeometry } from './itemShapes.js';
import './itemTextures.js';

function partMaterial(p) {
  const m = mat(p.c, p.rough ?? .75, p.metal ?? 0, p.em ?? null); if (p.tex) m.map = getTex(p.tex); m.userData.base = m.color.clone();
  if (p.relief) { m.bumpMap = m.map; m.bumpScale = p.relief; }                        // the picture's light and dark as height
  if (p.glass) Object.assign(m, { transparent: true, opacity: p.liquid ? .7 : .32, depthWrite: false });
  if (p.cut) m.alphaTest = .5;                                                        // holes in the picture (net)
  if (p.side2) m.side = THREE.DoubleSide;                                             // thin sheet seen from both sides
  return m;
}

const PLAIN = new Set(['box', 'cyl', 'sph']), HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
/**
 * Pointing at cargo and stacking on it look for the drawn meshes. Between the spokes of a detailed
 * model they would find the floor, so there they hit the (undrawn) collider shapes instead.
 */
function pickByColliders(g, def) {
  for (const mesh of g.children) mesh.raycast = () => {};
  for (const p of def.parts) {
    if (p.d) continue;
    const mesh = new THREE.Mesh(partGeometry({ ...p, rt: undefined, rb: undefined, r: p.R ?? p.r }), HIDDEN); mesh.position.set(...p.p); mesh.visible = false; g.add(mesh);
  }
}

/** Parts that look the same share one mesh, so a detailed model still costs few draw calls. */
export function buildItemVisual(def, ghostMat = null) {
  const g = new THREE.Group(), groups = new Map();
  for (const p of def.parts) {
    if (p.inv || (ghostMat && p.cut)) continue;  // collider only (bundles are drawn by their decor parts)
    const key = p.glass || p.liquid ? p          // see-through parts are sorted and the liquid tilts: each on its own
      : ghostMat ? 'ghost' : [p.c, p.rough, p.metal, p.em, p.tex, p.relief, p.cut, p.side2].join();
    if (groups.has(key)) groups.get(key).push(p); else groups.set(key, [p]);
  }
  for (const list of groups.values()) {
    const p = list[0], solo = list.length === 1;
    let geo;
    if (solo) geo = partGeometry(p);
    else { const geos = list.map(q => partGeometry(q).translate(...q.p)); geo = mergeGeometries(geos); geos.forEach(q => q.dispose()); }
    const mesh = new THREE.Mesh(geo, ghostMat ?? partMaterial(p)); if (solo) mesh.position.set(...p.p);
    if (p.liquid && !ghostMat) g.userData.liquid = mesh;   // tilted by the slosh simulation
    mesh.castShadow = !ghostMat; mesh.receiveShadow = !ghostMat; g.add(mesh);
  }
  if (!ghostMat && def.parts.some(p => !PLAIN.has(p.t))) pickByColliders(g, def);
  return g;
}

const DMG_COL = new THREE.Color(0x3a1a10);
/** Darken an item's materials according to its damage (0..1). */
export function tintItem(it) {
  it.mesh.traverse(o => {
    if (o.material?.userData.base) o.material.color.copy(o.material.userData.base).lerp(DMG_COL, Math.min(.75, it.damage * .7));
  });
}
