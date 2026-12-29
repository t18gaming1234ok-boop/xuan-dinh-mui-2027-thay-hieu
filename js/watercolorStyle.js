import * as THREE from 'three';

// =====================================================================
// REAL-TIME WATERCOLOR-AND-INK SHADER PASS
// Harmonizes Blender PBR 3D models seamlessly with the hand-painted
// botanical watercolor-and-ink style of canh-mai-vang.png,
// canh-dao-hong.png & son-thuy-xuan.webp!
// =====================================================================

const sharedUniforms = {
  uInkStrength: { value: 0.62 },
  uPaperStrength: { value: 0.14 },
  uLiftAmount: { value: 0.20 },
  uInkColor: { value: new THREE.Color('#42271D') }
};

let paperTexture = null;
function getPaperGranulationTexture() {
  if (paperTexture) return paperTexture;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  // Soft fibrous cold-pressed watercolor paper grain
  for (let i = 0; i < size * size; i++) {
    const x = i % size;
    const y = Math.floor(i / size);
    const wave =
      Math.sin(x * 0.14 + Math.cos(y * 0.11) * 1.6) * 0.5 +
      Math.cos(y * 0.18 - x * 0.09) * 0.5;
    const grain = (rand() - 0.5) * 0.65 + wave * 0.35;
    const v = Math.max(0, Math.min(255, Math.round(128 + grain * 42)));
    d[i * 4] = v;
    d[i * 4 + 1] = v;
    d[i * 4 + 2] = v;
    d[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  paperTexture = new THREE.CanvasTexture(c);
  paperTexture.wrapS = THREE.RepeatWrapping;
  paperTexture.wrapT = THREE.RepeatWrapping;
  return paperTexture;
}

const patchedMaterials = new WeakSet();

export function applyWatercolorMaterial(mat, opts = {}) {
  if (!mat || patchedMaterials.has(mat)) return;
  const name = mat.name || '';

  // Skip luminous emissives, lanterns, embers, star lanterns, and portrait photo
  if (
    opts.skip ||
    name.includes('Lantern') ||
    name.includes('Ember') ||
    (mat.emissiveIntensity && mat.emissiveIntensity > 0.65)
  ) {
    return;
  }

  patchedMaterials.add(mat);

  // Soften harsh PBR gloss into velvety hand-painted watercolor pigment (preserve antique gold sheen slightly)
  const isGold = name.includes('Gold') || (mat.metalness && mat.metalness > 0.65);
  if (isGold) {
    mat.roughness = Math.max(mat.roughness ?? 0.3, 0.34);
    mat.envMapIntensity = 0.85;
  } else {
    mat.roughness = Math.max(mat.roughness ?? 0.65, 0.72);
    mat.metalness = Math.min(mat.metalness ?? 0.0, 0.06);
    mat.envMapIntensity = 0.30;
  }

  // Softly harmonize bright/saturated colors toward warm sunlit botanical watercolor palette
  if (mat.color && !opts.preserveColor) {
    const hsl = {};
    mat.color.getHSL(hsl);
    if (!isGold) {
      hsl.s = Math.min(hsl.s, 0.66) * 0.90;
      hsl.l = Math.min(0.86, hsl.l + (0.62 - hsl.l) * 0.16);
      mat.color.setHSL(hsl.h, hsl.s, hsl.l);
    }
  }

  const pTex = getPaperGranulationTexture();
  mat.customProgramCacheKey = () => `wc-ink-${isGold ? 'gold' : 'matte'}-${opts.inkScale ?? 1}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWcInkStrength = sharedUniforms.uInkStrength;
    shader.uniforms.uWcPaperStrength = sharedUniforms.uPaperStrength;
    shader.uniforms.uWcLift = sharedUniforms.uLiftAmount;
    shader.uniforms.uWcInkColor = sharedUniforms.uInkColor;
    shader.uniforms.uWcPaperMap = { value: pTex };
    shader.uniforms.uWcInkMul = { value: opts.inkScale ?? (isGold ? 0.55 : 1.0) };

    shader.fragmentShader =
      `uniform float uWcInkStrength;\n` +
      `uniform float uWcPaperStrength;\n` +
      `uniform float uWcLift;\n` +
      `uniform vec3 uWcInkColor;\n` +
      `uniform sampler2D uWcPaperMap;\n` +
      `uniform float uWcInkMul;\n` +
      shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      /* glsl */ `
      {
        // 1. Subtle screen-space cold-pressed watercolor paper granulation
        vec2 wcUv = gl_FragCoord.xy / 220.0;
        float wcTooth = texture2D(uWcPaperMap, wcUv).r - 0.5;
        gl_FragColor.rgb *= (1.0 + wcTooth * uWcPaperStrength);

        // 2. Soft luminous watercolor shadow lift (warm cream undertone, never muddy black)
        vec3 wcWashLift = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.85 + vec3(0.11, 0.085, 0.068), uWcLift);
        float wcLuma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        gl_FragColor.rgb = mix(wcWashLift, gl_FragColor.rgb, smoothstep(0.08, 0.45, wcLuma));

        // 3. Delicate hand-drawn sepia ink contour at grazing Fresnel angles
        float wcNdv = abs(dot(normalize(vNormal), normalize(vViewPosition)));
        float wcEdge = 1.0 - smoothstep(0.17, 0.35, wcNdv);
        // Subtle pigment granulation breaking up the ink line organically
        wcEdge *= (0.78 + 0.44 * abs(wcTooth * 2.4));
        float wcInkAmt = clamp(wcEdge * uWcInkStrength * uWcInkMul, 0.0, 0.72);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uWcInkColor, wcInkAmt);
      }
      #include <dithering_fragment>
      `
    );
  };
  mat.needsUpdate = true;
}

export function applyWatercolorStyle(root, opts = {}) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    if (opts.skipNames && opts.skipNames.some((n) => obj.name.includes(n))) return;
    if (Array.isArray(obj.material)) {
      obj.material.forEach((m) => applyWatercolorMaterial(m, opts));
    } else {
      applyWatercolorMaterial(obj.material, opts);
    }
  });
}

// Smoothly adapts ink contour & paper wash from Morning -> Sunset -> Luminous Night
export function updateWatercolorMood(starAlpha) {
  const day = 1.0 - Math.max(0, Math.min(1, starAlpha));
  sharedUniforms.uInkStrength.value = 0.24 + day * 0.42;
  sharedUniforms.uPaperStrength.value = 0.05 + day * 0.11;
  sharedUniforms.uLiftAmount.value = 0.04 + day * 0.18;
  sharedUniforms.uInkColor.value.setRGB(
    0.16 + day * 0.10,
    0.10 + day * 0.05,
    0.14 + day * -0.02
  );
}
