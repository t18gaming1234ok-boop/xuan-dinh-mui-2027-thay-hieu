import * as THREE from 'three';

// =====================================================================
// WATERCOLOR-AND-INK THỦY ĐÌNH DIORAMA CENTERPIECE
// Uses the user's hand-painted wc-thuy-dinh.png, wc-cau-go.png,
// wc-mam-tet.png + glowing Hoi An lantern sprites + Thầy Lê Trung Hiếu
// portrait framed right inside the open transparent pavilion archway!
// =====================================================================

function makeLanternHaloTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(255, 226, 150, 0.95)');
  g.addColorStop(0.32, 'rgba(255, 146, 58, 0.65)');
  g.addColorStop(0.68, 'rgba(255, 92, 32, 0.22)');
  g.addColorStop(1.0, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function makeCalligraphyScrollTexture(isMobile = false) {
  const c = document.createElement('canvas');
  c.width = isMobile ? 512 : 1024;
  c.height = isMobile ? 768 : 1536;
  const ctx = c.getContext('2d');
  if (isMobile) ctx.scale(0.5, 0.5);

  const bg = ctx.createLinearGradient(0, 0, 1024, 1536);
  bg.addColorStop(0, '#B5261F');
  bg.addColorStop(0.5, '#8F1916');
  bg.addColorStop(1, '#661010');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1536);

  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = `rgba(253, 224, 128, ${0.08 + Math.random() * 0.25})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 1536, 1 + Math.random() * 4.5, 1 + Math.random() * 3.5);
  }

  ctx.strokeStyle = '#E5C158'; ctx.lineWidth = 10; ctx.strokeRect(48, 48, 928, 1440);
  ctx.strokeStyle = 'rgba(253,230,138,0.68)'; ctx.lineWidth = 3; ctx.strokeRect(72, 72, 880, 1392);

  const gText = ctx.createLinearGradient(0, 200, 0, 1300);
  gText.addColorStop(0, '#FFF6C8');
  gText.addColorStop(0.5, '#F2C94C');
  gText.addColorStop(1, '#D49E2A');

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(253,230,138,0.90)';
  ctx.font = '600 42px "Be Vietnam Pro", sans-serif';
  ctx.fillText('XUÂN ĐINH MÙI · 2027', 512, 190);

  ctx.strokeStyle = '#F2C94C'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(312, 226); ctx.lineTo(712, 226); ctx.stroke();

  ctx.fillStyle = gText;
  ctx.shadowColor = 'rgba(35, 6, 6, 0.55)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
  ctx.font = '700 240px "Dancing Script", Georgia, serif';
  ctx.fillText('Phúc', 512, 520);
  ctx.fillText('Lộc', 512, 830);
  ctx.fillText('Thọ', 512, 1140);

  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  [615, 925].forEach((yy) => {
    ctx.fillStyle = '#E5C158';
    ctx.beginPath(); ctx.arc(512, yy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(253,230,138,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(380, yy); ctx.lineTo(486, yy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(538, yy); ctx.lineTo(644, yy); ctx.stroke();
  });

  ctx.fillStyle = 'rgba(255,244,204,0.92)';
  ctx.font = 'italic 600 44px "Playfair Display", Georgia, serif';
  ctx.fillText('Tâm An Trí Sáng · Vạn Sự Hanh Thông', 512, 1320);

  ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 4; ctx.strokeRect(470, 1365, 84, 58);
  ctx.font = '700 26px "Playfair Display", serif'; ctx.fillStyle = '#FDE68A';
  ctx.fillText('2027', 512, 1403);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (isMobile) {
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.anisotropy = 1;
  } else {
    tex.anisotropy = 4;
  }
  return tex;
}

export function createPavilion(scene, textureLoader, { isMobile = false } = {}) {
  const root = new THREE.Group();
  root.name = 'ThuyDinhDiorama';

  const applyTexOpts = (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    if (isMobile) {
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.anisotropy = 1;
    } else {
      tex.anisotropy = 4;
    }
  };

  const tintMats = [];
  const loadWcMat = (url, alphaTest = 0.18) => {
    const mat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: false,
      alphaTest,
      side: THREE.DoubleSide
    });
    textureLoader.load(url, (tex) => {
      applyTexOpts(tex);
      mat.map = tex;
      mat.needsUpdate = true;
    });
    tintMats.push(mat);
    return mat;
  };

  // ── 1. Main Hand-Painted Watercolor Thủy Đình (open archway shows Thầy's portrait!) ──
  const pavW = 16.4;
  const pavH = pavW * (801 / 1008); // exact aspect ratio (~13.03m)
  const pavMat = loadWcMat('assets/watercolor/wc-thuy-dinh.webp', 0.22);
  const pavMesh = new THREE.Mesh(new THREE.PlaneGeometry(pavW, pavH), pavMat);
  pavMesh.position.set(0, pavH * 0.5 - 0.12, 0);
  pavMesh.renderOrder = 2;
  root.add(pavMesh);

  // ── 2. Warm Radial Glow Halos over the 6 painted Hoi An lanterns ──
  const haloTex = makeLanternHaloTexture();
  const lanternCoords = [
    [-6.05, 4.92, 0.22, 1.85],
    [-4.55, 4.52, 0.22, 1.45],
    [-3.12, 5.28, 0.25, 2.05],
    [ 3.12, 5.28, 0.25, 2.05],
    [ 4.55, 4.52, 0.22, 1.45],
    [ 6.05, 4.92, 0.22, 1.85]
  ];
  const lanternSprites = lanternCoords.map(([x, y, z, sz], i) => {
    const spMat = new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sp = new THREE.Sprite(spMat);
    sp.position.set(x, y, z);
    sp.scale.set(sz, sz * 1.1, 1);
    sp.renderOrder = 5;
    root.add(sp);
    return { sp, mat: spMat, baseScale: sz, phase: i * 1.1 };
  });

  // ── 3. Foreground Arched Red Wooden Bridge (wc-cau-go.webp) ──
  const brW = 7.4;
  const brH = brW * (623 / 865); // ~5.33m
  const brMat = loadWcMat('assets/watercolor/wc-cau-go.webp', 0.22);
  const brMesh = new THREE.Mesh(new THREE.PlaneGeometry(brW, brH), brMat);
  brMesh.position.set(0, brH * 0.5 - 0.85, 6.2);
  brMesh.renderOrder = 3;
  root.add(brMesh);

  // ── 4. Frameless Watercolor Portrait of Thầy Lê Trung Hiếu (inside open archway!) ──
  const thayW = 2.35;
  const thayH = thayW * (720 / 531);
  const thayMat = new THREE.MeshBasicMaterial({
    color: '#D6CFC4',
    transparent: true,
    alphaTest: 0.04,
    side: THREE.DoubleSide
  });
  textureLoader.load('assets/watercolor/wc-thay-hieu.webp?v=12', (tex) => {
    applyTexOpts(tex);
    thayMat.map = tex;
    thayMat.needsUpdate = true;
  });

  const thayPlane = new THREE.Mesh(new THREE.PlaneGeometry(thayW, thayH), thayMat);
  thayPlane.position.set(0, 3.15, -0.45);
  thayPlane.renderOrder = 1;
  root.add(thayPlane);

  // Materials for wooden calligraphy scroll rollers
  const ironwoodMat = new THREE.MeshStandardMaterial({ color: '#4A1812', roughness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', roughness: 0.35, metalness: 0.78 });

  // ── 5. Left Wing Vermilion-Gold Calligraphy Scroll ("Phúc – Lộc – Thọ") ──
  const scrollGroup = new THREE.Group();
  scrollGroup.position.set(-3.75, 3.45, 0.42);
  scrollGroup.rotation.y = 0.12;

  const scrollMat = new THREE.MeshBasicMaterial({
    map: makeCalligraphyScrollTexture(isMobile),
    side: THREE.DoubleSide
  });
  tintMats.push(scrollMat);
  const scrollBody = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 2.42), scrollMat);
  scrollBody.renderOrder = 3;
  scrollGroup.add(scrollBody);

  [-1.23, 1.23].forEach((ry) => {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.84, 12), ironwoodMat);
    roller.rotation.z = Math.PI / 2;
    roller.position.set(0, ry, 0.02);
    scrollGroup.add(roller);
    [-0.96, 0.96].forEach((ex) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.10, 12), brassMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(ex, ry, 0.02);
      scrollGroup.add(cap);
    });
  });
  root.add(scrollGroup);

  // ── 6. Right Wing Watercolor Tet Feast (Bánh Chưng, Mứt Kẹo Tết, Mâm Ngũ Quả & Trà Sen!) ──
  const feastW = 3.65;
  const feastH = feastW * (501 / 768);
  const feastMat = loadWcMat('assets/watercolor/wc-mam-tet.webp?v=12', 0.22);
  const feastMesh = new THREE.Mesh(new THREE.PlaneGeometry(feastW, feastH), feastMat);
  feastMesh.position.set(3.85, 2.15, 0.55);
  feastMesh.rotation.y = -0.08;
  feastMesh.renderOrder = 3;
  root.add(feastMesh);

  // Soft warm ambient glow over pavilion during sunset/night
  const pavGlowLight = new THREE.PointLight('#FF9D48', 1.2, 22, 1.5);
  pavGlowLight.position.set(0, 4.5, 1.2);
  root.add(pavGlowLight);

  scene.add(root);

  return {
    root,
    update(time, mood) {
      // Smoothly tint every hand-painted watercolor plane with current sky mood!
      tintMats.forEach((m) => m.color.copy(mood.floraTint));
      // Keep Thầy's watercolor portrait slightly toned down below bloom threshold (no glare!)
      thayMat.color.copy(mood.floraTint).multiplyScalar(0.84);

      // Gentle glowing flicker on the 6 painted Hoi An lantern halos
      const baseOp = 0.14 + mood.lanternGlow * 0.72;
      lanternSprites.forEach((l) => {
        const pulse = 0.90 + 0.10 * Math.sin(time * 2.4 + l.phase);
        l.mat.opacity = Math.min(0.95, baseOp * pulse);
        const s = l.baseScale * (0.94 + mood.lanternGlow * 0.36) * pulse;
        l.sp.scale.set(s, s * 1.1, 1);
      });

      pavGlowLight.intensity = 0.8 + mood.lanternGlow * 5.2;
    }
  };
}
