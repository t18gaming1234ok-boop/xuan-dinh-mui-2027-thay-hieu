import * as THREE from 'three';

// =====================================================================
// SKY DOME SHADER + 3 CURVED SƠN THỦY PANORAMA ARCS
// + PAINTERLY WATERCOLOR-WASH EMERALD-JADE POND SHADER
// =====================================================================

export function createSkyAndTerrain(scene, textureLoader, { isMobile = false } = {}) {
  // ── 1. Atmospheric Sky Dome (Morning -> Sunset -> Starry Royal Indigo) ──
  const skyUniforms = {
    uZenith: { value: new THREE.Color('#CBE5F6') },
    uMid: { value: new THREE.Color('#FFE9DA') },
    uHorizon: { value: new THREE.Color('#FCDAA0') },
    uSunDir: { value: new THREE.Vector3(-0.34, 0.34, -0.88).normalize() },
    uSunColor: { value: new THREE.Color('#FFF4CF') },
    uSunIntensity: { value: 1.0 },
    uStarAlpha: { value: 0.0 },
    uTime: { value: 0.0 }
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunIntensity;
      uniform float uStarAlpha;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float up = clamp(d.y, 0.0, 1.0);

        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, up));
        col = mix(col, uZenith, smoothstep(0.22, 0.85, up));

        if (d.y < 0.0) {
          col = mix(uHorizon, uMid * 0.65, clamp(-d.y * 3.0, 0.0, 1.0));
        }

        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        float halo = pow(sunDot, 9.0) * 0.28 * uSunIntensity;
        float disk = smoothstep(0.9970, 0.9992, sunDot) * 1.0 * uSunIntensity;
        col += uSunColor * (halo + disk);

        if (d.y > 0.04 && uSunIntensity > 0.05) {
          vec2 uvC = d.xz / (d.y + 0.26) * 1.35 + vec2(uTime * 0.004, 0.0);
          float c1 = sin(uvC.x * 2.1 + cos(uvC.y * 1.7)) * 0.5 + 0.5;
          float c2 = sin(uvC.x * 4.3 - uvC.y * 3.1 + 1.2) * 0.5 + 0.5;
          float cloud = smoothstep(0.62, 0.93, c1 * 0.65 + c2 * 0.35);
          cloud *= smoothstep(0.04, 0.22, d.y) * smoothstep(0.85, 0.35, d.y);
          col = mix(col, mix(uHorizon, vec3(1.0, 0.97, 0.92), 0.78), cloud * 0.26 * uSunIntensity);
        }

        if (uStarAlpha > 0.01 && d.y > 0.02) {
          vec2 grid = d.xz / (d.y + 0.25);
          vec2 g1 = floor(grid * 68.0);
          vec2 f1 = fract(grid * 68.0) - 0.5;
          float rnd1 = hash21(g1);
          if (rnd1 > 0.942) {
            float twinkle = 0.65 + 0.35 * sin(uTime * (2.0 + rnd1 * 5.0) + rnd1 * 40.0);
            float star = smoothstep(0.16, 0.02, length(f1));
            vec3 starCol = mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 0.93, 0.74), fract(rnd1 * 17.3));
            col += starCol * star * twinkle * uStarAlpha * smoothstep(0.02, 0.18, d.y) * 1.15;
          }
          vec2 g2 = floor(grid * 130.0);
          vec2 f2 = fract(grid * 130.0) - 0.5;
          float rnd2 = hash21(g2 + 19.7);
          if (rnd2 > 0.958) {
            float star2 = smoothstep(0.13, 0.01, length(f2));
            col += vec3(0.95, 0.96, 1.0) * star2 * uStarAlpha * smoothstep(0.04, 0.25, d.y) * 0.7;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(180, isMobile ? 24 : 48, isMobile ? 16 : 32),
    skyMat
  );
  skyDome.name = 'SkyDome';
  scene.add(skyDome);

  // ── 2. Three Curved Sơn Thủy Panorama Arcs (Watercolor Karst Mountains) ──
  const sonThuyGroup = new THREE.Group();
  sonThuyGroup.name = 'SonThuyLayers';
  const panoMaterials = [];

  const panoTex = textureLoader.load('assets/son-thuy-xuan.webp', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if (isMobile) {
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.anisotropy = 1;
    }
    panoMaterials.forEach((m) => {
      m.uniforms.uMap.value = tex;
      m.needsUpdate = true;
    });
  });
  panoTex.colorSpace = THREE.SRGBColorSpace;
  if (isMobile) {
    panoTex.generateMipmaps = false;
    panoTex.minFilter = THREE.LinearFilter;
    panoTex.anisotropy = 1;
  }

  const layerConfigs = isMobile
    ? [
        { radius: 74, height: 28, y: 11.2, arc: Math.PI * 1.18, rotY: Math.PI - (Math.PI * 1.18) / 2, opacity: 0.90, fogMix: 0.08 },
        { radius: 96, height: 36, y: 14.5, arc: Math.PI * 1.42, rotY: Math.PI - (Math.PI * 1.42) / 2 + 0.22, opacity: 0.72, fogMix: 0.22 }
      ]
    : [
        { radius: 74, height: 28, y: 11.2, arc: Math.PI * 1.18, rotY: Math.PI - (Math.PI * 1.18) / 2, opacity: 0.90, fogMix: 0.08 },
        { radius: 96, height: 36, y: 14.5, arc: Math.PI * 1.42, rotY: Math.PI - (Math.PI * 1.42) / 2 + 0.22, opacity: 0.74, fogMix: 0.20 },
        { radius: 120, height: 42, y: 17.5, arc: Math.PI * 1.68, rotY: Math.PI - (Math.PI * 1.68) / 2 - 0.16, opacity: 0.56, fogMix: 0.30 }
      ];

  layerConfigs.forEach((cfg, idx) => {
    const geo = new THREE.CylinderGeometry(cfg.radius, cfg.radius, cfg.height, isMobile ? 24 : 48, 1, true, cfg.rotY, cfg.arc);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      uniforms: {
        uMap: { value: panoTex },
        uTint: { value: new THREE.Color('#FFF7EA') },
        uFogColor: { value: new THREE.Color('#FCE4C4') },
        uOpacity: { value: cfg.opacity },
        uFogMix: { value: cfg.fogMix }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uTint;
        uniform vec3 uFogColor;
        uniform float uOpacity;
        uniform float uFogMix;
        varying vec2 vUv;
        void main() {
          vec2 uv = vec2(1.0 - vUv.x, vUv.y);
          vec4 tex = texture2D(uMap, uv);
          vec3 col = mix(tex.rgb * uTint, uFogColor, uFogMix);
          float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float edgeTop = smoothstep(1.0, 0.60, vUv.y);
          float edgeBot = smoothstep(0.0, 0.15, vUv.y);
          float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
          float skyKnockout = 1.0 - smoothstep(0.86, 0.99, luma) * smoothstep(0.42, 0.95, vUv.y);
          float alpha = uOpacity * edgeX * edgeTop * edgeBot * skyKnockout;
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = cfg.y - 3.6;
    mesh.renderOrder = -2 + idx;
    sonThuyGroup.add(mesh);
    panoMaterials.push(mat);
  });
  scene.add(sonThuyGroup);

  // ── 3. Crystal-Clear Sunlit Emerald-Jade Lake Water Shader ──
  const waterUniforms = {
    uTime: { value: 0.0 },
    uDeepColor: { value: new THREE.Color('#14586A') },
    uShallowColor: { value: new THREE.Color('#2E8A94') },
    uSkyReflect: { value: new THREE.Color('#BCE0EC') },
    uFogColor: { value: new THREE.Color('#FCE4C4') },
    uSunColor: { value: new THREE.Color('#FFF2C2') },
    uSunDir: { value: new THREE.Vector3(-0.35, 0.34, -0.88).normalize() },
    uSunSpec: { value: 1.0 },
    uLanternGlow: { value: 0.14 },
    uNightFactor: { value: 0.0 },
    uFwFlashPos: { value: new THREE.Vector2(0, -22) },
    uFwFlashCol: { value: new THREE.Color('#FFD27A') },
    uFwFlashAmt: { value: 0.0 }
  };

  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyReflect;
      uniform vec3 uFogColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uSunSpec;
      uniform float uLanternGlow;
      uniform float uNightFactor;
      uniform vec2 uFwFlashPos;
      uniform vec3 uFwFlashCol;
      uniform float uFwFlashAmt;
      varying vec3 vWorldPos;

      vec3 waveNormal(vec2 p, float t) {
        float dx = cos(p.x * 0.62 + t * 1.15) * 0.55 * cos(p.y * 0.48 - t * 0.85)
                 + cos(p.x * 1.45 - p.y * 1.15 + t * 1.65) * 0.42
                 - sin(p.x * 2.85 + p.y * 2.35 - t * 2.15) * 0.28;
        float dz = -sin(p.x * 0.62 + t * 1.15) * sin(p.y * 0.48 - t * 0.85) * 0.48
                 - cos(p.x * 1.45 - p.y * 1.15 + t * 1.65) * 0.36
                 - sin(p.x * 2.85 + p.y * 2.35 - t * 2.15) * 0.24;
        return normalize(vec3(-dx * 0.085, 1.0, -dz * 0.085));
      }

      void main() {
        vec3 n = waveNormal(vWorldPos.xz, uTime);
        vec3 vDir = normalize(cameraPosition - vWorldPos);
        float ndv = max(dot(n, vDir), 0.0);
        // Restrained physical Fresnel so emerald-jade water reads crisp & deep (never milky beige!)
        float fresnel = 0.08 + 0.46 * pow(1.0 - ndv, 3.8);
        float distPav = length(vWorldPos.xz);

        // Rich emerald-jade depth gradient + subtle underwater caustic shimmer near shallow shore
        float caust = 0.5 + 0.5 * sin(vWorldPos.x * 1.8 + n.x * 9.0 + uTime * 0.9) * cos(vWorldPos.z * 1.6 + n.z * 9.0 - uTime * 0.7);
        vec3 shallow = uShallowColor + vec3(0.05, 0.11, 0.10) * caust * (1.0 - uNightFactor * 0.75);
        vec3 baseWater = mix(shallow, uDeepColor, smoothstep(5.5, 36.0, distPav));

        // Gentle ripple glint modulation
        vec3 col = mix(baseWater, uSkyReflect, clamp(fresnel, 0.0, 0.56));

        // Delicate ink-wash shoreline contour line hugging hexagonal plinth
        float foamEdge = smoothstep(7.35, 5.95, distPav) * smoothstep(5.2, 5.95, distPav);
        float foamRipple = 0.55 + 0.45 * sin(distPav * 5.0 - uTime * 2.2 + n.x * 8.0);
        col = mix(col, mix(vec3(0.84, 0.94, 0.92), vec3(0.24, 0.34, 0.58), uNightFactor), foamEdge * foamRipple * 0.34);

        // Subtle painterly horizontal watercolor brushstroke streaks across pond
        float brush = sin(vWorldPos.z * 2.1 + sin(vWorldPos.x * 0.65) * 1.8 + uTime * 0.35) * 0.5 + 0.5;
        col *= mix(0.955, 1.04, smoothstep(0.3, 0.8, brush) * (1.0 - uNightFactor * 0.5));

        // Crisp sparkling sunlit glints
        vec3 sunHalf = normalize(normalize(uSunDir) + vDir);
        float specSharp = pow(max(dot(n, sunHalf), 0.0), 150.0) * 1.45;
        float specMid = pow(max(dot(n, sunHalf), 0.0), 28.0) * 0.16;
        col += uSunColor * (specSharp + specMid) * uSunSpec;

        // Warm amber lantern reflection ripples right under Thủy Đình
        float pavRefl = exp(-distPav * distPav * 0.015);
        float rippleStreak = 0.65 + 0.35 * sin(vWorldPos.z * 3.1 - uTime * 2.3 + n.x * 14.0);
        col += vec3(1.0, 0.58, 0.22) * pavRefl * uLanternGlow * 0.32 * rippleStreak;

        // Restrained firework flash reflection (keeps royal indigo water deep between volleys!)
        if (uFwFlashAmt > 0.005) {
          float fwDist = length((vWorldPos.xz - vec2(uFwFlashPos.x, uFwFlashPos.y * 0.28)) * vec2(0.085, 0.045));
          float fwRefl = exp(-fwDist * fwDist) * rippleStreak;
          col += uFwFlashCol * fwRefl * uFwFlashAmt * 0.42;
        }

        // Far horizon blend only far past the lake islets
        float horizonFade = smoothstep(46.0, 122.0, distPav);
        col = mix(col, mix(uSkyReflect, uFogColor, 0.45), horizonFade * 0.72);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const water = new THREE.Mesh(new THREE.PlaneGeometry(240, 240, 1, 1), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0;
  water.name = 'LotusPond';
  scene.add(water);

  // Lotuses are now hand-painted watercolor cutouts (wc-sen-0..3.png) managed inside floraAndProps.js!

  return {
    skyUniforms,
    waterUniforms,
    panoMaterials,
    update(time, mood, fwFlash) {
      skyUniforms.uTime.value = time;
      waterUniforms.uTime.value = time;

      skyUniforms.uZenith.value.copy(mood.skyZenith);
      skyUniforms.uMid.value.copy(mood.skyMid);
      skyUniforms.uHorizon.value.copy(mood.skyHorizon);
      skyUniforms.uSunColor.value.copy(mood.sunColor);
      skyUniforms.uSunDir.value.copy(mood.sunDir);
      skyUniforms.uSunIntensity.value = mood.sunGlow;
      skyUniforms.uStarAlpha.value = mood.starAlpha;

      panoMaterials.forEach((m) => {
        m.uniforms.uTint.value.copy(mood.panoTint);
        m.uniforms.uFogColor.value.copy(mood.fogColor);
      });

      waterUniforms.uDeepColor.value.copy(mood.waterDeep);
      waterUniforms.uShallowColor.value.copy(mood.waterShallow);
      waterUniforms.uSkyReflect.value.copy(mood.waterSkyReflect);
      waterUniforms.uFogColor.value.copy(mood.fogColor);
      waterUniforms.uSunColor.value.copy(mood.sunColor);
      waterUniforms.uSunDir.value.copy(mood.sunDir);
      waterUniforms.uSunSpec.value = mood.sunGlow;
      waterUniforms.uLanternGlow.value = mood.lanternGlow;
      waterUniforms.uNightFactor.value = mood.starAlpha;

      if (fwFlash) {
        waterUniforms.uFwFlashPos.value.set(fwFlash.x, fwFlash.z);
        waterUniforms.uFwFlashCol.value.copy(fwFlash.color);
        waterUniforms.uFwFlashAmt.value = fwFlash.intensity;
      } else {
        waterUniforms.uFwFlashAmt.value = 0;
      }
    }
  };
}
