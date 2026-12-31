import Lenis from 'lenis';
import { CHAPTERS, GALLERY_ITEMS, LIXI_ITEMS, STUDENT_WISHES } from './chapters.js';
import { TetAudioEngine } from './audio.js';
import { OpeningReveal } from './opening.js';
import { TetWorld } from './world.js';

// =====================================================================
// MAIN ORCHESTRATOR: Lenis 1.1.13 + TetWorld + Opening Reveal + UI
// =====================================================================

// Disable browser scroll restoration so reloading ALWAYS opens at Chapter 01
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
if (window.location.hash) {
  history.replaceState(null, '', window.location.pathname + window.location.search);
}
window.scrollTo(0, 0);
document.documentElement.scrollTop = 0;
document.body.scrollTop = 0;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouchMobile = window.innerWidth < 820 || window.matchMedia('(pointer: coarse)').matches;
const audioEngine = new TetAudioEngine('assets/nhac-xuan.mp3', 'assets/phao-hoa.mp3');

const hud = document.getElementById('hud');
const rail = document.getElementById('chapter-rail');
const musicBtn = document.getElementById('music-toggle');
const scrollCue = document.getElementById('scroll-cue');
const finaleCard = document.getElementById('finale-card');
const replayBtn = document.getElementById('replay-btn');
const scrollTrack = document.getElementById('scroll-track');
const chapterSections = Array.from(document.querySelectorAll('.chapter'));
const chapterCards = Array.from(document.querySelectorAll('.chapter-card'));

let lenis = null;
let world = null;
let isRevealed = false;
let renderWorld = false;
let currentChapter = 0;
let finaleTimer = 0;
let activeLightboxIdx = 0;

// ── Build 8-dot Right Rail ──
const railDots = CHAPTERS.map((ch, idx) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'rail-dot' + (idx === 0 ? ' is-active' : '');
  btn.setAttribute('aria-label', `Chương ${ch.num}: ${ch.label}`);
  btn.innerHTML = `<span class="rail-num">${ch.num}</span><span class="rail-pip"></span>`;
  btn.addEventListener('click', () => scrollToChapter(idx));
  rail.appendChild(btn);
  return btn;
});

function scrollToChapter(idx) {
  const targetSec = chapterSections[idx];
  if (!targetSec) return;
  const y = targetSec.offsetTop;
  if (lenis) {
    lenis.scrollTo(y, { duration: 1.35 });
  } else {
    window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
  }
}

// ── Build Chapter 05 Gallery Grid (6 Tet artworks + Lightbox) ──
const galleryGrid = document.getElementById('gallery-grid');
GALLERY_ITEMS.forEach((item, idx) => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'gallery-item';
  card.innerHTML = `
    <div class="gallery-thumb" style="background:${item.fallback}">
      <img src="${item.src}" alt="${item.title}" loading="lazy" class="${item.isPortrait ? 'is-portrait' : ''}" />
    </div>
    <div class="gallery-meta">
      <strong>${item.title}</strong>
      <span>${item.desc}</span>
    </div>
  `;
  const imgEl = card.querySelector('img');
  imgEl.addEventListener('error', () => { imgEl.style.opacity = '0'; });
  card.addEventListener('click', () => openLightbox(idx));
  galleryGrid.appendChild(card);
});

// ── Lightbox Modal ──
const lbModal = document.getElementById('lightbox-modal');
const lbImg = document.getElementById('lightbox-img');
const lbTitle = document.getElementById('lightbox-title');
const lbDesc = document.getElementById('lightbox-desc');

function updateLightbox(idx) {
  activeLightboxIdx = (idx + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
  const item = GALLERY_ITEMS[activeLightboxIdx];
  lbImg.src = item.src;
  lbImg.alt = item.title;
  lbTitle.textContent = item.title;
  lbDesc.textContent = item.desc;
}

function openLightbox(idx) {
  updateLightbox(idx);
  lbModal.hidden = false;
  document.getElementById('lightbox-close').focus();
}

function closeLightbox() {
  lbModal.hidden = true;
}

document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
document.getElementById('lightbox-prev').addEventListener('click', () => updateLightbox(activeLightboxIdx - 1));
document.getElementById('lightbox-next').addEventListener('click', () => updateLightbox(activeLightboxIdx + 1));
lbModal.addEventListener('click', (e) => { if (e.target === lbModal) closeLightbox(); });

// ── Chapter 06: 4 Synchronized Lì Xì Buttons + Poem Modal + Gold Confetti ──
const lixiBar = document.getElementById('lixi-bar');
const lixiBtns = LIXI_ITEMS.map((item, idx) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'lixi-btn';
  b.innerHTML = `<span class="lixi-char">${item.word}</span><span class="lixi-sub">${item.sub}</span>`;
  b.addEventListener('click', () => openLixiModal(idx));
  lixiBar.appendChild(b);
  return b;
});

const lixiModal = document.getElementById('lixi-modal');
const lixiSeal = document.getElementById('lixi-seal');
const lixiTitle = document.getElementById('lixi-modal-title');
const lixiPoem = document.getElementById('lixi-poem');
const lixiMeaning = document.getElementById('lixi-meaning');
const confettiCanvas = document.getElementById('confetti-canvas');
let confettiRaf = 0;

function burstGoldConfetti() {
  cancelAnimationFrame(confettiRaf);
  const ctx = confettiCanvas.getContext('2d');
  const w = confettiCanvas.clientWidth || 460;
  const h = confettiCanvas.clientHeight || 420;
  confettiCanvas.width = w;
  confettiCanvas.height = h;
  const bits = Array.from({ length: 42 }, () => ({
    x: w * 0.5,
    y: h * 0.25,
    vx: (Math.random() - 0.5) * 6.5,
    vy: -2.2 - Math.random() * 4.5,
    size: 3 + Math.random() * 4.5,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.25,
    alpha: 1,
    color: Math.random() > 0.35 ? '#FDE68A' : '#FFB74D'
  }));
  const tick = () => {
    ctx.clearRect(0, 0, w, h);
    let alive = 0;
    for (const p of bits) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.rot += p.vrot;
      p.alpha -= 0.015;
      if (p.alpha <= 0) continue;
      alive++;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      ctx.restore();
    }
    if (alive > 0) confettiRaf = requestAnimationFrame(tick);
  };
  confettiRaf = requestAnimationFrame(tick);
}

function openLixiModal(idx) {
  const item = LIXI_ITEMS[idx];
  if (!item) return;
  audioEngine.playLixiChime();
  lixiBtns[idx].classList.add('is-opened');
  lixiSeal.textContent = item.word;
  lixiTitle.textContent = item.title;
  lixiPoem.innerHTML = item.poem.join('<br />');
  lixiMeaning.textContent = item.meaning;
  lixiModal.hidden = false;
  document.getElementById('lixi-close').focus();
  if (!reducedMotion) burstGoldConfetti();
}

function closeLixiModal() {
  lixiModal.hidden = true;
  cancelAnimationFrame(confettiRaf);
}

document.getElementById('lixi-close').addEventListener('click', closeLixiModal);
lixiModal.addEventListener('click', (e) => { if (e.target === lixiModal) closeLixiModal(); });

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!lbModal.hidden) closeLightbox();
    if (!lixiModal.hidden) closeLixiModal();
  } else if (!lbModal.hidden && e.key === 'ArrowRight') {
    updateLightbox(activeLightboxIdx + 1);
  } else if (!lbModal.hidden && e.key === 'ArrowLeft') {
    updateLightbox(activeLightboxIdx - 1);
  }
});

// ── Chapter 04: 3D Tilt Artwork Cards ──
document.querySelectorAll('[data-tilt]').forEach((el) => {
  if (reducedMotion) return;
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `rotateY(${px * 10}deg) rotateX(${-py * 8}deg) translateZ(6px)`;
  });
  el.addEventListener('pointerleave', () => {
    el.style.transform = 'rotateY(0deg) rotateX(0deg) translateZ(0px)';
  });
});

// ── Chapter 07: Auto-cycling Student Wishes ──
const wishStage = document.getElementById('wish-stage');
const wishQuote = document.getElementById('wish-quote');
const wishAuthor = document.getElementById('wish-author');
const wishDotsWrap = document.getElementById('wish-dots');
let wishIdx = 0;

const wishDots = STUDENT_WISHES.map((_, i) => {
  const d = document.createElement('button');
  d.type = 'button';
  d.className = 'wish-dot' + (i === 0 ? ' is-active' : '');
  d.setAttribute('aria-label', `Lời chúc ${i + 1}`);
  d.addEventListener('click', () => setWish(i));
  wishDotsWrap.appendChild(d);
  return d;
});

function setWish(i, instant = false) {
  wishIdx = i % STUDENT_WISHES.length;
  wishDots.forEach((d, idx) => d.classList.toggle('is-active', idx === wishIdx));
  if (instant) {
    wishQuote.textContent = `“${STUDENT_WISHES[wishIdx].quote}”`;
    wishAuthor.textContent = STUDENT_WISHES[wishIdx].author;
    return;
  }
  wishStage.classList.add('is-swapping');
  setTimeout(() => {
    wishQuote.textContent = `“${STUDENT_WISHES[wishIdx].quote}”`;
    wishAuthor.textContent = STUDENT_WISHES[wishIdx].author;
    wishStage.classList.remove('is-swapping');
  }, 260);
}
setWish(0, true);
if (!reducedMotion) {
  setInterval(() => setWish(wishIdx + 1), 5400);
}

// ── Music Pill Toggle ──
function syncMusicUI(playing) {
  musicBtn.classList.toggle('is-playing', playing);
  musicBtn.setAttribute('aria-pressed', String(playing));
}
musicBtn.addEventListener('click', () => {
  const nowPlaying = audioEngine.toggle();
  syncMusicUI(nowPlaying);
});

// ── Replay Journey Button (Ch.08) ──
replayBtn.addEventListener('click', () => scrollToChapter(0));

// ── Initialize WebGL World (with clean fallback if WebGL unavailable) ──
try {
  const canvas = document.getElementById('scene-canvas');
  world = new TetWorld(canvas, {
    reducedMotion,
    onLixiClick: (idx) => openLixiModal(idx)
  });
  window.__tetDebug = { world, audioEngine };
} catch (err) {
  console.warn('WebGL fallback active:', err);
  document.getElementById('scene-canvas').style.display = 'none';
  document.getElementById('webgl-fallback').hidden = false;
}

// Keep Lenis & scroll track synchronized on viewport resize
window.addEventListener('resize', () => {
  if (lenis) lenis.resize();
  const st = getScrollState();
  syncChapterUI(st.y, st.progress, st.chapter);
});

// ── Lenis Smooth Scroll Setup (native hardware scroll on touch/mobile & reduced motion) ──
function initScrollEngine() {
  if (!reducedMotion && !isTouchMobile) {
    lenis = new Lenis({
      duration: 1.25,
      smoothWheel: true,
      touchMultiplier: 1.6
    });
  }
}

function getScrollState() {
  // Immune to iOS Safari / WKWebView scroll-container quirks (window.scrollY can read 0)
  const trackRect = scrollTrack ? scrollTrack.getBoundingClientRect() : null;
  const trackOffset = trackRect ? Math.max(0, -trackRect.top) : 0;
  const y = Math.max(
    trackOffset,
    window.scrollY || 0,
    window.pageYOffset || 0,
    document.documentElement.scrollTop || 0,
    document.body.scrollTop || 0
  );
  const totalH = scrollTrack ? scrollTrack.offsetHeight : document.documentElement.scrollHeight;
  const maxScroll = Math.max(1, totalH - window.innerHeight);
  const progress = Math.max(0, Math.min(1, y / maxScroll));
  const chapter = Math.min(CHAPTERS.length - 1, Math.max(0, Math.round(progress * (CHAPTERS.length - 1))));
  return { y, progress, chapter };
}

const onPassiveScroll = () => {
  if (!isRevealed) return;
  const st = getScrollState();
  syncChapterUI(st.y, st.progress, st.chapter);
};
window.addEventListener('scroll', onPassiveScroll, { passive: true });
document.addEventListener('scroll', onPassiveScroll, { passive: true });

function syncChapterUI(y, progress, chapter) {
  if (world) world.setScrollProgress(progress, chapter);

  // Scroll cue disappears once user starts scrolling
  if (scrollCue) {
    scrollCue.classList.toggle('is-hidden', y > 45);
  }

  // Adaptive theme states for sunset & night sky + real fireworks MP3 crossfade
  const inNight = progress >= 0.87 || chapter === 7;
  document.body.classList.toggle('is-sunset', progress >= 0.65 && progress < 0.87);
  document.body.classList.toggle('is-night', inNight);
  audioEngine.setFireworksActive(isRevealed && inNight);

  if (chapter !== currentChapter) {
    currentChapter = chapter;
    railDots.forEach((d, idx) => d.classList.toggle('is-active', idx === chapter));
    chapterCards.forEach((card, idx) => {
      card.classList.toggle('is-active', idx === chapter);
    });

    // Delayed elegant reveal for Ch.08 finale after the opening firework volley!
    clearTimeout(finaleTimer);
    if (chapter === 7) {
      finaleTimer = setTimeout(() => {
        finaleCard.classList.add('is-revealed');
      }, reducedMotion ? 150 : 1050);
    } else {
      finaleCard.classList.remove('is-revealed');
    }
  }
}

function resetToChapterOne(showHeroCard = isRevealed) {
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  if (world) {
    world.targetProgress = 0;
    world.smoothProgress = 0;
    world.setScrollProgress(0, 0);
    world.updateMood(0);
    world.updateCamera(0, true);
  }
  currentChapter = 0;
  railDots.forEach((d, idx) => d.classList.toggle('is-active', idx === 0));
  chapterCards.forEach((card, idx) => {
    card.classList.toggle('is-active', showHeroCard && idx === 0);
  });
  finaleCard.classList.remove('is-revealed');
  document.body.classList.remove('is-sunset', 'is-night');
  if (scrollCue) scrollCue.classList.remove('is-hidden');
}

window.addEventListener('pageshow', () => {
  if (!isRevealed) resetToChapterOne(false);
});

// Warm up 1 initial frame so the sunlit 3D scene is ready the instant flowers part
resetToChapterOne(false);
if (world) world.render(0, 0.016);

// ── Main Render Loop (pauses cleanly when tab is hidden or under opaque opening) ──
let lastNow = performance.now();
let elapsed = 0;

function tick(now) {
  if (lenis && isRevealed) lenis.raf(now);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
  lastNow = now;

  if (!document.hidden && renderWorld) {
    elapsed += dt;
    const { y, progress, chapter } = getScrollState();
    syncChapterUI(y, progress, chapter);
    if (world) world.render(elapsed, dt);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// ── Opening Reveal Controller ──
new OpeningReveal({
  overlay: document.getElementById('opening-overlay'),
  dustCanvas: document.getElementById('dust-canvas'),
  bloomCanvas: document.getElementById('bloom-canvas'),
  envelopeStage: document.getElementById('envelope-stage'),
  envelopeBtn: document.getElementById('envelope-btn'),
  bloomTitle: document.getElementById('bloom-title'),
  reducedMotion,
  onStart: () => {
    audioEngine.startWithFade();
    syncMusicUI(true);
  },
  onPeakReveal: () => {
    resetToChapterOne(false);
    renderWorld = true;
  },
  onComplete: () => {
    renderWorld = true;
    isRevealed = true;
    document.body.classList.remove('is-locked');
    initScrollEngine();
    if (lenis) lenis.resize();
    resetToChapterOne(true);
    hud.classList.remove('is-hidden');
    requestAnimationFrame(() => resetToChapterOne(true));
  }
});
