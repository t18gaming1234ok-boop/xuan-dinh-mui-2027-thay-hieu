// =====================================================================
// OPENING REVEAL: Gold Dust + 84-Flower Botanical Burst (3x3 Atlas)
// Exact rhythm:
//   0.00s -> 1.40s: cubic-bezier(0.22, 1, 0.36, 1) dense spiral coverage
//   1.40s -> 1.75s: 0.35s lush hold displaying gold "Xuân Đinh Mùi 2027"
//   1.75s -> 2.65s: 0.90s radial parting & fade revealing sunlit 3D world
// =====================================================================

function cubicBezierEaseOut(t) {
  // Approximates cubic-bezier(0.22, 1, 0.36, 1)
  return 1 - Math.pow(1 - t, 3.6);
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function buildFallbackFlowerSheet(isMobile = false) {
  const size = isMobile ? 512 : 1024;
  const cell = size / 3;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const palettes = [
    ['#FFD54F', '#FFB300'], ['#F8BBD0', '#EC407A'], ['#E91E63', '#AD1457'],
    ['#FFCA28', '#FF8F00'], ['#F48FB1', '#D81B60'], ['#FFE082', '#F9A825'],
    ['#FFCDD2', '#E57373'], ['#E53935', '#B71C1C'], ['#81C784', '#388E3C']
  ];
  for (let i = 0; i < 9; i++) {
    const cx = (i % 3) * cell + cell / 2;
    const cy = Math.floor(i / 3) * cell + cell / 2;
    const [c1, c2] = palettes[i];
    ctx.save();
    ctx.translate(cx, cy);
    for (let p = 0; p < 5; p++) {
      ctx.rotate((Math.PI * 2) / 5);
      const g = ctx.createRadialGradient(0, -cell * 0.16, 10, 0, -cell * 0.16, cell * 0.22);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, -cell * 0.19, cell * 0.15, cell * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFE57F';
    ctx.beginPath();
    ctx.arc(0, 0, cell * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return c;
}

export class OpeningReveal {
  constructor({ overlay, dustCanvas, bloomCanvas, envelopeStage, envelopeBtn, bloomTitle, reducedMotion, onStart, onPeakReveal, onComplete }) {
    this.overlay = overlay;
    this.dustCanvas = dustCanvas;
    this.bloomCanvas = bloomCanvas;
    this.envelopeStage = envelopeStage;
    this.envelopeBtn = envelopeBtn;
    this.bloomTitle = bloomTitle;
    this.reducedMotion = reducedMotion;
    this.onStart = onStart;
    this.onPeakReveal = onPeakReveal;
    this.onComplete = onComplete;

    this.isMobile = window.innerWidth < 820 || window.matchMedia('(pointer: coarse)').matches;
    this.isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    this.dustCtx = dustCanvas.getContext('2d');
    this.bloomCtx = bloomCanvas.getContext('2d');
    this.dpr = this.isMobile
      ? Math.min(window.devicePixelRatio || 1, this.isIOS ? 1.5 : 1.75)
      : Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.dustActive = true;
    this.dustRaf = 0;
    this.bloomRaf = 0;
    this.triggered = false;
    this.sheet = null;

    this._resize();
    this._initDust();
    this._preloadSheet();
    this._bind();
    if (!this.reducedMotion) {
      this._renderDust();
    } else {
      this._drawDustStatic();
    }
  }

  _resize() {
    this.isMobile = window.innerWidth < 820 || window.matchMedia('(pointer: coarse)').matches;
    this.dpr = this.isMobile
      ? Math.min(window.devicePixelRatio || 1, this.isIOS ? 1.5 : 1.75)
      : Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    [this.dustCanvas, this.bloomCanvas].forEach((cv) => {
      cv.width = Math.round(this.width * this.dpr);
      cv.height = Math.round(this.height * this.dpr);
      cv.style.width = `${this.width}px`;
      cv.style.height = `${this.height}px`;
    });
    this.dustCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.bloomCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  _preloadSheet() {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      this.sheet = img;
    };
    img.onerror = () => {
      this.sheet = buildFallbackFlowerSheet(this.isMobile);
    };
    img.src = 'assets/hoa-bung-no-sheet.webp';
  }

  _initDust() {
    const count = this.isMobile ? 24 : 64;
    this.dust = Array.from({ length: count }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 0.9 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.15 - Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.55
    }));
  }

  _drawDustStatic() {
    const ctx = this.dustCtx;
    ctx.clearRect(0, 0, this.width, this.height);
    for (const p of this.dust) {
      ctx.fillStyle = `rgba(212, 175, 55, ${p.alpha * 0.7})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderDust() {
    if (!this.dustActive) return;
    const ctx = this.dustCtx;
    ctx.clearRect(0, 0, this.width, this.height);
    const t = performance.now() * 0.001;
    for (const p of this.dust) {
      p.x += p.vx + Math.sin(t + p.phase) * 0.14;
      p.y += p.vy;
      if (p.y < -12) { p.y = this.height + 12; p.x = Math.random() * this.width; }
      if (p.x < -12) p.x = this.width + 12;
      if (p.x > this.width + 12) p.x = -12;

      const twinkle = 0.55 + 0.45 * Math.sin(t * 1.9 + p.phase);
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.4);
      grad.addColorStop(0, `rgba(255, 224, 130, ${p.alpha * twinkle})`);
      grad.addColorStop(0.45, `rgba(212, 175, 55, ${p.alpha * twinkle * 0.65})`);
      grad.addColorStop(1, 'rgba(212, 175, 55, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    this.dustRaf = requestAnimationFrame(() => this._renderDust());
  }

  _bind() {
    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);
    this.envelopeBtn.addEventListener('click', () => this.trigger(), { once: true });
  }

  _buildFlowers() {
    const W = this.width;
    const H = this.height;
    const maxR = Math.hypot(W, H) * 0.60;
    const baseSize = Math.max(W, H) * (this.isMobile ? 0.28 : 0.24);
    const count = this.isMobile ? 64 : 88;
    const goldenAngle = 2.399963229728653;

    const flowers = [];
    for (let i = 0; i < count; i++) {
      // Normalized radial fill covering center densely out past all 4 corners
      const frac = i / (count - 1);
      const rNorm = Math.pow(frac, 0.58);
      const angle = i * goldenAngle + (Math.random() - 0.5) * 0.24;
      const dist = rNorm * maxR;
      const tx = Math.cos(angle) * dist * 1.06;
      const ty = Math.sin(angle) * dist * 1.04;

      // Prioritize floral heroes (Mai, Đào, Cúc, Sen, Mẫu Đơn) plus sprigs for organic fullness
      const spriteIdx = i < 12 ? (i % 6) : Math.floor(Math.random() * 9);
      const scale = 0.72 + Math.random() * 0.92 + (frac > 0.7 ? 0.36 : 0);
      const delay = frac * 0.26 + Math.random() * 0.08;
      const rot0 = (Math.random() - 0.5) * 1.4;
      const rotDelta = (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.9);
      const partDist = 110 + rNorm * maxR * 0.55 + Math.random() * 120;

      flowers.push({
        spriteIdx,
        tx,
        ty,
        angle,
        size: baseSize * scale,
        delay,
        rot0,
        rotDelta,
        partDist,
        depth: frac
      });
    }
    return flowers;
  }

  trigger() {
    if (this.triggered) return;
    this.triggered = true;

    // Trigger audio & start hooks synchronously inside user click
    if (this.onStart) this.onStart();

    this.envelopeStage.classList.add('is-opening');

    if (this.reducedMotion) {
      this.overlay.style.opacity = '0';
      setTimeout(() => {
        this.dustActive = false;
        this.dustCanvas.width = 0;
        this.dustCanvas.height = 0;
        this.bloomCanvas.width = 0;
        this.bloomCanvas.height = 0;
        this.sheet = null;
        this.overlay.classList.add('is-gone');
        window.removeEventListener('resize', this._onResize);
        if (this.onComplete) this.onComplete();
      }, 450);
      return;
    }

    const src = this.sheet || buildFallbackFlowerSheet(this.isMobile);
    const isCanvas = src instanceof HTMLCanvasElement;
    const sw = (isCanvas ? src.width : src.naturalWidth || src.width) / 3;
    const sh = (isCanvas ? src.height : src.naturalHeight || src.height) / 3;
    const flowers = this._buildFlowers();

    const T_BURST = 1.40;
    const T_HOLD = 0.35;
    const T_PART = 0.90;
    const T_TOTAL = T_BURST + T_HOLD + T_PART;

    const startTime = performance.now();
    let backgroundCleared = false;

    const frame = (now) => {
      const elapsed = (now - startTime) / 1000;
      const ctx = this.bloomCtx;
      const W = this.width;
      const H = this.height;
      const cx = W * 0.5;
      const cy = H * 0.5;

      ctx.clearRect(0, 0, W, H);

      // Soft warm golden bloom veil underneath the flower sea during peak coverage
      if (elapsed >= 0.45 && elapsed <= T_BURST + T_HOLD) {
        const veilIn = Math.min(1, (elapsed - 0.45) / 0.55);
        ctx.fillStyle = `rgba(255, 236, 194, ${veilIn * 0.72})`;
        ctx.fillRect(0, 0, W, H);
      }

      // Reveal the 3D scene behind the parting flowers at exact peak!
      if (!backgroundCleared && elapsed >= T_BURST + T_HOLD * 0.35) {
        backgroundCleared = true;
        this.dustActive = false;
        cancelAnimationFrame(this.dustRaf);
        this.dustCtx.clearRect(0, 0, W, H);
        // Free dust canvas GPU backing store immediately
        this.dustCanvas.width = 0;
        this.dustCanvas.height = 0;
        this.overlay.classList.add('is-transparent');
        if (this.onPeakReveal) this.onPeakReveal();
      }

      // Show golden calligraphy title during peak hold
      if (elapsed >= T_BURST * 0.76 && elapsed < T_BURST + T_HOLD + 0.16) {
        this.bloomTitle.classList.add('is-visible');
      } else if (elapsed >= T_BURST + T_HOLD + 0.16) {
        this.bloomTitle.classList.remove('is-visible');
      }

      // Draw parting soft golden shimmer veil fade-out
      if (elapsed > T_BURST + T_HOLD) {
        const pt = Math.min(1, (elapsed - (T_BURST + T_HOLD)) / T_PART);
        const veilOut = 1 - easeInOutQuad(pt);
        if (veilOut > 0.01) {
          ctx.fillStyle = `rgba(255, 239, 204, ${veilOut * 0.52})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      for (let i = 0; i < flowers.length; i++) {
        const f = flowers[i];
        const localT = Math.max(0, Math.min(1, (elapsed - f.delay) / (T_BURST - f.delay * 0.5)));
        if (localT <= 0) continue;

        const e = cubicBezierEaseOut(localT);
        let x = cx + f.tx * e;
        let y = cy + f.ty * e;
        let drawSize = f.size * (0.08 + 0.92 * e);
        let rot = f.rot0 + f.rotDelta * e;
        let alpha = Math.min(1, localT * 3.2);

        // Hold gentle breathing
        if (elapsed > T_BURST && elapsed <= T_BURST + T_HOLD) {
          const ht = (elapsed - T_BURST) / T_HOLD;
          drawSize *= 1 + Math.sin(ht * Math.PI) * 0.05;
        }

        // Parting outward in 4 directions + graceful fade
        if (elapsed > T_BURST + T_HOLD) {
          const pt = Math.min(1, (elapsed - (T_BURST + T_HOLD)) / T_PART);
          const pe = easeInOutQuad(pt);
          x += Math.cos(f.angle) * f.partDist * pe;
          y += Math.sin(f.angle) * f.partDist * pe;
          drawSize *= 1 + pe * 0.28;
          rot += (f.angle > 0 ? 0.45 : -0.45) * pe;
          alpha = Math.max(0, 1 - Math.pow(pt, 1.35));
        }

        if (alpha <= 0.01) continue;

        const col = f.spriteIdx % 3;
        const row = Math.floor(f.spriteIdx / 3);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.drawImage(src, col * sw, row * sh, sw, sh, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
        ctx.restore();
      }

      if (elapsed < T_TOTAL + 0.08) {
        this.bloomRaf = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, W, H);
        // Release bloom canvas & sprite atlas memory right after reveal
        this.bloomCanvas.width = 0;
        this.bloomCanvas.height = 0;
        this.sheet = null;
        this.overlay.classList.add('is-gone');
        window.removeEventListener('resize', this._onResize);
        if (this.onComplete) this.onComplete();
      }
    };

    this.bloomRaf = requestAnimationFrame(frame);
  }
}
