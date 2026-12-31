import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { CHAPTERS } from './chapters.js';
import { createSkyAndTerrain } from './skyAndTerrain.js';
import { createPavilion } from './pavilion.js';
import { createFloraAndProps } from './floraAndProps.js';
import { FireworksSystem } from './fireworks.js';

// =====================================================================
// PERSISTENT 3D WORLD CONDUCTOR
// ACES Filmic + RoomEnvironment PMREM + EffectComposer/Bloom/OutputPass
// Smooth CatmullRomCurve3 + Hermite camera rail & continuous day-night morph
// =====================================================================

const MOOD_MORNING = {
  skyZenith: new THREE.Color('#CBE5F6'),
  skyMid: new THREE.Color('#FFE8D6'),
  skyHorizon: new THREE.Color('#FCD9A0'),
  fogColor: new THREE.Color('#FCE6C8'),
  fogDensity: 0.0072,
  sunColor: new THREE.Color('#FFF2D6'),
  sunDir: new THREE.Vector3(-0.34, 0.34, -0.88).normalize(),
  sunIntensity: 2.35,
  sunGlow: 1.0,
  hemiSky: new THREE.Color('#EAF4FF'),
  hemiGround: new THREE.Color('#9E6D4B'),
  hemiIntensity: 1.15,
  waterDeep: new THREE.Color('#14586A'),
  waterShallow: new THREE.Color('#2E8A94'),
  waterSkyReflect: new THREE.Color('#C4E2EC'),
  panoTint: new THREE.Color('#FFF7EB'),
  floraTint: new THREE.Color('#FFFBF4'),
  lanternGlow: 0.14,
  hoaDangAlpha: 0.18,
  starAlpha: 0.0,
  exposure: 1.04
};

const MOOD_SUNSET = {
  skyZenith: new THREE.Color('#5C2A4D'),
  skyMid: new THREE.Color('#D96B78'),
  skyHorizon: new THREE.Color('#F59E6C'),
  fogColor: new THREE.Color('#B86A6F'),
  fogDensity: 0.0095,
  sunColor: new THREE.Color('#FFAE70'),
  sunDir: new THREE.Vector3(-0.42, 0.13, -0.90).normalize(),
  sunIntensity: 1.6,
  sunGlow: 1.15,
  hemiSky: new THREE.Color('#FFA98E'),
  hemiGround: new THREE.Color('#4B2D3E'),
  hemiIntensity: 0.90,
  waterDeep: new THREE.Color('#2A294E'),
  waterShallow: new THREE.Color('#66405C'),
  waterSkyReflect: new THREE.Color('#E08A78'),
  panoTint: new THREE.Color('#FFD0B2'),
  floraTint: new THREE.Color('#FFE2CC'),
  lanternGlow: 0.82,
  hoaDangAlpha: 0.95,
  starAlpha: 0.16,
  exposure: 1.10
};

const MOOD_NIGHT = {
  skyZenith: new THREE.Color('#0C1438'),
  skyMid: new THREE.Color('#131B44'),
  skyHorizon: new THREE.Color('#1B1F4B'),
  fogColor: new THREE.Color('#141A3E'),
  fogDensity: 0.0082,
  sunColor: new THREE.Color('#8BA8FF'),
  sunDir: new THREE.Vector3(0.32, 0.56, -0.76).normalize(),
  sunIntensity: 0.72,
  sunGlow: 0.08,
  hemiSky: new THREE.Color('#4A64A8'),
  hemiGround: new THREE.Color('#21172E'),
  hemiIntensity: 0.65,
  waterDeep: new THREE.Color('#091230'),
  waterShallow: new THREE.Color('#13224E'),
  waterSkyReflect: new THREE.Color('#1B295E'),
  panoTint: new THREE.Color('#343D6E'),
  floraTint: new THREE.Color('#9AA4C8'),
  lanternGlow: 1.0,
  hoaDangAlpha: 1.0,
  starAlpha: 1.0,
  exposure: 1.18
};

function lerpMood(out, a, b, t) {
  out.skyZenith.lerpColors(a.skyZenith, b.skyZenith, t);
  out.skyMid.lerpColors(a.skyMid, b.skyMid, t);
  out.skyHorizon.lerpColors(a.skyHorizon, b.skyHorizon, t);
  out.fogColor.lerpColors(a.fogColor, b.fogColor, t);
  out.fogDensity = THREE.MathUtils.lerp(a.fogDensity, b.fogDensity, t);
  out.sunColor.lerpColors(a.sunColor, b.sunColor, t);
  out.sunDir.lerpVectors(a.sunDir, b.sunDir, t).normalize();
  out.sunIntensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t);
  out.sunGlow = THREE.MathUtils.lerp(a.sunGlow, b.sunGlow, t);
  out.hemiSky.lerpColors(a.hemiSky, b.hemiSky, t);
  out.hemiGround.lerpColors(a.hemiGround, b.hemiGround, t);
  out.hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, t);
  out.waterDeep.lerpColors(a.waterDeep, b.waterDeep, t);
  out.waterShallow.lerpColors(a.waterShallow, b.waterShallow, t);
  out.waterSkyReflect.lerpColors(a.waterSkyReflect, b.waterSkyReflect, t);
  out.panoTint.lerpColors(a.panoTint, b.panoTint, t);
  out.floraTint.lerpColors(a.floraTint, b.floraTint, t);
  out.lanternGlow = THREE.MathUtils.lerp(a.lanternGlow, b.lanternGlow, t);
  out.hoaDangAlpha = THREE.MathUtils.lerp(a.hoaDangAlpha, b.hoaDangAlpha, t);
  out.starAlpha = THREE.MathUtils.lerp(a.starAlpha, b.starAlpha, t);
  out.exposure = THREE.MathUtils.lerp(a.exposure, b.exposure, t);
}

function cloneMood(m) {
  return {
    skyZenith: m.skyZenith.clone(),
    skyMid: m.skyMid.clone(),
    skyHorizon: m.skyHorizon.clone(),
    fogColor: m.fogColor.clone(),
    fogDensity: m.fogDensity,
    sunColor: m.sunColor.clone(),
    sunDir: m.sunDir.clone(),
    sunIntensity: m.sunIntensity,
    sunGlow: m.sunGlow,
    hemiSky: m.hemiSky.clone(),
    hemiGround: m.hemiGround.clone(),
    hemiIntensity: m.hemiIntensity,
    waterDeep: m.waterDeep.clone(),
    waterShallow: m.waterShallow.clone(),
    waterSkyReflect: m.waterSkyReflect.clone(),
    panoTint: m.panoTint.clone(),
    floraTint: m.floraTint.clone(),
    lanternGlow: m.lanternGlow,
    hoaDangAlpha: m.hoaDangAlpha,
    starAlpha: m.starAlpha,
    exposure: m.exposure
  };
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const isIOSDevice = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export class TetWorld {
  constructor(canvas, { reducedMotion = false, onLixiClick = null } = {}) {
    this.canvas = canvas;
    this.reducedMotion = reducedMotion;
    this.onLixiClick = onLixiClick;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isIOS = isIOSDevice();
    this.isMobile = this.width < 820 || window.matchMedia('(pointer: coarse)').matches;

    // Scroll state: targetProgress exact from native scroll, smoothProgress damped for cinema
    this.targetProgress = 0;
    this.smoothProgress = 0;
    this.activeChapter = 0;

    // Subtle pointer parallax
    this.pointer = new THREE.Vector2(0, 0);
    this.pointerNDC = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();
    this.hoveredLixi = -1;

    this.mood = cloneMood(MOOD_MORNING);
    this._tmpPosA = new THREE.Vector3();
    this._tmpPosB = new THREE.Vector3();
    this._tmpPosCurve = new THREE.Vector3();
    this._tmpTgtA = new THREE.Vector3();
    this._tmpTgtB = new THREE.Vector3();
    this._tmpTgtCurve = new THREE.Vector3();
    this._camPos = new THREE.Vector3();
    this._camTarget = new THREE.Vector3();

    this._initRenderer();
    this._initLighting();
    this._buildCurves();

    const loader = new THREE.TextureLoader();
    this.contextLost = false;
    this.sky = createSkyAndTerrain(this.scene, loader, { isMobile: this.isMobile });
    this.pavilion = createPavilion(this.scene, loader, { isMobile: this.isMobile });
    this.flora = createFloraAndProps(this.scene, loader, { isMobile: this.isMobile });
    this.fireworks = new FireworksSystem(this.scene, { isMobile: this.isMobile });

    this._bindEvents();
    this.updateCamera(0, true);
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: this.isMobile ? 'default' : 'high-performance'
    });
    const ratio = this.isMobile
      ? Math.min(window.devicePixelRatio || 1, this.isIOS ? 1.5 : 1.75)
      : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = MOOD_MORNING.exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Watercolor diorama pieces use MeshBasicMaterial, so shadow mapping is unused GPU overhead
    this.renderer.shadowMap.enabled = false;

    this.scene = new THREE.Scene();
    this.scene.background = MOOD_MORNING.skyHorizon.clone();
    this.scene.fog = new THREE.FogExp2(MOOD_MORNING.fogColor.getHex(), MOOD_MORNING.fogDensity);

    this.camera = new THREE.PerspectiveCamera(44, this.width / this.height, 0.2, 260);

    this.envRT = null;
    this.composer = null;
    this.bloomPass = null;

    if (!this.isMobile) {
      // RoomEnvironment PMREM for rich PBR brass & ironwood sheen on desktop
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      pmrem.dispose();

      // Subtle luxury post-processing: RenderPass + UnrealBloomPass + OutputPass
      this.composer = new EffectComposer(this.renderer);
      this.composer.setPixelRatio(ratio);
      this.composer.setSize(this.width, this.height);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(this.width, this.height),
        0.42, // strength
        0.55, // radius
        0.84  // threshold
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }
  }

  _initLighting() {
    this.sunLight = new THREE.DirectionalLight('#FFF2D6', MOOD_MORNING.sunIntensity);
    this.sunLight.position.set(-14, 18, 12);
    this.sunLight.castShadow = false;
    this.scene.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight('#FFEBE0', '#B86B4B', MOOD_MORNING.hemiIntensity);
    this.scene.add(this.hemiLight);
  }

  _buildCurves() {
    const pick = (ch) => (this.isMobile && ch.camera.mobile ? ch.camera.mobile : ch.camera);
    this.posCurve = new THREE.CatmullRomCurve3(
      CHAPTERS.map((ch) => new THREE.Vector3(...pick(ch).pos)),
      false,
      'centripetal'
    );
    this.tgtCurve = new THREE.CatmullRomCurve3(
      CHAPTERS.map((ch) => new THREE.Vector3(...pick(ch).target)),
      false,
      'centripetal'
    );
  }

  setScrollProgress(p, chapterIndex) {
    this.targetProgress = Math.max(0, Math.min(1, p));
    this.activeChapter = chapterIndex;
    this.fireworks.setActive(this.targetProgress >= 0.87 || chapterIndex === 7);
  }

  updateMood(p) {
    // Ch.01-05 (0.0 -> 0.58): Bright sunlit Mùng 1 morning
    // Ch.06-07 (0.58 -> 0.86): Warm honey-coral-plum sunset
    // Ch.08 (0.86 -> 1.0): Deep royal indigo starry night
    if (p <= 0.58) {
      lerpMood(this.mood, MOOD_MORNING, MOOD_MORNING, 0);
    } else if (p <= 0.85) {
      const t = smoothstep(0.58, 0.85, p);
      lerpMood(this.mood, MOOD_MORNING, MOOD_SUNSET, t);
    } else {
      const t = smoothstep(0.85, 0.96, p);
      lerpMood(this.mood, MOOD_SUNSET, MOOD_NIGHT, t);
    }

    this.scene.background.copy(this.mood.skyHorizon);
    this.scene.fog.color.copy(this.mood.fogColor);
    this.scene.fog.density = this.mood.fogDensity;

    this.sunLight.color.copy(this.mood.sunColor);
    this.sunLight.intensity = this.mood.sunIntensity;
    this.sunLight.position.set(
      this.mood.sunDir.x * 26,
      Math.max(4, this.mood.sunDir.y * 28),
      10 + this.mood.sunDir.z * 8
    );

    this.hemiLight.color.copy(this.mood.hemiSky);
    this.hemiLight.groundColor.copy(this.mood.hemiGround);
    this.hemiLight.intensity = this.mood.hemiIntensity;

    this.renderer.toneMappingExposure = this.mood.exposure;
    // Show floating 4 Lì Xì cleanly around Chapter 06 (progress ~0.714) so Ch.01 & Ch.08 stay unobstructed!
    const dLixi = Math.abs(p - 5 / 7);
    this.mood.lixiAlpha = Math.max(0, Math.min(1, 1 - (dLixi - 0.06) / 0.11));
    // Slightly boost bloom softly for glowing lanterns & cinema fireworks at night (desktop)
    if (this.bloomPass) {
      this.bloomPass.strength = 0.34 + this.mood.starAlpha * 0.22;
    }
  }

  updateCamera(p, snap = false) {
    const segCount = CHAPTERS.length - 1;
    const f = p * segCount;
    const idx = Math.min(segCount - 1, Math.floor(f));
    const lt = f - idx;
    const h = lt * lt * (3 - 2 * lt); // Hermite ease

    const pick = (ch) => (this.isMobile && ch.camera.mobile ? ch.camera.mobile : ch.camera);
    const a = pick(CHAPTERS[idx]);
    const b = pick(CHAPTERS[idx + 1]);

    this._tmpPosA.set(...a.pos);
    this._tmpPosB.set(...b.pos);
    this._tmpPosA.lerp(this._tmpPosB, h);
    this.posCurve.getPoint(p, this._tmpPosCurve);

    this._tmpTgtA.set(...a.target);
    this._tmpTgtB.set(...b.target);
    this._tmpTgtA.lerp(this._tmpTgtB, h);
    this.tgtCurve.getPoint(p, this._tmpTgtCurve);

    // Blend spline arc mid-transition while landing exact on every chapter shot
    const arcW = Math.sin(lt * Math.PI) * 0.42;
    this._camPos.lerpVectors(this._tmpPosA, this._tmpPosCurve, arcW);
    this._camTarget.lerpVectors(this._tmpTgtA, this._tmpTgtCurve, arcW);

    // Subtle pointer parallax (disabled on touch/mobile & reduced motion)
    if (!this.isMobile && !this.reducedMotion) {
      this._camPos.x += this.pointer.x * 0.42;
      this._camPos.y += this.pointer.y * 0.24;
    }

    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camTarget);

    const nextFov = THREE.MathUtils.lerp(a.fov, b.fov, h);
    if (Math.abs(this.camera.fov - nextFov) > 0.05 || snap) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
  }

  _checkLixiHit() {
    if (this.activeChapter !== 5 && Math.abs(this.targetProgress - 5 / 7) > 0.09) {
      return -1;
    }
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.flora.lixiHitTargets, false);
    if (hits.length > 0) {
      return hits[0].object.userData.lixiIndex ?? -1;
    }
    return -1;
  }

  _bindEvents() {
    this._onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w <= 0 || h <= 0) return;
      const nextMobile = w < 820 || window.matchMedia('(pointer: coarse)').matches;
      this.width = w;
      this.height = h;
      if (nextMobile !== this.isMobile) {
        this.isMobile = nextMobile;
        this._buildCurves();
      }
      const ratio = this.isMobile
        ? Math.min(window.devicePixelRatio || 1, this.isIOS ? 1.5 : 1.75)
        : Math.min(window.devicePixelRatio || 1, 2);
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(w, h, false);
      if (this.composer) {
        this.composer.setPixelRatio(ratio);
        this.composer.setSize(w, h);
      }
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', this._onResize);

    // Graceful WebGL context-loss fallback & recovery so low-RAM phones never show a blank white screen
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
      const fb = document.getElementById('webgl-fallback');
      if (fb) fb.hidden = false;
      this.canvas.style.display = 'none';
    }, false);

    this.canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      const fb = document.getElementById('webgl-fallback');
      if (fb) fb.hidden = true;
      this.canvas.style.display = 'block';
    }, false);

    window.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointer.set(nx, ny);
      this.pointerNDC.set(nx, ny);

      const hitIdx = this._checkLixiHit();
      if (hitIdx !== this.hoveredLixi) {
        this.hoveredLixi = hitIdx;
        this.flora.setHoveredLixi(hitIdx);
        this.canvas.style.cursor = hitIdx >= 0 ? 'pointer' : 'default';
      }
    }, { passive: true });

    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const hitIdx = this._checkLixiHit();
      if (hitIdx >= 0 && this.onLixiClick) {
        this.onLixiClick(hitIdx);
      }
    });
  }

  render(time, dt) {
    if (this.contextLost) return;
    const safeDt = Math.min(dt, 0.05);
    const damp = this.reducedMotion ? 1 : (1 - Math.exp(-safeDt * 6.0));
    this.smoothProgress += (this.targetProgress - this.smoothProgress) * damp;

    this.updateMood(this.smoothProgress);
    this.updateCamera(this.smoothProgress);

    const fwFlash = this.fireworks.update(safeDt, time, this.reducedMotion);
    this.sky.update(time, this.mood, fwFlash);
    this.pavilion.update(time, this.mood);
    this.flora.update(time, safeDt, this.mood, this.reducedMotion);

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
