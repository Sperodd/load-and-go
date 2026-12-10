// Renderer, scene, camera, lights, sky dome and image-based lighting.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { $, V3 } from '../core/util.js';
import { bindGraphics } from '../systems/graphics.js';

export const canvas = $('#c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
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
bindGraphics({ renderer, scene, sun });   // render scale and shadow quality (src/systems/graphics.js)
export const SUN_OFF = new V3(-45, 80, -30);        // light position relative to the truck (a theme's moon moves it)
const SUN_DAY = SUN_OFF.clone();
const SUN_DIR = SUN_OFF.clone().normalize();
const MOON_DIR = new V3(0, 1, 0);

// ---- sky: vertical gradient + horizon haze + sun disc and glow
function makeSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: SUN_DIR }, sunCol: { value: new THREE.Color(0xfff2d6) }, haze: { value: 1 },
      sunAmt: { value: 1 }, moonDir: { value: MOON_DIR }, moonCol: { value: new THREE.Color(0xf2eee0) }, moonR: { value: 0 },
    },
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform float haze;
      uniform float sunAmt; uniform vec3 moonDir; uniform vec3 moonCol; uniform float moonR; varying vec3 vD;
      float blob(vec2 p, vec2 c, float r){ return smoothstep(r, r*.35, length(p-c)); }
      void main(){
        vec3 d=normalize(vD); float h=d.y;
        vec3 c=mix(bot, top, pow(clamp(h,0.,1.), .45));
        c=mix(c, bot*1.04, haze*exp(-abs(h)*14.)*.6);              // bright horizon band
        if(h<0.) c=mix(bot, bot*.82, clamp(-h*3.,0.,1.));          // below horizon
        float s=max(dot(d, sunDir), 0.);
        c+=sunAmt*sunCol*(pow(s, 900.)*6. + pow(s, 60.)*.35 + pow(s, 6.)*.12);
        if(moonR>0.){                                                // night: moon disc with darker maria, faint halo
          float m=dot(d, moonDir), cr=cos(moonR);
          c+=moonCol*(pow(max(m,0.), 2500.)*.16 + pow(max(m,0.), 160.)*.05);
          if(m>cr-.0004){
            vec3 rt=normalize(cross(vec3(0.,1.,0.), moonDir)), up=cross(moonDir, rt);
            vec2 p=vec2(dot(d,rt), dot(d,up))/sin(moonR);
            float lum=(.84+.16*sqrt(max(0.,1.-dot(p,p)))) * (1.-.11*blob(p,vec2(-.32,.18),.55)-.08*blob(p,vec2(.12,-.2),.4)-.06*blob(p,vec2(.38,.38),.22)-.05*blob(p,vec2(-.1,-.55),.25));
            c=mix(c, moonCol*lum, smoothstep(cr-.0004, cr+.0004, m));
          }
        }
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

/**
 * Apply a theme's sky, fog, light settings and rebuild the environment map.
 * A theme with `moon` gets a moon in the sky and its directional light becomes moonlight from the
 * moon's side of the sky; `heading` (the course's overall direction, xz) places the moon ahead
 * and a little to one side, so the chase camera sees it.
 */
export function applyEnv(TH, heading = null) {
  const M = TH.moon;
  if (M) {
    const h = heading ? heading.clone().setY(0).normalize() : new V3(0, 0, 1), right = new V3(-h.z, 0, h.x), D = Math.PI / 180;
    const dirAt = (el, az) => h.clone().multiplyScalar(Math.cos(az * D) * Math.cos(el * D)).addScaledVector(right, Math.sin(az * D) * Math.cos(el * D)).setY(Math.sin(el * D)).normalize();
    MOON_DIR.copy(dirAt(M.el, M.az));
    SUN_OFF.copy(dirAt(M.lightEl, M.az)).multiplyScalar(SUN_DAY.length());   // moonlight comes from high up on the moon's side
  } else SUN_OFF.copy(SUN_DAY);
  SUN_DIR.copy(SUN_OFF).normalize();
  for (const m of [skyMat, envSkyMat]) {
    m.uniforms.sunAmt.value = M ? 0 : 1; m.uniforms.moonR.value = M ? M.size * Math.PI / 180 : 0;
    if (M) m.uniforms.moonCol.value.set(M.color);
  }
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
