// Builds the THREE mesh for a cargo item from its part list.
import * as THREE from 'three';
import { mat, getTex } from './textures.js';
import './itemTextures.js';

export function buildItemVisual(def, ghostMat = null) {
  const g = new THREE.Group();
  for (const p of def.parts) {
    if (p.inv) continue;                         // collider only (bundles are drawn by their decor parts)
    let geo;
    if (p.t === 'box') geo = new THREE.BoxGeometry(...p.s);
    else if (p.t === 'cyl') {
      geo = new THREE.CylinderGeometry(p.rt ?? p.r, p.rb ?? p.r, p.h, 22);
      if (p.axis === 'x') geo.rotateZ(Math.PI / 2);
      if (p.axis === 'z') geo.rotateX(Math.PI / 2);
    } else geo = new THREE.SphereGeometry(p.r, 18, 12);
    let m;
    if (ghostMat) m = ghostMat;
    else {
      m = mat(p.c, p.rough ?? .75, p.metal ?? 0, p.em ?? null); if (p.tex) m.map = getTex(p.tex); m.userData.base = m.color.clone();
      if (p.glass) Object.assign(m, { transparent: true, opacity: p.liquid ? .7 : .32, depthWrite: false });
    }
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(...p.p);
    if (p.liquid && !ghostMat) g.userData.liquid = mesh;   // tilted by the slosh simulation
    mesh.castShadow = !ghostMat; mesh.receiveShadow = !ghostMat; g.add(mesh);
  }
  return g;
}

const DMG_COL = new THREE.Color(0x3a1a10);
/** Darken an item's materials according to its damage (0..1). */
export function tintItem(it) {
  it.mesh.traverse(o => {
    if (o.material?.userData.base) o.material.color.copy(o.material.userData.base).lerp(DMG_COL, Math.min(.75, it.damage * .7));
  });
}
