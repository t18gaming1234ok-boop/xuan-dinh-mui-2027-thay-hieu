import * as THREE from 'three';

// =====================================================================
// HIGH-DENSITY CINEMA AUTO-FIREWORKS 3D ENGINE (Chapter 08)
// - 6,500 pooled additive sparks (zero per-frame GC allocations!)
// - 6 distinct festival styles: Imperial Chrysanthemum, Silver-Gold Willow,
//   Ruby-Gold Strobe Peony, Double-Break Brocade Crown, Golden Palm Fronds,
//   and Tilted Halo Ring
// - Rapid staggered 2–3 shell volleys + 4-shell grand salvos every 5th wave
// - 3 dynamic burst PointLights + vivid mirrored royal indigo lake reflections
// =====================================================================

function makeSparkTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0.0, 'rgba(255,255,255,1)');
  g.addColorStop(0.24, 'rgba(255,250,226,0.94)');
  g.addColorStop(0.58, 'rgba(255,212,126,0.38)');
  g.addColorStop(1.0, 'rgba(255,200,100,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const PALETTES = [
  { style: 'chrys', primary: '#FFD966', secondary: '#FFF8DE', flash: '#FFD25A' },
  { style: 'willow', primary: '#FFF0C2', secondary: '#C8E0FF', flash: '#DCEBFF' },
  { style: 'peony', primary: '#FF4F46', secondary: '#FFE06E', flash: '#FF6B5A' },
  { style: 'brocade', primary: '#FFB648', secondary: '#6EF2D6', flash: '#FFBC68' },
  { style: 'palm', primary: '#FFE08A', secondary: '#FF8A5C', flash: '#FFD078' },
  { style: 'ring', primary: '#FF8FB8', secondary: '#FFF6D8', flash: '#FF9AC0' },
  { style: 'brocade', primary: '#FFD460', secondary: '#FF7EA8', flash: '#FFAA78' }
];

export class FireworksSystem {
  constructor(scene, { isMobile = false } = {}) {
    this.scene = scene;
    this.isMobile = isMobile;
    this.active = false;
    this.spawnTimer = 0.2;
    this.burstCount = 0;
    this.waveCount = 0;
    this.hasAliveSparks = false;

    this.MAX_SPARKS = isMobile ? 2400 : 6500;
    this.burstScale = isMobile ? 0.55 : 1.0;
    this._tmpColor = new THREE.Color();
    this.sparks = [];
    this.rockets = [];
    this.secondaryBursts = [];

    this.positions = new Float32Array(this.MAX_SPARKS * 3);
    this.colors = new Float32Array(this.MAX_SPARKS * 3);
    this.reflPositions = new Float32Array(this.MAX_SPARKS * 3);
    this.reflColors = new Float32Array(this.MAX_SPARKS * 3);

    for (let i = 0; i < this.MAX_SPARKS; i++) {
      this.sparks.push({
        alive: false,
        x: 0, y: -999, z: 0,
        vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 1,
        drag: 0.96, gravity: 3.2,
        r: 1, g: 1, b: 1,
        twinkle: 0, strobe: false
      });
      this.positions[i * 3 + 1] = -999;
      this.reflPositions[i * 3 + 1] = -999;
    }

    const sparkTex = makeSparkTexture();

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    this.mat = new THREE.PointsMaterial({
      size: isMobile ? 0.86 : 0.68,
      map: sparkTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.visible = false;
    scene.add(this.points);

    // Rich shimmering reflection streaks on royal indigo lake
    this.reflGeo = new THREE.BufferGeometry();
    this.reflGeo.setAttribute('position', new THREE.BufferAttribute(this.reflPositions, 3));
    this.reflGeo.setAttribute('color', new THREE.BufferAttribute(this.reflColors, 3));
    this.reflMat = new THREE.PointsMaterial({
      size: isMobile ? 1.15 : 0.96,
      map: sparkTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });
    this.reflPoints = new THREE.Points(this.reflGeo, this.reflMat);
    this.reflPoints.frustumCulled = false;
    this.reflPoints.visible = false;
    scene.add(this.reflPoints);

    // Three dynamic burst PointLights bathing watercolor eaves & mist
    this.lights = [
      new THREE.PointLight('#FFD27A', 0, 105, 1.15),
      new THREE.PointLight('#FF7A59', 0, 105, 1.15),
      new THREE.PointLight('#BFE0FF', 0, 105, 1.15)
    ];
    this.lights.forEach((l, i) => {
      l.position.set(-12 + i * 12, 16, -24);
      scene.add(l);
    });

    this.flashInfo = { x: 0, z: -22, color: new THREE.Color('#FFD27A'), intensity: 0 };
    this._sparkCursor = 0;
  }

  _allocSpark() {
    for (let k = 0; k < this.MAX_SPARKS; k++) {
      const idx = (this._sparkCursor + k) % this.MAX_SPARKS;
      if (!this.sparks[idx].alive) {
        this._sparkCursor = (idx + 1) % this.MAX_SPARKS;
        return this.sparks[idx];
      }
    }
    const idx = this._sparkCursor;
    this._sparkCursor = (idx + 1) % this.MAX_SPARKS;
    return this.sparks[idx];
  }

  _spawnSpark(x, y, z, vx, vy, vz, colorHex, maxLife, drag = 0.962, gravity = 3.0, strobe = false) {
    const s = this._allocSpark();
    const c = this._tmpColor.set(colorHex);
    s.alive = true;
    this.hasAliveSparks = true;
    s.x = x; s.y = y; s.z = z;
    s.vx = vx; s.vy = vy; s.vz = vz;
    s.life = 0;
    s.maxLife = maxLife;
    s.drag = drag;
    s.gravity = gravity;
    s.r = c.r; s.g = c.g; s.b = c.b;
    s.twinkle = Math.random() * Math.PI * 2;
    s.strobe = strobe;
  }

  launchRocket(customX, customY) {
    const x = customX !== undefined ? customX : (Math.random() - 0.5) * 44;
    const z = -16 - Math.random() * 20;
    const targetY = customY !== undefined ? customY : (10.5 + Math.random() * 12.0);
    const palette = PALETTES[this.burstCount % PALETTES.length];
    this.burstCount++;
    this.rockets.push({
      x, y: 1.0, z,
      vx: (Math.random() - 0.5) * 1.8,
      vy: 15.5 + Math.random() * 5.8,
      targetY,
      palette,
      trailTimer: 0
    });
  }

  _triggerBurstFlash(x, y, z, flashHex, strength = 32) {
    const light = this.lights[this.burstCount % this.lights.length];
    light.position.set(x, y, z);
    light.color.set(flashHex);
    light.intensity = strength;

    this.flashInfo.x = x;
    this.flashInfo.z = z;
    this.flashInfo.color.set(flashHex);
    this.flashInfo.intensity = 1.35;
  }

  explode(rocket) {
    const { x, y, z, palette } = rocket;
    const style = palette.style;

    const sc = this.burstScale;
    if (style === 'chrys') {
      const count = Math.round(240 * sc);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 7.4 + Math.random() * 5.2;
        this._spawnSpark(
          x, y, z,
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed + 1.1,
          Math.sin(phi) * Math.sin(theta) * speed,
          i % 4 === 0 ? palette.secondary : palette.primary,
          1.9 + Math.random() * 0.95, 0.956, 2.7, i % 5 === 0
        );
      }
    } else if (style === 'willow') {
      const count = Math.round(225 * sc);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 4.6 + Math.random() * 4.4;
        this._spawnSpark(
          x, y, z,
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed * 0.85 + 2.0,
          Math.sin(phi) * Math.sin(theta) * speed,
          i % 3 === 0 ? palette.secondary : palette.primary,
          2.6 + Math.random() * 1.4, 0.938, 4.3, true
        );
      }
    } else if (style === 'peony') {
      const count = Math.round(215 * sc);
      const innerCutoff = Math.round(75 * sc);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const outer = i > innerCutoff;
        const speed = outer ? (8.6 + Math.random() * 2.8) : (3.6 + Math.random() * 2.0);
        this._spawnSpark(
          x, y, z,
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed + 1.0,
          Math.sin(phi) * Math.sin(theta) * speed,
          outer ? palette.primary : palette.secondary,
          1.7 + Math.random() * 0.75, 0.958, 2.9, !outer
        );
      }
    } else if (style === 'brocade') {
      // Outer amber-gold crown + delayed secondary inner burst!
      const outerCount = Math.round(165 * sc);
      for (let i = 0; i < outerCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 8.4 + Math.random() * 3.4;
        this._spawnSpark(
          x, y, z,
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed + 1.2,
          Math.sin(phi) * Math.sin(theta) * speed,
          palette.primary, 2.1 + Math.random() * 0.8, 0.952, 3.2, true
        );
      }
      this.secondaryBursts.push({
        delay: 0.24,
        x, y, z,
        color: palette.secondary,
        flash: palette.flash
      });
    } else if (style === 'palm') {
      // 9 arching thick golden palm fronds
      const fronds = this.isMobile ? 7 : 9;
      const perFrond = this.isMobile ? 14 : 20;
      for (let f = 0; f < fronds; f++) {
        const theta = (f / fronds) * Math.PI * 2 + Math.random() * 0.15;
        const elev = 0.25 + Math.random() * 0.65;
        const baseVx = Math.cos(theta) * Math.cos(elev) * 10.5;
        const baseVy = Math.sin(elev) * 9.5 + 3.2;
        const baseVz = Math.sin(theta) * Math.cos(elev) * 7.5;
        for (let k = 0; k < perFrond; k++) {
          const frac = 0.45 + (k / perFrond) * 0.68;
          this._spawnSpark(
            x, y, z,
            baseVx * frac + (Math.random() - 0.5) * 0.9,
            baseVy * frac + (Math.random() - 0.5) * 0.9,
            baseVz * frac + (Math.random() - 0.5) * 0.9,
            k > perFrond * 0.7 ? palette.secondary : palette.primary,
            1.85 + Math.random() * 0.65, 0.946, 4.1, k % 3 === 0
          );
        }
      }
    } else {
      // Tilted festive halo ring + inner sparkle core
      const tilt = (Math.random() - 0.5) * 0.65;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const ringCount = Math.round(120 * sc);
      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2;
        const sp = 9.2 + (Math.random() - 0.5) * 1.1;
        const rx = Math.cos(a) * sp;
        const ry = Math.sin(a) * sp;
        this._spawnSpark(
          x, y, z,
          rx,
          ry * cosT + 0.9,
          ry * sinT,
          i % 2 === 0 ? palette.primary : palette.secondary,
          1.8 + Math.random() * 0.55, 0.958, 2.4, i % 4 === 0
        );
      }
      const coreCount = Math.round(45 * sc);
      for (let i = 0; i < coreCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const sp = 2.6 + Math.random() * 1.6;
        this._spawnSpark(
          x, y, z,
          Math.sin(phi) * Math.cos(theta) * sp,
          Math.cos(phi) * sp + 0.8,
          Math.sin(phi) * Math.sin(theta) * sp,
          '#FFFDF0', 1.2 + Math.random() * 0.5, 0.94, 2.0, true
        );
      }
    }

    this._triggerBurstFlash(x, y, z, palette.flash, 32.0);
  }

  setActive(isActive) {
    if (isActive && !this.active) {
      // Immediate grand 3-shell opening fan volley!
      this.launchRocket(-12.5, 14.5);
      this.launchRocket(0.0, 18.0);
      this.launchRocket(12.5, 14.5);
      this.spawnTimer = 0.48;
      this.waveCount = 1;
    }
    this.active = isActive;
  }

  update(dt, time, reducedMotion) {
    // Zero idle overhead when outside Chapter 08 and no sparks are alive
    if (!this.active && this.rockets.length === 0 && this.secondaryBursts.length === 0 && !this.hasAliveSparks && this.flashInfo.intensity <= 0) {
      return this.flashInfo;
    }

    if (this.active) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.waveCount++;
        const isGrandSalvo = !reducedMotion && (this.waveCount % 5 === 0);
        const volley = reducedMotion ? 1 : (isGrandSalvo ? 4 : (Math.random() > 0.35 ? 3 : 2));
        for (let v = 0; v < volley; v++) {
          const spreadX = isGrandSalvo
            ? -18 + (v / (volley - 1)) * 36 + (Math.random() - 0.5) * 3
            : (Math.random() - 0.5) * 40;
          this.launchRocket(spreadX);
        }
        this.spawnTimer = reducedMotion ? 1.8 : (0.42 + Math.random() * 0.30);
      }
    }

    // Delayed double-break inner bursts
    const secCount = Math.round(110 * this.burstScale);
    for (let i = this.secondaryBursts.length - 1; i >= 0; i--) {
      const sb = this.secondaryBursts[i];
      sb.delay -= dt;
      if (sb.delay <= 0) {
        for (let k = 0; k < secCount; k++) {
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const speed = 4.2 + Math.random() * 2.8;
          this._spawnSpark(
            sb.x, sb.y, sb.z,
            Math.sin(phi) * Math.cos(theta) * speed,
            Math.cos(phi) * speed + 0.8,
            Math.sin(phi) * Math.sin(theta) * speed,
            sb.color, 1.5 + Math.random() * 0.6, 0.955, 2.6, true
          );
        }
        this._triggerBurstFlash(sb.x, sb.y, sb.z, sb.flash, 22.0);
        this.secondaryBursts.splice(i, 1);
      }
    }

    // Update rising comet rockets with lush glowing trails
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy -= 2.1 * dt;
      r.trailTimer -= dt;
      if (r.trailTimer <= 0) {
        this._spawnSpark(r.x, r.y, r.z, (Math.random() - 0.5) * 0.7, -1.5, (Math.random() - 0.5) * 0.7, '#FFEAB0', 0.42, 0.90, 1.6, false);
        this._spawnSpark(r.x, r.y - 0.2, r.z, (Math.random() - 0.5) * 1.1, -0.8, (Math.random() - 0.5) * 1.1, '#FFCA72', 0.26, 0.88, 1.8, true);
        r.trailTimer = 0.018;
      }
      if (r.y >= r.targetY || r.vy <= 1.5) {
        this.explode(r);
        this.rockets.splice(i, 1);
      }
    }

    this.lights.forEach((l) => {
      l.intensity = Math.max(0, l.intensity - dt * 28);
    });
    this.flashInfo.intensity = Math.max(0, this.flashInfo.intensity - dt * 0.95);

    const pos = this.positions;
    const col = this.colors;
    const rPos = this.reflPositions;
    const rCol = this.reflColors;
    const dt60 = dt * 60;
    let aliveAny = false;

    for (let i = 0; i < this.MAX_SPARKS; i++) {
      const s = this.sparks[i];
      const i3 = i * 3;
      if (!s.alive) {
        pos[i3 + 1] = -999;
        rPos[i3 + 1] = -999;
        continue;
      }
      s.life += dt;
      if (s.life >= s.maxLife || s.y < 0.08) {
        s.alive = false;
        pos[i3 + 1] = -999;
        rPos[i3 + 1] = -999;
        continue;
      }
      aliveAny = true;

      const dFactor = Math.pow(s.drag, dt60);
      s.vx *= dFactor;
      s.vy = s.vy * dFactor - s.gravity * dt;
      s.vz *= dFactor;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;

      const t = s.life / s.maxLife;
      const glitter = s.strobe
        ? (0.55 + 0.45 * Math.sin(time * 36 + s.twinkle))
        : (0.82 + 0.18 * Math.sin(time * 22 + s.twinkle));
      const fade = Math.pow(1 - t, 1.28) * glitter;

      pos[i3] = s.x;
      pos[i3 + 1] = s.y;
      pos[i3 + 2] = s.z;
      col[i3] = s.r * fade;
      col[i3 + 1] = s.g * fade;
      col[i3 + 2] = s.b * fade;

      rPos[i3] = s.x + Math.sin(time * 4.5 + s.y * 0.85) * 0.28;
      rPos[i3 + 1] = 0.06;
      rPos[i3 + 2] = s.z * 0.50 + s.y * 0.44;
      rCol[i3] = s.r * fade * 0.78;
      rCol[i3 + 1] = s.g * fade * 0.78;
      rCol[i3 + 2] = s.b * fade * 0.78;
    }

    this.hasAliveSparks = aliveAny;
    this.points.visible = aliveAny;
    this.reflPoints.visible = aliveAny;

    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
    this.reflGeo.attributes.position.needsUpdate = true;
    this.reflGeo.attributes.color.needsUpdate = true;

    return this.flashInfo;
  }
}
