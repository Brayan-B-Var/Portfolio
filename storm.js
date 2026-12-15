/* ==========================================================
   Storm: 3D background for Brayan's portfolio
   Three.js r0.143.0, self-hosted in assets/vendor/three/.
   Scene, shaders, layers and composer pipeline follow the
   Storm spec. Colours are the midnight black and frost white
   palette from that spec's parameter list.
   ========================================================== */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GammaCorrectionShader } from 'three/addons/shaders/GammaCorrectionShader.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';

const canvas = document.getElementById('scene');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const LAYERS = { NONE: 0, TORUS_SCENE: 1, BLOOM_SCENE: 2, ENTIRE_SCENE: 3 };

// Parameter values from the spec's "use exactly these" list
const CONFIG = {
  bgColor: '#080908', flameColor: '#131212', flameColor2: '#080608', flameAmt: 0.2,
  atmoColor: '#0a080a', atmoCount: 300, atmoSize: 24, atmoSpeed: 1,
  coreColor: '#100d11', midColor: '#0b0b0d', rimColor: '#e0f2e5',
  opacity: 2, pointSize: 80, brightness: 1.6, spin: 0.03, blowUp: 0,
  repelRadius: 1.4, repelStrength: 4, scrollDive: 3, scrollGrow: 0.5, scrollSpin: 0.6, parallax: 0.7,
};

function hexToVec3(hex) {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

const Lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Pointer state, shared by the storm and its cursor void
const POINTER = { ndc: new THREE.Vector2(0, 0), world: new THREE.Vector3(), activity: 0, active: false, lastMove: performance.now() };

/* ---------- Procedural birds (hero only) ----------
   Small songbirds built from primitives: body, head with eyes, a long tail,
   and two folding wings that flap. Each bird flies its own loop and banks
   into the turns. Follows the animate-procedural-birds rules: a recognisable
   silhouette, a moving head and tail, and time-based motion. */
function smooth01(a, b, x) {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

function tailShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.045, 0); s.lineTo(0.045, 0); s.lineTo(0.035, 0.2); s.lineTo(-0.035, 0.2); s.closePath();
  return s;
}

function wingShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.012);
  s.quadraticCurveTo(0.14, 0.03, 0.24, 0.018);
  s.lineTo(0.3, -0.004);                       // outer primaries narrow to the tip
  s.lineTo(0.25, -0.02);
  s.quadraticCurveTo(0.14, -0.05, 0.04, -0.035);
  s.lineTo(0, -0.02);
  s.closePath();
  return s;
}

function makeBirdModel(mat, eyeMat) {
  const root = new THREE.Group();              // position and heading (lookAt each frame)
  const roll = new THREE.Group();              // banking into turns
  root.add(roll);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), mat);
  body.scale.set(0.9, 0.8, 2.3);
  roll.add(body);

  const head = new THREE.Group();
  head.position.set(0, 0.07, 0.22);
  roll.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 9), mat));
  const bill = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.1, 8), mat);
  bill.rotation.x = Math.PI / 2;
  bill.position.set(0, -0.01, 0.11);
  head.add(bill);
  [-1, 1].forEach((s) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), eyeMat);
    eye.position.set(s * 0.035, 0.012, 0.045);
    head.add(eye);
  });

  const tail = new THREE.Group();
  tail.position.set(0, 0.02, -0.2);
  roll.add(tail);
  const tailGeo = new THREE.ShapeGeometry(tailShape());
  tailGeo.rotateX(-Math.PI / 2);               // lay the tail flat, pointing back
  tail.add(new THREE.Mesh(tailGeo, mat));

  const wingGeo = new THREE.ShapeGeometry(wingShape());
  const wings = [1, -1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.06, 0.03, 0.05);
    pivot.scale.x = side;                      // mirror the left wing
    pivot.add(new THREE.Mesh(wingGeo, mat));
    roll.add(pivot);
    return { pivot, side };
  });

  return {
    root, roll, head, tail,
    pose(time, phase) {
      const flap = Math.sin(time * 9.0 + phase);
      wings.forEach((w) => { w.pivot.rotation.z = w.side * (0.2 + 0.6 * flap); });
      head.rotation.y = Math.sin(time * 0.6 + phase) * 0.35;
      head.rotation.x = Math.sin(time * 0.37 + phase * 2) * 0.12;
      tail.rotation.x = Math.sin(time * 2.1 + phase) * 0.08;
    },
  };
}

// Each bird flies a loop around the hero: centre, radius, speed and phase
const BIRD_DEFS = [
  { c: [0, 0.3, 0],       r: [2.4, 0.5, 1.0], sp: 0.23, ph: 0.0, k: 1.25 },
  { c: [0.4, 0.9, -0.6],  r: [1.6, 0.35, 0.9], sp: 0.31, ph: 2.1, k: 1.0 },
  { c: [-0.8, -0.2, 0.4], r: [2.9, 0.6, 1.3], sp: 0.18, ph: 4.2, k: 1.1 },
  { c: [0.6, -0.5, -0.2], r: [1.9, 0.3, 0.7], sp: 0.36, ph: 1.1, k: 0.9 },
  { c: [-0.3, 1.1, -1.0], r: [1.4, 0.25, 0.6], sp: 0.27, ph: 5.0, k: 0.85 },
  { c: [0.2, 0.6, 1.2],   r: [2.2, 0.45, 0.8], sp: 0.21, ph: 3.3, k: 1.0 },
  { c: [-1.2, 0.5, -0.4], r: [1.8, 0.4, 1.0], sp: 0.29, ph: 0.7, k: 0.95 },
];

function birdPath(d, th) {
  return new THREE.Vector3(
    d.c[0] + d.r[0] * Math.cos(th),
    d.c[1] + d.r[1] * Math.sin(2 * th) * 0.5,
    d.c[2] + d.r[2] * Math.sin(th)
  );
}

function buildBirds(scene, mat, eyeMat) {
  const group = new THREE.Group();
  const birds = BIRD_DEFS.map((d) => {
    const model = makeBirdModel(mat, eyeMat);
    model.root.scale.setScalar(d.k * 1.25);
    group.add(model.root);
    return { model, d };
  });
  scene.add(group);
  group.traverse((o) => o.layers.enable(LAYERS.ENTIRE_SCENE));
  return { group, birds, mats: [mat, eyeMat] };
}

function updateBirds(rig, time) {
  rig.birds.forEach(({ model, d }) => {
    const th = time * d.sp + d.ph;
    const p = birdPath(d, th);
    const q = birdPath(d, th + 0.02);
    model.root.position.copy(p);
    model.root.lookAt(q);
    model.roll.rotation.z = Math.cos(th) * 0.35;   // bank into the turn
    model.pose(time, d.ph);
  });
}

function startStorm() {
  const renderer = new THREE.WebGL1Renderer({ canvas, antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.Fog(0x000000, 0, 15);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.set(0, 0, 7);
  scene.add(camera);
  camera.layers.enable(LAYERS.TORUS_SCENE);
  camera.layers.enable(LAYERS.BLOOM_SCENE);
  camera.layers.enable(LAYERS.ENTIRE_SCENE);

  /* ---------- Storm points ---------- */
  const count = 50000, radius = 2.5;
  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const noises = new Float32Array(count);
  const radialPush = new Float32Array(count);
  const mixv = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    let u, v, s;
    do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; s = u * u + v * v; } while (s >= 1 || s === 0);
    const factor = 2 * Math.sqrt(1 - s);
    const dx = u * factor, dy = v * factor, dz = 1 - 2 * s;
    const rN = Math.pow(Math.random(), 0.4);
    const r = radius * (0.55 + rN * 0.45);
    positions[i3] = dx * r; positions[i3 + 1] = dy * r; positions[i3 + 2] = dz * r;
    mixv[i] = rN;
    scales[i] = 0.45 + Math.random() * 0.8;
    noises[i] = Math.random();
    radialPush[i] = 0.4 + rN * 1.1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aScale', new THREE.Float32BufferAttribute(scales, 1));
  geo.setAttribute('aNoise', new THREE.Float32BufferAttribute(noises, 1));
  geo.setAttribute('aRadialPush', new THREE.Float32BufferAttribute(radialPush, 1));
  geo.setAttribute('aMix', new THREE.Float32BufferAttribute(mixv, 1));

  const stormUniforms = {
    uTime: { value: 0 },
    uSize: { value: CONFIG.pointSize },
    uOpacity: { value: 0 },
    uBlowUp: { value: CONFIG.blowUp },
    uCursor: { value: new THREE.Vector3() },
    uRepelRadius: { value: CONFIG.repelRadius },
    uRepelStrength: { value: CONFIG.repelStrength },
    uActivity: { value: 0 },
    uCore: { value: hexToVec3(CONFIG.coreColor) },
    uMid: { value: hexToVec3(CONFIG.midColor) },
    uRim: { value: hexToVec3(CONFIG.rimColor) },
    uBrightness: { value: CONFIG.brightness },
  };

  const stormMat = new THREE.ShaderMaterial({
    uniforms: stormUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime; uniform float uSize; uniform float uBlowUp;
      uniform vec3 uCursor; uniform float uRepelRadius; uniform float uRepelStrength; uniform float uActivity;
      uniform vec3 uCore; uniform vec3 uMid; uniform vec3 uRim;
      attribute float aScale; attribute float aNoise; attribute float aRadialPush; attribute float aMix;
      varying vec3 vColor; varying float vBlowUp;
      void main() {
        vec3 pos = position;
        float t = uTime * 1.4 + aNoise * 6.2831;
        float wobble = sin(t) * 0.1 * aRadialPush;
        pos *= 1.0 + wobble;
        float swirlAngle = uTime * 0.05 + aNoise * 6.2831;
        mat2 swirl = mat2(cos(swirlAngle), -sin(swirlAngle), sin(swirlAngle), cos(swirlAngle));
        pos.xz = swirl * pos.xz;
        vec3 outward = normalize(pos + vec3(0.0001));
        float blow = uBlowUp * uBlowUp;
        pos += outward * blow * (10.0 + aNoise * 18.0) * aRadialPush;
        vec4 modelPosition = modelMatrix * vec4(pos, 1.0);
        vec3 toParticle = modelPosition.xyz - uCursor;
        float dist = length(toParticle);
        float falloff = smoothstep(uRepelRadius, 0.0, dist);
        modelPosition.xyz += normalize(toParticle + vec3(0.0001)) * falloff * uRepelStrength * uActivity;
        vec4 viewPosition = viewMatrix * modelPosition;
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = uSize * aScale;
        gl_PointSize *= (1.0 / -viewPosition.z);
        float t1 = smoothstep(0.25, 0.85, aMix);
        vec3 mix1 = mix(uCore, uMid, t1);
        float t2 = clamp((aMix - 0.7) * 3.0, 0.0, 1.0);
        vColor = mix(mix1, uRim, t2);
        vBlowUp = uBlowUp;
      }`,
    fragmentShader: `
      uniform float uOpacity; uniform float uBrightness;
      varying vec3 vColor; varying float vBlowUp;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        float strength = pow(1.0 - d * 2.0, 4.5);
        vec3 color = mix(vec3(0.0), vColor, strength);
        float blowFade = 1.0 - smoothstep(0.15, 1.0, vBlowUp);
        gl_FragColor = vec4(color * uBrightness, strength * uOpacity * blowFade);
      }`,
  });

  const points = new THREE.Points(geo, stormMat);
  points.layers.enable(LAYERS.ENTIRE_SCENE);
  const group = new THREE.Group();
  group.add(points);
  scene.add(group);

  /* ---------- Ambient motes (follow the camera) ---------- */
  const N = Math.round(CONFIG.atmoCount);
  const aPos = new Float32Array(N * 3), aSize = new Float32Array(N), aSeed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    aPos[i * 3] = 2 * Math.random() - 1; aPos[i * 3 + 1] = 2 * Math.random() - 1; aPos[i * 3 + 2] = 2 * Math.random() - 1;
    aSize[i] = CONFIG.atmoSize * (0.4 + Math.random());
    aSeed[i] = Math.random();
  }
  const atmoGeo = new THREE.BufferGeometry();
  atmoGeo.setAttribute('position', new THREE.Float32BufferAttribute(aPos, 3));
  atmoGeo.setAttribute('size', new THREE.Float32BufferAttribute(aSize, 1));
  atmoGeo.setAttribute('seed', new THREE.Float32BufferAttribute(aSeed, 1));

  const atmoMat = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: hexToVec3(CONFIG.atmoColor) },
      uRes: { value: new THREE.Vector2(window.innerWidth * window.devicePixelRatio, window.innerHeight * window.devicePixelRatio) },
    },
    vertexShader: `
      attribute float size; attribute float seed; uniform float uTime; uniform vec2 uRes;
      varying float vA;
      vec3 warp(vec3 p, float t){ float c=0.9,a=1.9,b=0.02,s=0.05; p*=2.;
        p.x+=c*sin(s*t+a*p.y)+t*b; p.y+=c*cos(s*t+a*p.x); p.y+=c*sin(s*t+a*p.z)+t*b;
        p.z+=c*cos(s*t+a*p.y); p.z+=c*sin(s*t+a*p.x); p.x+=c*cos(s*t+a*p.z);
        return cos(p+vec3(1,2,4)); }
      void main(){
        vec3 v = position*4.0 + warp(position, uTime)*1.2;
        vec4 mv = modelViewMatrix * vec4(v, 1.0);
        float r = length(v); float farF = 1.0 - smoothstep(5.0, 6.5, r); float nearF = smoothstep(0.0, 0.5, -mv.z);
        vA = farF * nearF;
        gl_PointSize = size * uRes.y / 900.0 / -mv.z; gl_PointSize = max(gl_PointSize, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying float vA;
      void main(){ vec2 p = gl_PointCoord - 0.5; float l = length(p); if (l > 0.5) discard;
        float tex = smoothstep(0.5, 0.0, l); gl_FragColor = vec4(uColor * tex, tex * vA * 0.6); }`,
  });

  const atmo = new THREE.Points(atmoGeo, atmoMat);
  atmo.frustumCulled = false;
  atmo.layers.enable(LAYERS.ENTIRE_SCENE);
  atmo.onBeforeRender = () => {
    const t = performance.now() / 1000;
    atmoMat.uniforms.uTime.value = t * CONFIG.atmoSpeed * 8.0;
    atmo.position.copy(camera.position);
    finalPass.uniforms.iTime.value = t;
  };
  scene.add(atmo);

  /* ---------- Composite: dark plum base, corner flames, bloom ---------- */
  const FinalPass = {
    uniforms: {
      iTime: { value: 0 },
      tDiffuse: { value: null }, torusTexture: { value: null }, bloomTexture: { value: null }, haloTexture: { value: null },
      uBg: { value: hexToVec3(CONFIG.bgColor) },
      uFlameA: { value: hexToVec3(CONFIG.flameColor) },
      uFlameB: { value: hexToVec3(CONFIG.flameColor2) },
      uFlameAmt: { value: CONFIG.flameAmt },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float iTime; uniform sampler2D tDiffuse; uniform sampler2D bloomTexture; uniform sampler2D torusTexture; uniform sampler2D haloTexture;
      uniform vec3 uBg; uniform vec3 uFlameA; uniform vec3 uFlameB; uniform float uFlameAmt;
      varying vec2 vUv;
      vec3 warp3d(vec3 pos, float t){ float curv=.8,a=1.9,b=0.7; pos*=2.;
        pos.x+=curv*sin(t+a*pos.y)+t*b; pos.y+=curv*cos(t+a*pos.x);
        pos.y+=curv*sin(t+a*pos.z)+t*b; pos.z+=curv*cos(t+a*pos.y);
        pos.z+=curv*sin(t+a*pos.x)+t*b; pos.x+=curv*cos(t+a*pos.z);
        return 0.5+0.5*cos(pos.xyz+vec3(1,2,4)); }
      void main(){
        vec2 uv = 2.*vUv - 1.;
        vec3 w = pow(warp3d(vec3(uv.x, sin(uv.y), uv.y), iTime*1.5), vec3(1.5));
        vec3 flame = 1.5*uFlameA*w.x; flame*=w.y; flame += uFlameB*w.z;
        flame *= smoothstep(0.25, 1., abs(uv.y));
        float md = smoothstep(-0.7, 1., -uv.y*uv.x); flame *= md*md;
        vec3 bg = uBg * (1.0 - 0.4 * length(uv));
        vec3 halo = texture2D(haloTexture, vUv).xyz;
        gl_FragColor = vec4(bg + flame*uFlameAmt + texture2D(bloomTexture, vUv).xyz + texture2D(torusTexture, vUv).xyz + texture2D(tDiffuse, vUv).xyz + halo, 1.);
      }`,
  };

  const renderScene = new RenderPass(scene, camera);

  const torusComposer = new EffectComposer(renderer);
  torusComposer.renderToScreen = false;
  torusComposer.addPass(renderScene);
  torusComposer.addPass(new ShaderPass(GammaCorrectionShader));
  torusComposer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.22, 0.2, 0));
  torusComposer.addPass(new ShaderPass(CopyShader));

  const bloomComposer = new EffectComposer(renderer);
  bloomComposer.renderToScreen = false;
  bloomComposer.addPass(renderScene);
  bloomComposer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.4, 0.55, 0));
  bloomComposer.addPass(new ShaderPass(GammaCorrectionShader));

  const finalComposer = new EffectComposer(renderer);
  finalComposer.addPass(renderScene);
  const finalPass = new ShaderPass(FinalPass);
  finalComposer.addPass(finalPass);
  finalPass.uniforms.bloomTexture.value = bloomComposer.renderTarget1.texture;
  finalPass.uniforms.torusTexture.value = torusComposer.renderTarget1.texture;

  /* ---------- Scroll and pointer ---------- */
  // The spec's 300vh scroll host becomes the first two screens of this page:
  // the dive happens while you read the hero, then holds.
  let scrollTarget = 0, scrollSmooth = 0, scrollCurrent = 0;
  const mouseSmooth = { x: 0, y: 0 };

  function updateScroll() {
    scrollTarget = clamp(window.scrollY / (window.innerHeight * 2), 0, 1);
    if (reduceMotion) step();
  }
  window.addEventListener('scroll', updateScroll, { passive: true });

  window.addEventListener('mousemove', (e) => {
    if (reduceMotion) return;
    POINTER.ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    POINTER.ndc.y = -((e.clientY / window.innerHeight) * 2 - 1);
    POINTER.active = true; POINTER.lastMove = performance.now();
  }, { passive: true });
  window.addEventListener('mouseout', () => { POINTER.active = false; }, { passive: true });

  const _ndc = new THREE.Vector3(), _dir = new THREE.Vector3(), _target = new THREE.Vector3();
  function updatePointer() {
    _target.set(0, 0, 0);
    if (POINTER.active) {
      _ndc.set(POINTER.ndc.x, POINTER.ndc.y, 0.5).unproject(camera);
      _dir.copy(_ndc).sub(camera.position).normalize();
      const denom = _dir.z;
      if (Math.abs(denom) > 1e-4) {
        const t = -camera.position.z / denom;
        if (t > 0 && Number.isFinite(t)) _target.copy(camera.position).addScaledVector(_dir, t);
      }
    }
    POINTER.world.lerp(_target, 0.12);
    const idle = (performance.now() - POINTER.lastMove) / 1000;
    const want = (POINTER.active && idle < 3) ? 1 : 0;
    POINTER.activity += (want - POINTER.activity) * 0.06;
  }

  /* ---------- Birds: hero only, faded in and out by scroll ---------- */
  let birdRig = null;
  let birdWeight = 0;                          // 1 in the hero, 0 once you have scrolled past it
  let lastBirdT = performance.now() / 1000;
  if (!reduceMotion) {
    const birdMat = new THREE.MeshBasicMaterial({ color: 0xEAF1F8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const birdEyeMat = new THREE.MeshBasicMaterial({ color: 0x06070C, transparent: true, opacity: 0, depthWrite: false });
    birdRig = buildBirds(scene, birdMat, birdEyeMat);
  }

  /* ---------- Per-frame storm update ---------- */
  const storm = {
    group,
    uniforms: stormUniforms,
    t0: performance.now() / 1000,
    appearStart: performance.now(),
    render(scroll, m) {
      const t = performance.now() / 1000;
      const dt = Math.min(0.05, t - this.t0); this.t0 = t;
      this.uniforms.uTime.value = t;
      camera.position.set(m.x * CONFIG.parallax, m.y * CONFIG.parallax, 7 - scroll * CONFIG.scrollDive);
      camera.lookAt(0, 0, 0);
      this.group.scale.setScalar(1 + scroll * CONFIG.scrollGrow);
      const elapsed = performance.now() - this.appearStart;
      const fade = clamp((elapsed - 300) / 1400, 0, 1);
      this.uniforms.uOpacity.value = fade * CONFIG.opacity * (1 - 0.3 * birdWeight);
      this.uniforms.uBlowUp.value = CONFIG.blowUp;
      this.uniforms.uCursor.value.copy(POINTER.world);
      this.uniforms.uActivity.value = POINTER.activity;
      this.group.rotation.y += dt * (CONFIG.spin + scroll * CONFIG.scrollSpin);
      this.group.rotation.x += dt * CONFIG.spin * 0.33;
    },
  };

  const veil = document.querySelector('.storm-veil');

  function step() {
    const k = reduceMotion ? 1 : 0.10;
    const kc = reduceMotion ? 1 : 0.06;
    scrollSmooth = Lerp(scrollSmooth, scrollTarget, k);
    scrollCurrent = Lerp(scrollCurrent, scrollSmooth, kc);
    mouseSmooth.x = Lerp(mouseSmooth.x, POINTER.ndc.x, kc);
    mouseSmooth.y = Lerp(mouseSmooth.y, POINTER.ndc.y, kc);
    updatePointer();
    if (veil) veil.style.opacity = (0.55 + scrollCurrent * 0.45).toFixed(3);
    if (birdRig) {
      const target = 1 - smooth01(0.2, 0.85, window.scrollY / window.innerHeight);
      const nowS = performance.now() / 1000;
      const dtS = Math.min(0.1, nowS - lastBirdT); lastBirdT = nowS;
      birdWeight += (target - birdWeight) * (1 - Math.exp(-dtS * 4));   // time-based, so the mix runs at the same speed on any screen
      birdRig.group.visible = birdWeight > 0.005;
      birdRig.mats.forEach((m) => { m.opacity = birdWeight * 0.92; });
      if (birdRig.group.visible) updateBirds(birdRig, performance.now() / 1000);
    }
    storm.render(scrollCurrent, mouseSmooth);
    camera.layers.set(LAYERS.TORUS_SCENE);  torusComposer.render();
    camera.layers.set(LAYERS.BLOOM_SCENE);  bloomComposer.render();
    camera.layers.set(LAYERS.ENTIRE_SCENE); finalComposer.render();
  }

  function loop() { requestAnimationFrame(loop); step(); }

  /* ---------- Resize ---------- */
  window.addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight, dpr = window.devicePixelRatio;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    [torusComposer, bloomComposer, finalComposer].forEach((c) => { c.setPixelRatio(dpr); c.setSize(w, h); });
    atmoMat.uniforms.uRes.value.set(w * dpr, h * dpr);
    updateScroll();
  });

  canvas.style.display = 'block';
  updateScroll();
  if (reduceMotion) step(); else loop();
}

try {
  startStorm();
} catch (err) {
  // No WebGL, or the scene failed to start: hide the canvas and let the solid background show
  canvas.style.display = 'none';
  console.warn('Storm background unavailable:', err);
}
