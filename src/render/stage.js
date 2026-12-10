// Renderer, scene, camera, lights, sky dome and image-based lighting.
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
export const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .2, 3000);

export const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.enablePan = false; controls.enabled = false;
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: null };
controls.minDistance = 3; controls.maxDistance = 20; controls.maxPolarAngle = 1.48;

// ---- lights: sky/ground hemisphere + shadow-casting sun that follows the truck
export const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6f8a52, .55); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 260 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3; scene.add(sun, sun.target);
export const SUN_OFF = new V3(-45, 80, -30);
const SUN_DIR = SUN_OFF.clone().normalize();

// ---- sky: vertical gradient + horizon haze + sun disc and glow
function makeSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: SUN_DIR }, sunCol: { value: new THREE.Color(0xfff2d6) }, haze: { value: 1 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform float haze; varying vec3 vD;
      void main(){
        vec3 d=normalize(vD); float h=d.y;
        vec3 c=mix(bot, top, pow(clamp(h,0.,1.), .45));
        c=mix(c, bot*1.04, haze*exp(-abs(h)*14.)*.6);              // bright horizon band
        if(h<0.) c=mix(bot, bot*.82, clamp(-h*3.,0.,1.));          // below horizon
        float s=max(dot(d, sunDir), 0.);
        c+=sunCol*(pow(s, 900.)*6. + pow(s, 60.)*.35 + pow(s, 6.)*.12);
        gl_FragColor=vec4(c,1.);
      }`,
  });
}
const skyMat = makeSkyMaterial();
export const sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 16), skyMat);
sky.renderOrder = -1; scene.add(sky);

// ---- image-based lighting rendered from the same sky (reflections on metal, glass, paint)
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
const envSkyMat = makeSkyMaterial();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), envSkyMat));
const envGround = new THREE.Mesh(new THREE.CircleGeometry(90, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6f8a52 }));
envGround.position.y = -3; envScene.add(envGround);
let envRT = null;

/** Apply a theme's sky, fog, light settings and rebuild the environment map. */
export function applyEnv(TH) {
  for (const m of [skyMat, envSkyMat]) { m.uniforms.top.value.set(TH.top); m.uniforms.bot.value.set(TH.bot); }
  scene.fog = new THREE.Fog(TH.bot, TH.fog[0], TH.fog[1]);
  hemi.color.set(TH.hemi[0]); hemi.groundColor.set(TH.hemi[1]); hemi.intensity = TH.hemi[2] * .6;
  sun.intensity = TH.sun; sun.color.set(TH.sunColor ?? 0xfff0d8);
  for (const m of [skyMat, envSkyMat]) m.uniforms.sunCol.value.set(TH.sunColor ?? 0xfff2d6);
  envGround.material.color.set(TH.hemi[1]);
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(envScene, .04);   // low-intensity fill: hemi + sun still do most of the lighting
  scene.environment = envRT.texture;
}

/** Keep the sun's shadow frustum centred on a point (the truck). */
export function followSun(p) { sun.position.copy(p).add(SUN_OFF); sun.target.position.copy(p); }

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
