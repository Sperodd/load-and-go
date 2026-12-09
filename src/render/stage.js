// Renderer, scene, camera, lights and sky dome.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { $, V3 } from '../core/util.js';

export const canvas = $('#c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .2, 2600);

export const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.enablePan = false; controls.enabled = false;
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: null };
controls.minDistance = 3; controls.maxDistance = 20; controls.maxPolarAngle = 1.48;

export const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6f8a52, .95); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 220 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
export const SUN_OFF = new V3(-45, 80, -30);

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vD; void main(){ float h=clamp(vD.y,0.,1.); gl_FragColor=vec4(mix(bot,top,pow(h,.55)),1.); }',
});
export const sky = new THREE.Mesh(new THREE.SphereGeometry(2200, 24, 12), skyMat);
sky.renderOrder = -1; scene.add(sky);

/** Apply a theme's sky, fog and light settings. */
export function applyEnv(TH) {
  skyMat.uniforms.top.value.set(TH.top); skyMat.uniforms.bot.value.set(TH.bot);
  scene.fog = new THREE.Fog(TH.bot, TH.fog[0], TH.fog[1]);
  hemi.color.set(TH.hemi[0]); hemi.groundColor.set(TH.hemi[1]); hemi.intensity = TH.hemi[2];
  sun.intensity = TH.sun;
}

/** Keep the sun's shadow frustum centred on a point (the truck). */
export function followSun(p) { sun.position.copy(p).add(SUN_OFF); sun.target.position.copy(p); }

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
