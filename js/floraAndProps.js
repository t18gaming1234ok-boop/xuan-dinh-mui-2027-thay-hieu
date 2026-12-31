import * as THREE from 'three';
import { LIXI_ITEMS } from './chapters.js';

// =====================================================================
// 100% COHESIVE HAND-PAINTED WATERCOLOR-AND-INK LIVING TET WORLD
// - 6 layered Mai (left) & Đào (right) parallax branches
// - Potted Kumquat (wc-quat.png) & Chrysanthemum (wc-cuc.png)
// - Ông Đồ cho chữ (wc-ong-do.png), Đoàn Múa Lân (wc-mua-lan.png),
//   Gia đình Áo Dài (wc-gia-dinh.png)
// - 18 floating watercolor lotus clusters (wc-sen-0..3.png)
// - 12 soaring watercolor Chim Én swallows (wc-en-0,1.png)
// - 4 interactive upright watercolor Lì Xì envelopes (TRÍ/TÂM/KHANG/ĐẠT)
// - 1,200 instanced falling watercolor petals + 32 glowing Hoa Đăng
// =====================================================================

function makeWatercolorLixiTexture(item, isMobile = false) {
  const c = document.createElement('canvas');
  c.width = isMobile ? 256 : 512;
  c.height = isMobile ? 384 : 768;
  const ctx = c.getContext('2d');
  if (isMobile) ctx.scale(0.5, 0.5);

  // Hand-painted vermilion watercolor paper gradient
  const g = ctx.createLinearGradient(0, 0, 512, 768);
  g.addColorStop(0, '#C92D26');
  g.addColorStop(0.5, '#A51E19');
  g.addColorStop(1, '#791311');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 768);

  // Subtle gold-dusted rice paper flecks
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = `rgba(255, 232, 160, ${0.06 + Math.random() * 0.22})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 768, 2 + Math.random() * 5, 2 + Math.random() * 4);
  }

  // Ornate gold-ink double frame
  ctx.strokeStyle = '#F2CE66'; ctx.lineWidth = 10; ctx.strokeRect(22, 22, 468, 724);
  ctx.strokeStyle = 'rgba(255, 240, 180, 0.72)'; ctx.lineWidth = 3; ctx.strokeRect(40, 40, 432, 688);

  // Scalloped curved envelope top flap line + ink trim
  ctx.fillStyle = 'rgba(210, 48, 36, 0.55)';
  ctx.beginPath();
  ctx.moveTo(40, 40); ctx.lineTo(472, 40); ctx.lineTo(472, 195);
  ctx.quadraticCurveTo(256, 265, 40, 195);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 5; ctx.stroke();

  // Golden blossom stamp atop flap tip
  ctx.fillStyle = '#F2C94C';
  ctx.beginPath(); ctx.arc(256, 228, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7D1712'; ctx.lineWidth = 3; ctx.stroke();
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = '#FFF5CC';
    ctx.beginPath();
    ctx.ellipse(256 + Math.cos(a) * 14, 228 + Math.sin(a) * 14, 8, 11, a + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#B87414';
  ctx.beginPath(); ctx.arc(256, 228, 5, 0, Math.PI * 2); ctx.fill();

  // Central embossed watercolor gold medallion
  const cy = 445;
  ctx.fillStyle = 'rgba(253, 230, 138, 0.16)';
  ctx.beginPath(); ctx.arc(256, cy, 128, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.52)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(256, cy, 112, 0, Math.PI * 2); ctx.stroke();

  // Crisp Vietnamese gold lettering
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFF4C2';
  ctx.shadowColor = 'rgba(58, 10, 8, 0.6)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.font = item.word.length > 4
    ? '700 66px "Playfair Display", Georgia, serif'
    : '700 92px "Playfair Display", Georgia, serif';
  ctx.fillText(item.word, 256, cy + 4);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

  ctx.font = '600 26px "Be Vietnam Pro", sans-serif';
  ctx.fillStyle = 'rgba(255, 240, 184, 0.90)';
  ctx.fillText('XUÂN ĐINH MÙI', 256, 636);
  ctx.font = '700 32px "Playfair Display", Georgia, serif';
  ctx.fillStyle = '#FDE68A';
  ctx.fillText('2027', 256, 682);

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

export function createFloraAndProps(scene, textureLoader, { isMobile = false } = {}) {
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
  const loadWcMat = (url, alphaTest = 0.22, transparent = false) => {
    const mat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent,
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

  // ── 1. Six Layered Botanical Branches (Mai Left / Đào Right) ──
  const branchGroup = new THREE.Group();
  branchGroup.name = 'BotanicalBranches';
  const branchPivots = [];
  const maiMat = loadWcMat('assets/canh-mai-vang.webp', 0.40);
  const daoMat = loadWcMat('assets/canh-dao-hong.webp', 0.40);

  const branchPlacements = [
    { mat: maiMat, pos: [-10.0, 6.2, 16.5], rotY: 0.14, rotZ: -0.04, w: 9.6, h: 7.2, phase: 0.0, pivotX: -0.45 },
    { mat: maiMat, pos: [-9.8, 5.1, 7.6],  rotY: 0.22, rotZ: 0.05,  w: 8.6, h: 6.45, phase: 1.4, pivotX: -0.42 },
    { mat: maiMat, pos: [-8.4, 4.4, -2.5], rotY: 0.12, rotZ: 0.06,  w: 7.8, h: 5.85, phase: 2.3, pivotX: -0.40 },
    { mat: daoMat, pos: [10.2, 6.3, 16.0], rotY: -0.14, rotZ: 0.04, w: 9.8, h: 7.35, phase: 0.8, pivotX: 0.45 },
    { mat: daoMat, pos: [9.9, 5.2, 7.2],   rotY: -0.22, rotZ: -0.04, w: 8.8, h: 6.6, phase: 2.1, pivotX: 0.42 },
    { mat: daoMat, pos: [8.6, 4.5, -2.8],  rotY: -0.12, rotZ: -0.06, w: 8.0, h: 6.0, phase: 3.0, pivotX: 0.40 }
  ];

  branchPlacements.forEach((p) => {
    const pivot = new THREE.Group();
    pivot.position.set(p.pos[0], p.pos[1], p.pos[2]);
    pivot.rotation.set(0, p.rotY, p.rotZ);
    const geo = new THREE.PlaneGeometry(p.w, p.h);
    geo.translate(-p.pivotX * p.w * 0.4, 0, 0);
    const m = new THREE.Mesh(geo, p.mat);
    m.renderOrder = 4;
    pivot.add(m);
    branchGroup.add(pivot);
    branchPivots.push({ pivot, baseZ: p.rotZ, phase: p.phase });
  });
  scene.add(branchGroup);

  // ── 2. Potted Kumquats & Golden Chrysanthemums (wc-quat.webp & wc-cuc.webp) ──
  const decorGroup = new THREE.Group();
  decorGroup.name = 'WatercolorPotsAndLife';
  const quatMat = loadWcMat('assets/watercolor/wc-quat.webp', 0.25);
  const cucMat = loadWcMat('assets/watercolor/wc-cuc.webp', 0.25);

  const addCutout = (mat, w, h, x, y, z, rotY = 0, order = 3) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y + h * 0.5, z);
    mesh.rotation.y = rotY;
    mesh.renderOrder = order;
    decorGroup.add(mesh);
    return mesh;
  };

  // Flanking pavilion steps & bridge entrance
  addCutout(quatMat, 2.35, 3.35, -6.1, 0.0, 2.8,  0.10, 3);
  addCutout(quatMat, 2.35, 3.35,  6.1, 0.0, 2.8, -0.10, 3);
  addCutout(cucMat,  1.85, 2.00, -4.4, 0.0, 4.2,  0.06, 3);
  addCutout(cucMat,  1.85, 2.00,  4.4, 0.0, 4.2, -0.06, 3);
  addCutout(quatMat, 2.20, 3.14, -4.6, 0.0, 12.6, 0.14, 4);
  addCutout(cucMat,  1.80, 1.95,  4.6, 0.0, 12.6, -0.14, 4);

  // ── 3. Living Vietnamese Tết Festival Cutouts (well-spaced inside viewport!) ──
  // Left lakeside: Ông Đồ cho chữ (clear of family & Mai branch)
  const ongDoMat = loadWcMat('assets/watercolor/wc-ong-do.webp', 0.22);
  addCutout(ongDoMat, 4.4, 4.4 * (760 / 1070), -6.8, 0.0, 8.2, 0.12, 4);

  // Right lakeside: Đoàn Múa Lân + Trống Hội + Ông Địa (gentle joyful bounce!)
  const muaLanMat = loadWcMat('assets/watercolor/wc-mua-lan.webp', 0.22);
  const muaLanMesh = addCutout(muaLanMat, 5.1, 5.1 * (742 / 1046), 6.9, 0.0, 9.0, -0.12, 4);
  const muaLanRestY = muaLanMesh.position.y;

  // Foreground-left bridge shore: Warm Vietnamese family & kids (feathered bottom fade!)
  const giaDinhMat = loadWcMat('assets/watercolor/wc-gia-dinh.webp', 0.05, true);
  const giaDinhMesh = addCutout(giaDinhMat, 3.6, 3.6 * (814 / 776), -5.0, -0.12, 13.0, 0.14, 5);
  const giaDinhRestY = giaDinhMesh.position.y;

  scene.add(decorGroup);

  // ── 4. 18 Floating Watercolor Lotus Clusters (wc-sen-0..3.webp) ──
  const lotusGroup = new THREE.Group();
  lotusGroup.name = 'WatercolorLotuses';
  const senMats = [0, 1, 2, 3].map((i) => loadWcMat(`assets/watercolor/wc-sen-${i}.webp`, 0.24));
  const lotusCoords = [
    [-7.8, 4.8, 2.5], [-5.2, 7.6, 2.2], [-9.2, 1.8, 2.6], [-4.8, 1.2, 2.1],
    [ 7.6, 4.6, 2.6], [ 5.4, 7.2, 2.3], [ 9.4, 1.6, 2.4], [ 5.0, 1.4, 2.0],
    [-10.6, 7.6, 2.3], [10.8, 7.8, 2.4], [-3.8, 10.6, 1.9], [ 3.8, 10.8, 1.9],
    [-7.4, 16.4, 2.3], [ 7.6, 16.0, 2.4], [ 4.2, 15.8, 2.0], [-2.8, 16.2, 1.9],
    [-11.8, 4.2, 2.2], [11.6, 4.4, 2.2]
  ];
  const lotusItems = lotusCoords.map(([x, z, size], idx) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), senMats[idx % 4]);
    m.position.set(x, size * 0.34 - 0.12, z);
    m.renderOrder = 2;
    lotusGroup.add(m);
    return { mesh: m, baseY: m.position.y, phase: idx * 0.85 };
  });
  scene.add(lotusGroup);

  // ── 5. Soaring Watercolor Chim Én Swallows (wc-en-0,1.webp) ──
  const swallowGroup = new THREE.Group();
  swallowGroup.name = 'WatercolorSwallows';
  const enMats = [
    loadWcMat('assets/watercolor/wc-en-0.webp', 0.28),
    loadWcMat('assets/watercolor/wc-en-1.webp', 0.28)
  ];
  const SWALLOW_COUNT = isMobile ? 6 : 12;
  const swallows = [];
  for (let i = 0; i < SWALLOW_COUNT; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const mat = dir > 0 ? enMats[0] : enMats[1];
    const sz = 1.05 + Math.random() * 0.65;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), mat);
    m.renderOrder = 6;
    swallowGroup.add(m);
    swallows.push({
      mesh: m,
      dir,
      baseX: (Math.random() - 0.5) * 24,
      baseY: 7.4 + Math.random() * 5.2,
      z: -6 + Math.random() * 14,
      speed: 1.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2
    });
  }
  scene.add(swallowGroup);

  // ── 6. 4 Interactive Upright Watercolor Lì Xì Envelopes (TRÍ / TÂM / KHANG / ĐẠT) ──
  const lixiGroup = new THREE.Group();
  lixiGroup.name = 'InteractiveWatercolorLixi';
  const lixiMeshes = [];
  const lixiHitTargets = [];

  LIXI_ITEMS.forEach((item, idx) => {
    const tex = makeWatercolorLixiTexture(item, isMobile);
    const faceMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    tintMats.push(faceMat);

    const holder = new THREE.Group();
    const xPos = -2.25 + idx * 1.50;
    const baseY = 2.95 + (idx % 2 === 0 ? 0.14 : -0.04);
    holder.position.set(xPos, baseY, 9.8 + (idx % 2 === 0 ? -0.15 : 0.15));

    // Thin gold-ink backed card
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.38), faceMat);
    card.renderOrder = 7;
    holder.add(card);

    // Subtle red silk tassel hanging underneath card
    const tasselCord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6),
      new THREE.MeshBasicMaterial({ color: '#D4AF37' })
    );
    tasselCord.position.set(0, -0.76, 0);
    holder.add(tasselCord);

    const tasselFringe = new THREE.Mesh(
      new THREE.ConeGeometry(0.068, 0.30, 8),
      new THREE.MeshBasicMaterial({ color: '#B81D18' })
    );
    tasselFringe.position.set(0, -0.96, 0);
    holder.add(tasselFringe);

    // Golden aura ring beneath envelope
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.30, 0.42, 24),
      new THREE.MeshBasicMaterial({ color: '#FDE68A', transparent: true, opacity: 0.44, side: THREE.DoubleSide })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -1.16;
    holder.add(halo);

    // Invisible click hit proxy
    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 1.65, 0.3),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.userData = { lixiId: item.id, lixiIndex: idx };
    holder.add(hitProxy);

    lixiGroup.add(holder);
    lixiMeshes.push({ holder, card, tasselFringe, halo, baseY, phase: idx * 1.35, hovered: false });
    lixiHitTargets.push(hitProxy);
  });
  scene.add(lixiGroup);

  // ── 7. Falling 3D Watercolor Petals (canh-hoa-roi.png) ──
  const PETAL_COUNT = isMobile ? 320 : 1200;
  const petalSize = isMobile ? 0.22 : 0.18;
  const petalGeo = new THREE.PlaneGeometry(petalSize, petalSize);
  const uvOffsets = new Float32Array(PETAL_COUNT * 2);
  const petalUniforms = {
    uMap: { value: null },
    uTint: { value: new THREE.Color('#FFFBF0') }
  };
  textureLoader.load('assets/canh-hoa-roi.webp', (tex) => {
    applyTexOpts(tex);
    petalUniforms.uMap.value = tex;
  });

  const petalMat = new THREE.ShaderMaterial({
    uniforms: petalUniforms,
    side: THREE.DoubleSide,
    transparent: false,
    depthWrite: true,
    vertexShader: /* glsl */ `
      attribute vec2 aAtlasOffset;
      varying vec2 vUv;
      void main() {
        vUv = uv * 0.5 + aAtlasOffset;
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uTint;
      varying vec2 vUv;
      void main() {
        vec4 col = texture2D(uMap, vUv);
        if (col.a < 0.25) discard;
        gl_FragColor = vec4(col.rgb * uTint, 1.0);
      }
    `
  });

  const petalData = [];
  for (let i = 0; i < PETAL_COUNT; i++) {
    const q = i % 4;
    uvOffsets[i * 2] = (q % 2) * 0.5;
    uvOffsets[i * 2 + 1] = Math.floor(q / 2) * 0.5;
    petalData.push({
      x: (Math.random() - 0.5) * 44,
      y: Math.random() * 20,
      z: (Math.random() - 0.5) * 38 + 4,
      vy: 0.42 + Math.random() * 0.65,
      vx: -0.22 + Math.random() * 0.62,
      swayAmp: 0.45 + Math.random() * 0.85,
      swayFreq: 0.7 + Math.random() * 1.1,
      rotX: Math.random() * Math.PI * 2,
      rotY: Math.random() * Math.PI * 2,
      rotZ: Math.random() * Math.PI * 2,
      spinX: (Math.random() - 0.5) * 2.2,
      spinY: (Math.random() - 0.5) * 2.4,
      spinZ: (Math.random() - 0.5) * 1.8,
      scale: 0.72 + Math.random() * 0.95,
      phase: Math.random() * Math.PI * 2
    });
  }
  petalGeo.setAttribute('aAtlasOffset', new THREE.InstancedBufferAttribute(uvOffsets, 2));
  const petalsMesh = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_COUNT);
  petalsMesh.name = 'FallingPetals';
  petalsMesh.frustumCulled = false;
  scene.add(petalsMesh);

  // ── 8. 32 Floating Lotus Lanterns (Đèn Hoa Đăng) for Sunset & Night ──
  const hoaDangGroup = new THREE.Group();
  hoaDangGroup.name = 'HoaDangLanterns';
  const hdPetalShape = new THREE.Shape();
  hdPetalShape.moveTo(0, 0);
  hdPetalShape.quadraticCurveTo(0.11, 0.10, 0.08, 0.24);
  hdPetalShape.quadraticCurveTo(0, 0.31, -0.08, 0.24);
  hdPetalShape.quadraticCurveTo(-0.11, 0.10, 0, 0);
  const hdPetalGeo = new THREE.ShapeGeometry(hdPetalShape, 4);
  const hdPetalMat = new THREE.MeshBasicMaterial({
    color: '#FFBF9E',
    transparent: true,
    opacity: 0.90,
    side: THREE.DoubleSide
  });
  const hdCoreMat = new THREE.MeshBasicMaterial({ color: '#FFF0B2' });

  const HOADANG_COUNT = isMobile ? 14 : 32;
  const hdItems = [];
  for (let i = 0; i < HOADANG_COUNT; i++) {
    const g = new THREE.Group();
    const angle = (i / HOADANG_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    const rad = 6.2 + Math.random() * 14.0;
    let hx = Math.cos(angle) * rad;
    let hz = Math.sin(angle) * rad + 7.5;
    if (Math.abs(hx) < 3.6 && hz > 3.5 && hz < 13.5) hx += hx >= 0 ? 4.4 : -4.4;

    for (let p = 0; p < 6; p++) {
      const pm = new THREE.Mesh(hdPetalGeo, hdPetalMat);
      pm.rotation.order = 'YXZ';
      pm.rotation.y = (p / 6) * Math.PI * 2;
      pm.rotation.x = 0.92;
      g.add(pm);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), hdCoreMat);
    core.position.y = 0.08;
    g.add(core);
    g.scale.setScalar(0.85 + Math.random() * 0.6);
    g.position.set(hx, 0.04, hz);
    hoaDangGroup.add(g);
    hdItems.push({ group: g, baseX: hx, baseZ: hz, driftR: 0.35 + Math.random() * 0.8, speed: 0.14 + Math.random() * 0.22, phase: Math.random() * Math.PI * 2 });
  }
  scene.add(hoaDangGroup);

  const dummy = new THREE.Object3D();
  const tmpScale = new THREE.Vector3();

  return {
    lixiHitTargets,
    setHoveredLixi(index) {
      lixiMeshes.forEach((l, i) => { l.hovered = (i === index); });
    },
    update(time, dt, mood, reducedMotion) {
      tintMats.forEach((m) => m.color.copy(mood.floraTint));
      petalUniforms.uTint.value.copy(mood.floraTint);

      if (!reducedMotion) {
        branchPivots.forEach((bp) => {
          bp.pivot.rotation.z = bp.baseZ + Math.sin(time * 0.85 + bp.phase) * 0.028;
        });

        // Joyful festive Lion Dance bounce & gentle family breathing
        muaLanMesh.position.y = muaLanRestY + Math.abs(Math.sin(time * 3.1)) * 0.14;
        muaLanMesh.rotation.z = Math.sin(time * 1.55) * 0.018;
        giaDinhMesh.position.y = giaDinhRestY + Math.sin(time * 1.4) * 0.04;

        // Gentle bobbing on floating watercolor lotus clusters
        lotusItems.forEach((it) => {
          it.mesh.position.y = it.baseY + Math.sin(time * 0.95 + it.phase) * 0.035;
        });

        // Graceful gliding watercolor Chim Én swallows (fade out as night falls!)
        const dayVis = 1 - Math.max(0, Math.min(1, (mood.starAlpha - 0.45) / 0.4));
        swallowGroup.visible = dayVis > 0.05;
        swallows.forEach((sw) => {
          let x = sw.baseX + time * sw.speed * sw.dir;
          const wrap = 36;
          x = ((((x + wrap * 0.5) % wrap) + wrap) % wrap) - wrap * 0.5;
          const y = sw.baseY + Math.sin(time * 1.6 + sw.phase) * 0.48;
          sw.mesh.position.set(x, y, sw.z);
          sw.mesh.rotation.z = Math.sin(time * 3.4 + sw.phase) * 0.07;
        });
      }

      // 1,200 falling 3D petals
      for (let i = 0; i < PETAL_COUNT; i++) {
        const p = petalData[i];
        if (!reducedMotion) {
          p.y -= p.vy * dt;
          p.x += (p.vx + Math.sin(time * p.swayFreq + p.phase) * p.swayAmp) * dt;
          p.z += Math.cos(time * 0.65 + p.phase) * 0.28 * dt;
          p.rotX += p.spinX * dt; p.rotY += p.spinY * dt; p.rotZ += p.spinZ * dt;
          if (p.y < -0.5) {
            p.y = 19.5;
            p.x = (Math.random() - 0.5) * 44;
            p.z = (Math.random() - 0.5) * 38 + 4;
          }
          if (p.x > 24) p.x = -24;
          if (p.x < -24) p.x = 24;
        }
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.rotX, p.rotY, p.rotZ);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        petalsMesh.setMatrixAt(i, dummy.matrix);
      }
      petalsMesh.instanceMatrix.needsUpdate = true;

      // 4 upright watercolor Lì Xì packets — focus cleanly during Chapter 06!
      const showLixi = mood.lixiAlpha ?? 1.0;
      lixiGroup.visible = showLixi > 0.03;
      lixiMeshes.forEach((l) => {
        const sc = (l.hovered ? 1.15 : 1.0) * (0.65 + showLixi * 0.35);
        tmpScale.set(sc, sc, sc);
        l.holder.scale.lerp(tmpScale, Math.min(1, dt * 8));
        l.holder.position.y = l.baseY + Math.sin(time * 1.35 + l.phase) * 0.08 + (l.hovered ? 0.14 : 0);
        if (!reducedMotion) {
          l.card.rotation.z = Math.sin(time * 0.9 + l.phase) * 0.04;
          l.tasselFringe.rotation.z = Math.sin(time * 2.1 + l.phase) * 0.14;
        }
        l.halo.material.opacity = (l.hovered ? 0.85 : (0.28 + mood.lanternGlow * 0.32)) * showLixi;
      });

      // Glowing floating Hoa Đăng
      hdPetalMat.opacity = 0.25 + mood.hoaDangAlpha * 0.72;
      hdCoreMat.color.setHex(mood.lanternGlow > 0.3 ? 0xFFF2B2 : 0xFFE6BE);
      hoaDangGroup.visible = mood.hoaDangAlpha > 0.04;
      if (!reducedMotion) {
        hdItems.forEach((h) => {
          h.group.position.x = h.baseX + Math.sin(time * h.speed + h.phase) * h.driftR;
          h.group.position.z = h.baseZ + Math.cos(time * h.speed * 0.8 + h.phase) * h.driftR;
          h.group.position.y = 0.04 + Math.sin(time * 1.1 + h.phase) * 0.015;
          h.group.rotation.y += dt * 0.08;
        });
      }
    }
  };
}
